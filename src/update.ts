import { resolveModulePath } from "exsolve";
import { SUPPORTED_EXTENSIONS } from "./loader.ts";
import { join, normalize } from "pathe";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname } from "node:path";

const UPDATABLE_EXTS = [".js", ".ts", ".mjs", ".cjs", ".mts", ".cts"] as const;

/**
 * @experimental Update a config file or create a new one.
 */
export async function updateConfig(opts: UpdateConfigOptions): Promise<UpdateConfigResult> {
  const magicast = await import("magicast");

  // Try to find an existing config file
  let configFile =
    tryResolve(`./${opts.configFile}`, opts.cwd, SUPPORTED_EXTENSIONS) ||
    tryResolve(`./.config/${opts.configFile}`, opts.cwd, SUPPORTED_EXTENSIONS) ||
    tryResolve(
      `./.config/${opts.configFile.replace(/\.config$/, "")}`,
      opts.cwd,
      SUPPORTED_EXTENSIONS,
    );

  // If not found
  let created = false;
  if (!configFile) {
    configFile = join(opts.cwd, opts.configFile + (opts.createExtension || ".ts"));
    const createResult = (await opts.onCreate?.({ configFile: configFile })) ?? true;
    if (!createResult) {
      throw new Error("Config file creation aborted.");
    }
    const content = typeof createResult === "string" ? createResult : `export default {}\n`;
    await mkdir(dirname(configFile), { recursive: true });
    await writeFile(configFile, content, "utf8");
    created = true;
  }

  // Make sure extension is editable
  const ext = extname(configFile);
  if (!UPDATABLE_EXTS.includes(ext as any)) {
    throw new Error(
      `Unsupported config file extension: ${ext} (${configFile}) (supported: ${UPDATABLE_EXTS.join(", ")})`,
    );
  }

  const contents = await readFile(configFile, "utf8");
  const _module = magicast.parseModule(contents, opts.magicast);

  const defaultExport = _module.exports.default;
  if (!defaultExport) {
    throw new Error("Default export is missing in the config file!");
  }
  const configTarget = opts.onUpdate
    ? resolveConfigTarget(defaultExport, _module, magicast)
    : undefined;
  if (opts.onUpdate && !configTarget) {
    throw new Error(
      `Default export in ${configFile} is not a statically analyzable object, so it cannot be updated.`,
    );
  }

  if (configTarget) {
    await opts.onUpdate?.(configTarget.proxy);
    configTarget.commit?.();
  }

  await writeFile(configFile, _module.generate().code);

  return {
    configFile,
    created,
  };
}

// --- Internal ---

type ConfigObjectNode = {
  type: string;
  [key: string]: any;
};

function resolveConfigTarget(
  exportValue: any,
  mod: any,
  magicast: typeof import("magicast"),
): { proxy: any; commit?: () => void } | undefined {
  switch (exportValue.$type) {
    case "object": {
      return { proxy: exportValue };
    }
    case "function-call": {
      const arg = exportValue.$args[0];
      return arg ? resolveConfigTarget(arg, mod, magicast) : undefined;
    }
    case "arrow-function-expression":
    case "function-expression": {
      const body = exportValue.$body;
      if (body?.$type === "object") {
        return { proxy: body };
      }
      if (body?.$type === "block-statement") {
        const returned = findReturnedObject(body.$ast);
        return returned ? detachedConfigTarget(returned, magicast) : undefined;
      }
      return undefined;
    }
    case "identifier": {
      const name = exportValue.$name;
      const init = findVariableInit(mod.$ast, name);
      if (init?.type !== "ObjectExpression" || hasOverridingWrite(mod.$ast, name)) {
        return undefined;
      }
      return detachedConfigTarget(init, magicast);
    }
    default: {
      return undefined;
    }
  }
}

function findReturnedObject(block: ConfigObjectNode): ConfigObjectNode | undefined {
  const returns: ConfigObjectNode[] = [];
  collectReturns(block, returns);
  // A single top-level return is the only shape where editing the returned
  // object is guaranteed to affect every invocation of the config function.
  // Extra returns, or a return nested in a branch, can leave another config
  // value live, so those bodies are rejected instead of partially updated.
  const [returnStatement] = returns;
  if (!returnStatement || returns.length !== 1 || !block.body.includes(returnStatement)) {
    return undefined;
  }
  const argument = unwrapExpression(returnStatement.argument);
  return argument?.type === "ObjectExpression" ? argument : undefined;
}

const FUNCTION_NODE_TYPES = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "ClassMethod",
  "ClassPrivateMethod",
  "ObjectMethod",
]);

function collectReturns(node: ConfigObjectNode | undefined, returns: ConfigObjectNode[]): void {
  if (!node || typeof node !== "object") {
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      collectReturns(child, returns);
    }
    return;
  }
  if (typeof node.type !== "string" || FUNCTION_NODE_TYPES.has(node.type)) {
    return;
  }
  if (node.type === "ReturnStatement") {
    returns.push(node);
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === "loc" || key === "range" || key === "start" || key === "end" || key === "parent") {
      continue;
    }
    if (value && typeof value === "object") {
      collectReturns(value as ConfigObjectNode, returns);
    }
  }
}

function findVariableInit(program: ConfigObjectNode, name: string): ConfigObjectNode | undefined {
  let found = false;
  let init: ConfigObjectNode | undefined;
  for (const node of program.body) {
    const declaration = node.type === "ExportNamedDeclaration" ? node.declaration : node;
    if (declaration?.type !== "VariableDeclaration") {
      continue;
    }
    for (const declarator of declaration.declarations) {
      if (declarator.id?.type === "Identifier" && declarator.id.name === name) {
        if (found) {
          // The effective value of a redeclared binding is ambiguous.
          return undefined;
        }
        found = true;
        init = unwrapExpression(declarator.init);
      }
    }
  }
  return init;
}

const CLASS_NODE_TYPES = new Set(["ClassDeclaration", "ClassExpression"]);

const LOOP_NODE_TYPES = new Set(["ForStatement", "ForInStatement", "ForOfStatement"]);

const CLASS_FIELD_NODE_TYPES = new Set([
  "ClassProperty",
  "ClassPrivateProperty",
  "PropertyDefinition",
]);

const IGNORED_AST_KEYS = new Set(["loc", "range", "start", "end", "parent"]);

/**
 * Detect writes to the config binding that run after its declaration
 * (`config.foo = 1`, `config.foo++`, `Object.assign(config, ...)`), including
 * the ones nested in conditionals, loops or try blocks. Editing the initializer
 * would not be the effective value in those files.
 *
 * Nested function bodies are scanned too (a helper may be called at module
 * evaluation), but skipped when a parameter, `var` declaration or local
 * declaration shadows the binding. Parameter defaults are evaluated before a
 * body-level `var` comes into scope, so they are still scanned. Loop heads and
 * catch parameters bind their own scope as well. Classes only contribute their
 * definition-time expressions: `extends`, decorators, computed keys, static
 * blocks and static field values run when the class is evaluated, while
 * instance fields and methods do not.
 */
function hasOverridingWrite(program: ConfigObjectNode, name: string): boolean {
  return nodeWritesTo(program, name);
}

function nodeWritesTo(node: ConfigObjectNode | undefined, name: string): boolean {
  if (!node || typeof node !== "object") {
    return false;
  }
  if (Array.isArray(node)) {
    return node.some((child) => nodeWritesTo(child, name));
  }
  if (typeof node.type !== "string") {
    return false;
  }
  if (writesTo(node, name)) {
    return true;
  }
  if (CLASS_NODE_TYPES.has(node.type)) {
    return classDefinitionWritesTo(node, name);
  }
  if (FUNCTION_NODE_TYPES.has(node.type)) {
    return functionWritesTo(node, name);
  }
  if (LOOP_NODE_TYPES.has(node.type)) {
    const writes = loopWritesTo(node, name);
    if (writes !== undefined) {
      return writes;
    }
  }
  if (node.type === "CatchClause" && patternBindsName(node.param, name)) {
    return false;
  }
  if (node.type === "StaticBlock" && staticBlockDeclaresName(node.body, name)) {
    return false;
  }
  if (node.type === "BlockStatement" && blockDeclaresName(node.body, name)) {
    return false;
  }
  for (const [key, value] of Object.entries(node)) {
    if (IGNORED_AST_KEYS.has(key)) {
      continue;
    }
    if (nodeWritesTo(value as ConfigObjectNode, name)) {
      return true;
    }
  }
  return false;
}

function classDefinitionWritesTo(node: ConfigObjectNode, name: string): boolean {
  if (nodeWritesTo(node.superClass, name)) {
    return true;
  }
  for (const element of node.body?.body ?? []) {
    if (nodeWritesTo(element.decorators, name)) {
      return true;
    }
    if (element.computed && nodeWritesTo(element.key, name)) {
      return true;
    }
    if (element.type === "StaticBlock") {
      if (!staticBlockDeclaresName(element.body, name) && nodeWritesTo(element.body, name)) {
        return true;
      }
      continue;
    }
    if (
      CLASS_FIELD_NODE_TYPES.has(element.type) &&
      element.static &&
      nodeWritesTo(element.value, name)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * A function scope shadows the binding through its parameters or through a
 * `var` declaration, both of which are visible across the whole body.
 *
 * Parameter defaults are the exception: they are evaluated in an intermediate
 * scope that cannot see `var` declarations from the body, so a body-level
 * `var` shadows only the body and the defaults still write to the outer
 * binding. A parameter that binds the name shadows the defaults as well.
 */
function functionWritesTo(fn: ConfigObjectNode, name: string): boolean {
  const params: ConfigObjectNode[] = fn.params ?? [];
  if (params.some((param) => patternBindsName(param, name))) {
    return false;
  }
  if (params.some((param) => nodeWritesTo(param, name))) {
    return true;
  }
  if (containsVarDeclaration(fn.body, name)) {
    return false;
  }
  return nodeWritesTo(fn.body, name);
}

/**
 * A loop head declaration creates a fresh scope for the rest of the loop, but
 * only for `let` and `const`. A `var` declaration belongs to the enclosing
 * function or module, so the loop assigns to that binding.
 * `undefined` means the loop does not declare the name and the generic
 * traversal should continue.
 */
function loopWritesTo(loop: ConfigObjectNode, name: string): boolean | undefined {
  const head = loop.type === "ForStatement" ? loop.init : loop.left;
  const kind = declarationKind(head, name);
  if (kind === "var") {
    return true;
  }
  if (loop.type === "ForStatement") {
    return kind ? false : undefined;
  }
  if (isBindingTarget(loop.left, name)) {
    // `for (config of list)` assigns every item to the existing binding.
    return true;
  }
  if (!kind) {
    return undefined;
  }
  // `for (const config of ...)`: the iterated expression still evaluates in the
  // outer scope, while the body writes to the loop binding.
  return nodeWritesTo(loop.right, name);
}

function declarationKind(node: ConfigObjectNode | undefined, name: string): string | undefined {
  if (
    node?.type === "VariableDeclaration" &&
    (node.declarations ?? []).some((declarator: ConfigObjectNode) =>
      patternBindsName(declarator.id, name),
    )
  ) {
    return node.kind;
  }
  return undefined;
}

function containsVarDeclaration(node: ConfigObjectNode | undefined, name: string): boolean {
  if (!node || typeof node !== "object") {
    return false;
  }
  if (Array.isArray(node)) {
    return node.some((child) => containsVarDeclaration(child, name));
  }
  if (typeof node.type !== "string") {
    return false;
  }
  if (FUNCTION_NODE_TYPES.has(node.type) || CLASS_NODE_TYPES.has(node.type)) {
    return false;
  }
  if (node.type === "VariableDeclaration" && node.kind === "var") {
    return node.declarations.some((declarator: ConfigObjectNode) =>
      patternBindsName(declarator.id, name),
    );
  }
  for (const [key, value] of Object.entries(node)) {
    if (IGNORED_AST_KEYS.has(key)) {
      continue;
    }
    if (containsVarDeclaration(value as ConfigObjectNode, name)) {
      return true;
    }
  }
  return false;
}

/**
 * Declarations directly in a block create a new scope for that block, so writes
 * to the same name inside it target the local binding.
 *
 * `var` only belongs to the block when the block is a static block, which is a
 * variable scope of its own. In an ordinary block a `var` declaration hoists to
 * the enclosing function or module, so it does not shadow the binding.
 */
function blockDeclaresName(
  statements: ConfigObjectNode[] | undefined,
  name: string,
  varScoped = false,
): boolean {
  for (const statement of statements ?? []) {
    if (statement.type === "VariableDeclaration") {
      if (
        (varScoped || statement.kind !== "var") &&
        statement.declarations.some((declarator: ConfigObjectNode) =>
          patternBindsName(declarator.id, name),
        )
      ) {
        return true;
      }
      continue;
    }
    if (
      (statement.type === "FunctionDeclaration" || statement.type === "ClassDeclaration") &&
      statement.id?.name === name
    ) {
      return true;
    }
  }
  return false;
}

/**
 * A static block is a variable scope of its own, and a `var` declaration
 * belongs to it wherever it appears inside the block, including nested blocks.
 * `let`, `const`, `function` and `class` declarations only shadow from their
 * own block, so nested ones are left to the generic traversal.
 */
function staticBlockDeclaresName(
  statements: ConfigObjectNode[] | undefined,
  name: string,
): boolean {
  if (blockDeclaresName(statements, name, true)) {
    return true;
  }
  return containsVarDeclaration({ type: "BlockStatement", body: statements }, name);
}

/** Collect the names bound by a parameter or variable pattern. */
function patternBindsName(pattern: ConfigObjectNode | undefined, name: string): boolean {
  if (!pattern || typeof pattern !== "object") {
    return false;
  }
  switch (pattern.type) {
    case "Identifier": {
      return pattern.name === name;
    }
    case "AssignmentPattern": {
      return patternBindsName(pattern.left, name);
    }
    case "RestElement": {
      return patternBindsName(pattern.argument, name);
    }
    case "ArrayPattern": {
      return (pattern.elements ?? []).some((element: ConfigObjectNode) =>
        patternBindsName(element, name),
      );
    }
    case "ObjectPattern": {
      return (pattern.properties ?? []).some((property: ConfigObjectNode) =>
        property.type === "RestElement"
          ? patternBindsName(property.argument, name)
          : patternBindsName(property.value, name),
      );
    }
    case "TSParameterProperty": {
      return patternBindsName(pattern.parameter, name);
    }
    default: {
      return false;
    }
  }
}

function writesTo(node: ConfigObjectNode | undefined, name: string): boolean {
  if (!node) {
    return false;
  }
  if (node.type === "SequenceExpression") {
    return node.expressions.some((expression: ConfigObjectNode) => writesTo(expression, name));
  }
  if (node.type === "AssignmentExpression") {
    return isBindingTarget(node.left, name);
  }
  if (node.type === "UpdateExpression") {
    return isBindingTarget(node.argument, name);
  }
  return (
    node.type === "CallExpression" &&
    node.callee?.type === "MemberExpression" &&
    node.callee.object?.type === "Identifier" &&
    node.callee.object.name === "Object" &&
    node.callee.property?.name === "assign" &&
    node.arguments?.[0]?.type === "Identifier" &&
    node.arguments[0].name === name
  );
}

function isBindingTarget(node: ConfigObjectNode | undefined, name: string): boolean {
  let target = node;
  while (target?.type === "MemberExpression") {
    target = target.object;
  }
  return target?.type === "Identifier" && target.name === name;
}

function unwrapExpression(node: ConfigObjectNode | undefined): ConfigObjectNode | undefined {
  while (
    node &&
    (node.type === "TSAsExpression" ||
      node.type === "TSSatisfiesExpression" ||
      node.type === "ParenthesizedExpression")
  ) {
    node = node.expression;
  }
  return node;
}

/**
 * Magicast has no proxy for return statements or variable declarations, so
 * round-trip the object through an expression proxy and write it back in place.
 */
function detachedConfigTarget(node: ConfigObjectNode, magicast: typeof import("magicast")) {
  const proxy: any = magicast.parseExpression(magicast.generateCode(node as any).code);
  return {
    proxy,
    commit: () => {
      for (const key of Object.keys(node)) {
        delete node[key];
      }
      Object.assign(node, proxy.$ast);
    },
  };
}

function tryResolve(path: string, cwd: string, extensions: string[]) {
  const res = resolveModulePath(path, {
    try: true,
    from: join(cwd, "/"),
    extensions,
    suffixes: ["", "/index"],
    cache: false,
  });
  return res ? normalize(res) : undefined;
}

// --- Types ---

export interface UpdateConfigResult {
  configFile?: string;
  created?: boolean;
}

type MaybePromise<T> = T | Promise<T>;

type MagicAstOptions = Exclude<
  Parameters<(typeof import("magicast"))["parseModule"]>[1],
  undefined
>;

export interface UpdateConfigOptions {
  /**
   * Current working directory
   */
  cwd: string;

  /**
   * Config file name
   */
  configFile: string;

  /**
   * Extension used for new config file.
   */
  createExtension?: string;

  /**
   * Magicast options
   */
  magicast?: MagicAstOptions;

  /**
   * Update function.
   */
  onUpdate?: (config: any) => MaybePromise<void>;

  /**
   * Handle default config creation.
   *
   * Tip: you can use this option as a hook to prompt users about config creation.
   *
   * Context object:
   *  - path: determined full path to the config file
   *
   * Returns types:
   *  - string: custom config template
   *  - true: write the template
   *  - false: abort the operation
   */
  onCreate?: (ctx: { configFile: string }) => MaybePromise<string | boolean>;
}
