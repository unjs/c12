/**
 * Minimal format-preserving editor for the default export of a config module.
 *
 * The exported object is exposed as plain JS values. After they are mutated, they are compared with
 * the AST they were read from and only the changed parts of the source are rewritten.
 */

/** Loosely typed ESTree node. */
type Node = { type: string; start: number; end: number; [key: string]: any };

type Comment = { type: string; start: number; end: number };

export interface ParsedModule {
  program: { body: any[] };
  comments: Comment[];
}

/**
 * Placeholder for an expression without a static value (function, call, variable, spread, ...).
 *
 * It can be kept, moved or removed. Only arguments of calls can be modified.
 */
export class ConfigExpression {
  /** Original source code of the expression */
  readonly code: string;

  /** Source code of the called function for `fn()` and `new Class()` */
  readonly $callee?: string;

  /** Editable arguments of `fn()` and `new Class()` */
  readonly $args?: unknown[];

  /** Editable argument of `await` */
  readonly $argument?: unknown;

  constructor(code: string, details?: Pick<ConfigExpression, "$callee" | "$args" | "$argument">) {
    this.code = code;
    Object.assign(this, details);
    Object.freeze(this);
  }

  toString(): string {
    return this.code;
  }
}

/**
 * One child of an object or array literal with everything around it, so that dropping an item also
 * drops its comments: `{lead}{node}{gap}{,}{trail}`.
 */
interface Item {
  node: Node;
  /** Whitespace and comments before the node */
  lead: string;
  /** Whitespace and comments between the node and its comma */
  gap: string;
  comma: boolean;
  /** Comments after the comma on the same line */
  trail: string;
  /** Property name (`undefined` for array elements, spreads and computed keys) */
  key?: string;
  /** Value node (`undefined` for spreads and computed keys in objects) */
  valueNode?: Node;
  value?: unknown;
}

/** The object literal, array literal or call arguments a value was read from. */
interface Origin {
  node: Node;
  /** Node including wrappers such as parentheses, `as` and `satisfies` */
  outer: Node;
  /** Text from the opening bracket up to the first item */
  open: string;
  items: Item[];
  /** Text from the last item up to the closing bracket */
  tail: string;
}

type Container = Record<string, unknown> | unknown[];

const WRAPPER_TYPES = new Set([
  "ParenthesizedExpression",
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
]);

export class ConfigEditor {
  /** Default export without `defineConfig()` and arrow function, `undefined` if not editable */
  readonly config: Container | ConfigExpression | undefined;
  readonly hasDefaultExport: boolean;

  #source: string;
  /** Comments by their start position */
  #comments: Map<number, Comment>;
  #root: Node | undefined;
  #origins = new WeakMap<object, Origin>();
  /** Nodes of expressions which have editable arguments */
  #calls = new WeakMap<ConfigExpression, { outer: Node; inner: Node }>();
  #quote: string | undefined;
  #eol: string;
  #indentUnit: string;

  constructor(source: string, parsed: ParsedModule) {
    this.#source = source;
    this.#comments = new Map(parsed.comments.map((c) => [c.start, c]));
    this.#eol = source.includes("\r\n") ? "\r\n" : "\n";
    this.#indentUnit = /^(?:\t| {2,})(?=[^\s*])/m.exec(source)?.[0] ?? "  ";

    const body: Node[] = parsed.program.body;
    for (const statement of body) {
      if (statement.type === "ImportDeclaration") {
        this.#quote ??= source[statement.source.start];
      }
    }

    const declaration = body.find((n) => n.type === "ExportDefaultDeclaration")?.declaration;
    this.hasDefaultExport = !!declaration;
    if (declaration) {
      let node = unwrap(declaration);
      if (node.type === "CallExpression") {
        node = node.arguments[0] && unwrap(node.arguments[0]);
      }
      if (node?.type === "ArrowFunctionExpression") {
        node = unwrap(node.body);
      }
      const config = node && this.#read(node);
      if (isContainer(config) || (config instanceof ConfigExpression && this.#calls.has(config))) {
        this.#root = node;
        this.config = config;
      }
    }
  }

  /** Generate updated source code */
  generate(): string {
    if (!this.#root) {
      return this.#source;
    }
    return (
      this.#source.slice(0, this.#root.start) +
      this.#print(this.config, "", true) +
      this.#source.slice(this.#root.end)
    );
  }

  // --- AST to value ---

  #read(outer: Node): unknown {
    const node = unwrap(outer);
    switch (node.type) {
      case "Literal": {
        if (typeof node.value === "string") {
          this.#quote ??= this.#source[node.start];
        }
        if (!node.regex) {
          return node.bigint ? BigInt(node.bigint) : node.value;
        }
        break;
      }
      case "TemplateLiteral": {
        if (node.expressions.length === 0) {
          return node.quasis[0].value.cooked;
        }
        break;
      }
      case "UnaryExpression": {
        if (node.operator === "-" && typeof node.argument.value === "number") {
          return -node.argument.value;
        }
        break;
      }
      case "Identifier": {
        if (node.name === "undefined") {
          return undefined;
        }
        break;
      }
      case "ArrayExpression": {
        // Sparse arrays are kept as is
        if (!node.elements.includes(null)) {
          return this.#readArray(node, outer, node.elements);
        }
        break;
      }
      case "ObjectExpression": {
        return this.#readObject(node, outer);
      }
      case "CallExpression":
      case "NewExpression": {
        const start = this.#find("(", (node.typeArguments ?? node.callee).end, node.end);
        if (start === -1) {
          break; // `new Class`
        }
        const inner: Node = { type: "Arguments", start, end: node.end };
        const expression = new ConfigExpression(this.#text(outer), {
          $callee: this.#text(node.callee),
          $args: this.#readArray(inner, inner, node.arguments),
        });
        this.#calls.set(expression, { outer, inner });
        return expression;
      }
      case "AwaitExpression": {
        const expression = new ConfigExpression(this.#text(outer), {
          $argument: this.#read(node.argument),
        });
        this.#calls.set(expression, { outer, inner: node.argument });
        return expression;
      }
    }
    return new ConfigExpression(this.#text(outer));
  }

  #readArray(node: Node, outer: Node, elements: Node[]): unknown[] {
    const origin = this.#readItems(node, outer, elements);
    for (const item of origin.items) {
      item.valueNode = item.node;
      item.value = this.#read(item.node);
    }
    const value = origin.items.map((item) => item.value);
    this.#origins.set(value, origin);
    return value;
  }

  #readObject(node: Node, outer: Node): Record<string, unknown> {
    const origin = this.#readItems(node, outer, node.properties);
    const value: Record<string, unknown> = {};
    for (const item of origin.items) {
      const prop = item.node;
      if (prop.type !== "Property" || prop.computed) {
        continue;
      }
      const key = String(prop.key.name ?? prop.key.value);
      if (key === "__proto__") {
        continue;
      }
      // Methods and accessors only make sense together with their key
      const isMethod = prop.method || prop.kind !== "init";
      item.key = key;
      item.valueNode = isMethod ? prop : prop.value;
      item.value = isMethod ? new ConfigExpression(this.#text(prop)) : this.#read(prop.value);
      value[key] = item.value;
    }
    this.#origins.set(value, origin);
    return value;
  }

  #readItems(node: Node, outer: Node, children: Node[]): Origin {
    const close = node.end - 1;
    let pos = this.#skipLineComments(node.start + 1);
    const open = this.#source.slice(node.start, pos);
    const items = children.map((child): Item => {
      const lead = this.#source.slice(pos, child.start);
      const comma = this.#find(",", child.end, close);
      const gap = comma === -1 ? "" : this.#source.slice(child.end, comma);
      const trailStart = comma === -1 ? child.end : comma + 1;
      pos = this.#skipLineComments(trailStart);
      const trail = this.#source.slice(trailStart, pos);
      return { node: child, lead, gap, comma: comma !== -1, trail };
    });
    return { node, outer, open, items, tail: this.#source.slice(pos, close) };
  }

  /** Position of the first `char` which is not part of a comment */
  #find(char: string, start: number, end: number): number {
    for (let i = start; i < end; i++) {
      const comment = this.#comments.get(i);
      if (comment) {
        i = comment.end - 1;
      } else if (this.#source[i] === char) {
        return i;
      }
    }
    return -1;
  }

  /** Skip comments that end the current line (if there is code after them, they belong to it) */
  #skipLineComments(start: number): number {
    let pos = start;
    let end = start;
    while (true) {
      while (this.#source[pos] === " " || this.#source[pos] === "\t") {
        pos++;
      }
      const comment = this.#comments.get(pos);
      if (!comment) {
        return /[\r\n]/.test(this.#source[pos] ?? "") ? end : start;
      }
      pos = end = comment.end;
    }
  }

  // --- Value to source ---

  /** Source of an existing literal, updated to match `value` */
  #update(origin: Origin, value: Container): string {
    const { items } = origin;
    const isArray = Array.isArray(value);
    const isMultiline = !!items[0]?.lead.includes("\n") || origin.tail.includes("\n");

    const baseIndent = this.#lineIndent(origin.node.start);
    const lastLead = items.findLast((item) => item.lead.includes("\n"))?.lead;
    // An empty object expands to multiple lines
    const expand = !isArray && items.length === 0 && origin.tail.trim() === "";
    const multiline = isMultiline || expand;
    const indent = multiline
      ? (lastLead && /\n([ \t]*)[^\n]*$/.exec(lastLead)?.[1]) || baseIndent + this.#indentUnit
      : baseIndent;

    const newItem = (code: string) => ({
      lead: multiline ? this.#eol + indent : undefined,
      code,
      gap: "",
      trail: "",
    });
    const keepItem = (item: Item, code: string) => ({
      lead: item.lead as string | undefined,
      code,
      gap: item.gap,
      trail: item.trail,
    });

    const result: ReturnType<typeof newItem>[] = [];
    let isListChanged = false;

    if (Array.isArray(value)) {
      // Elements are matched by identity first, then by position
      const unused = new Set(items);
      const matches = Array.from(value, (v) => {
        const match = items.find((item) => unused.has(item) && Object.is(item.value, v));
        if (match) {
          unused.delete(match);
        }
        return match;
      });
      for (const [i, v] of value.entries()) {
        const item = matches[i] ?? (unused.has(items[i]!) ? items[i] : undefined);
        result.push(
          item
            ? keepItem(item, this.#updateItem(item, v, indent, multiline))
            : newItem(this.#print(v, indent, multiline)),
        );
        isListChanged ||= item !== items[i];
      }
      isListChanged ||= items.length !== value.length;
    } else {
      // With duplicate keys, the last one has the value
      const known = new Map<string, Item>();
      for (const item of items) {
        if (item.key !== undefined) {
          known.set(item.key, item);
        }
      }
      for (const item of items) {
        if (item.key !== undefined && !Object.hasOwn(value, item.key)) {
          isListChanged = true;
          continue;
        }
        const code =
          item.key !== undefined && known.get(item.key) === item
            ? this.#updateItem(item, value[item.key], indent, multiline)
            : this.#text(item.node);
        result.push(keepItem(item, code));
      }
      for (const key of Object.keys(value)) {
        if (!known.has(key)) {
          isListChanged = true;
          result.push(newItem(`${this.#key(key)}: ${this.#print(value[key], indent, multiline)}`));
        }
      }
    }

    if (!isListChanged) {
      return (
        origin.open +
        result
          .map((r, i) => r.lead + r.code + r.gap + (items[i]!.comma ? "," : "") + r.trail)
          .join("") +
        origin.tail +
        this.#source[origin.node.end - 1]
      );
    }

    let tail = origin.tail;
    if (result.length === 0 && tail.trim() === "") {
      tail = "";
    } else if (expand) {
      tail = this.#eol + baseIndent;
    }

    const pad = isArray ? "" : " ";
    const firstLead = items[0]?.lead ?? pad;
    const hasTrailingComma = items.at(-1)?.comma ?? expand;

    let code = origin.open;
    let isLineComment = this.#endsWithLineComment(origin.open);
    const append = (text: string) => {
      if (isLineComment && !/^[ \t]*\r?\n/.test(text)) {
        text = this.#eol + indent + text.trimStart();
      }
      code += text;
    };
    for (const [i, r] of result.entries()) {
      let lead = r.lead;
      if (!multiline && (lead === undefined || lead.trim() === "")) {
        lead = i === 0 ? (firstLead.trim() === "" ? firstLead : pad) : lead || " ";
      }
      append(lead ?? "");
      isLineComment = false;
      const comma = i < result.length - 1 || hasTrailingComma ? "," : "";
      code += r.code + comma + r.gap + r.trail;
      isLineComment = this.#endsWithLineComment(r.gap + r.trail);
    }
    if (items.length === 0 && !multiline && result.length > 0 && tail.trim() === "") {
      tail = pad;
    }
    append(tail);
    return code + this.#source[origin.node.end - 1];
  }

  #updateItem(item: Item, value: unknown, indent: string, multiline: boolean): string {
    const { node, valueNode } = item;
    if (!valueNode) {
      return this.#text(node);
    }

    const isSame = Object.is(item.value, value);
    const origin = isObject(item.value) ? this.#origins.get(item.value) : undefined;
    const isCall = value instanceof ConfigExpression && this.#calls.has(value);
    if (isSame && !origin && !isCall) {
      return this.#text(node);
    }

    let code: string;
    if (
      !isSame &&
      origin &&
      isContainer(value) &&
      !this.#origins.has(value) &&
      Array.isArray(value) === Array.isArray(item.value) &&
      (Array.isArray(value) || origin.items.every((i) => i.key !== undefined))
    ) {
      // Replaced with a copy (`[...value, item]`): update in place to keep formatting
      code = this.#updateWrapped(origin, value);
    } else {
      code = this.#print(value, indent, multiline);
    }

    if (item.key !== undefined && (node.shorthand || valueNode === node)) {
      return `${this.#key(item.key)}: ${code}`;
    }
    return (
      this.#source.slice(node.start, valueNode.start) +
      code +
      this.#source.slice(valueNode.end, node.end)
    );
  }

  #updateWrapped(origin: Origin, value: Container): string {
    const { node, outer } = origin;
    return (
      this.#source.slice(outer.start, node.start) +
      this.#update(origin, value) +
      this.#source.slice(node.end, outer.end)
    );
  }

  #print(value: unknown, indent: string, multiline: boolean): string {
    switch (typeof value) {
      case "string": {
        return this.#string(value);
      }
      case "bigint": {
        return `${value}n`;
      }
      case "number":
      case "boolean":
      case "undefined": {
        return Object.is(value, -0) ? "-0" : String(value);
      }
      case "object": {
        if (value === null) {
          return "null";
        }
        if (value instanceof ConfigExpression) {
          const call = this.#calls.get(value);
          if (!call) {
            return value.code;
          }
          return (
            this.#source.slice(call.outer.start, call.inner.start) +
            this.#print(value.$args ?? value.$argument, indent, multiline) +
            this.#source.slice(call.inner.end, call.outer.end)
          );
        }
        if (value instanceof RegExp) {
          return String(value);
        }
        if (value instanceof Date) {
          return `new Date(${this.#string(value.toISOString())})`;
        }
        if (value instanceof Set || value instanceof Map) {
          const name = value instanceof Set ? "Set" : "Map";
          return `new ${name}(${this.#print([...value], indent, multiline)})`;
        }
        if (isContainer(value)) {
          const origin = this.#origins.get(value);
          return origin
            ? this.#updateWrapped(origin, value)
            : this.#printContainer(value, indent, multiline);
        }
      }
    }
    throw new TypeError(
      `Cannot write value to the config file: ${typeof value === "object" ? Object.prototype.toString.call(value) : String(value)}`,
    );
  }

  #printContainer(value: Container, indent: string, multiline: boolean): string {
    const isArray = Array.isArray(value);
    const [open, close, pad] = isArray ? ["[", "]", ""] : ["{", "}", " "];
    const isMultiline = multiline && !(isArray && value.every((v) => !isContainer(v)));
    const innerIndent = isMultiline ? indent + this.#indentUnit : indent;
    const items = isArray
      ? Array.from(value, (v) => this.#print(v, innerIndent, isMultiline))
      : Object.keys(value).map(
          (key) => `${this.#key(key)}: ${this.#print(value[key], innerIndent, isMultiline)}`,
        );
    if (items.length === 0) {
      return open! + close!;
    }
    if (!isMultiline) {
      return open! + pad + items.join(", ") + pad + close;
    }
    const lines = items.map((item) => this.#eol + innerIndent + item + ",");
    return open + lines.join("") + this.#eol + indent + close;
  }

  #key(key: string): string {
    if (key === "__proto__") {
      return `[${this.#string(key)}]`;
    }
    return /^(?:[A-Za-z_$][\w$]*|0|[1-9]\d{0,14})$/.test(key) ? key : this.#string(key);
  }

  #string(value: string): string {
    const code = JSON.stringify(value);
    return this.#quote === "'"
      ? `'${code
          .slice(1, -1)
          .replaceAll(String.raw`\"`, '"')
          .replaceAll("'", String.raw`\'`)}'`
      : code;
  }

  #text(node: Node): string {
    return this.#source.slice(node.start, node.end);
  }

  #lineIndent(pos: number): string {
    const lineStart = this.#source.lastIndexOf("\n", pos - 1) + 1;
    return /^[ \t]*/.exec(this.#source.slice(lineStart, pos))![0];
  }

  /** Whether text made of comments and whitespace (after an optional bracket) needs a new line */
  #endsWithLineComment(text: string): boolean {
    const lastLine = text.slice(text.lastIndexOf("\n") + 1);
    return /^[[{]?\s*(?:\/\*.*?\*\/\s*)*\/\//.test(lastLine);
  }
}

// --- Internal ---

function unwrap(node: Node): Node {
  while (WRAPPER_TYPES.has(node.type)) {
    node = node.expression;
  }
  return node;
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

function isContainer(value: unknown): value is Container {
  if (!isObject(value)) {
    return false;
  }
  if (Array.isArray(value)) {
    return true;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === null || proto === Object.prototype;
}
