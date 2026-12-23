import { describe, expect, it } from "vitest";
import { parseSync } from "oxbox";
import { ConfigEditor, ConfigExpression } from "../src/edit.ts";

function edit(source: string, update: (config: any) => void) {
  const parse = (code: string) => {
    const result = parseSync("test.config.ts", code, { sourceType: "module" });
    expect(result.errors).toEqual([]);
    return result;
  };
  const editor = new ConfigEditor(source, parse(source));
  update(editor.config);
  const code = editor.generate();
  parse(code);
  return code;
}

const source = `import { defineConfig } from 'foo'

export default defineConfig({
  // Name of the app
  name: 'app', // trailing
  modules: [
    'a', // first
    // about b
    ['b', { deep: true }],
    foo({ x: 1 }),
    ...others,
  ],
  shorthand,
  hooks: {
    ready() {},
  },
  ...base,
  /* last */
} satisfies Config)

export const other = { name: 'app' }
`;

describe("config editor", () => {
  it("keeps source when nothing changed", () => {
    expect(edit(source, () => {})).toBe(source);
    const ugly = "export default {a:1 , 'b' : [1,2 , ], c:{ } , get d() { return 1 }}";
    expect(edit(ugly, () => {})).toBe(ugly);
  });

  it("exposes plain values", () => {
    edit(source, (config) => {
      expect(config.name).toBe("app");
      expect(config.modules.slice(0, 2)).toEqual(["a", ["b", { deep: true }]]);
      expect(config.modules[2]).toBeInstanceOf(ConfigExpression);
      expect(config.modules[2]).toMatchObject({ $callee: "foo", $args: [{ x: 1 }] });
      expect(String(config.modules[3])).toBe("...others");
      expect(Object.keys(config)).toEqual(["name", "modules", "shorthand", "hooks"]);
    });
  });

  it("only rewrites what changed", () => {
    expect(
      edit(source, (config) => {
        config.name = "it's";
        config.modules.push("c", { d: ["e"] });
        config.modules[1][1].deep = false;
        config.modules[2].$args[0].y = null;
        config.shorthand = 1;
        config.hooks.other = { a: { "b-c": undefined } };
        config.added = [];
      }),
    ).toMatchInlineSnapshot(`
      "import { defineConfig } from 'foo'

      export default defineConfig({
        // Name of the app
        name: 'it\\'s', // trailing
        modules: [
          'a', // first
          // about b
          ['b', { deep: false }],
          foo({ x: 1, y: null }),
          ...others,
          'c',
          {
            d: ['e'],
          },
        ],
        shorthand: 1,
        hooks: {
          ready() {},
          other: {
            a: {
              'b-c': undefined,
            },
          },
        },
        ...base,
        added: [],
        /* last */
      } satisfies Config)

      export const other = { name: 'app' }
      "
    `);
  });

  it("removes items together with their comments", () => {
    expect(
      edit(source, (config) => {
        delete config.name;
        delete config.hooks;
        config.modules = config.modules.filter((m: unknown) => m !== "a");
      }),
    ).toMatchInlineSnapshot(`
      "import { defineConfig } from 'foo'

      export default defineConfig({
        modules: [
          // about b
          ['b', { deep: true }],
          foo({ x: 1 }),
          ...others,
        ],
        shorthand,
        ...base,
        /* last */
      } satisfies Config)

      export const other = { name: 'app' }
      "
    `);
  });

  it("moves array elements together with their comments", () => {
    expect(
      edit("export default [\n  1, // one\n  2, // two\n  a // last\n]", (config) => {
        config.reverse();
        config.unshift(0);
      }),
    ).toMatchInlineSnapshot(`
      "export default [
        0,
        a, // last
        2, // two
        1 // one
      ]"
    `);
  });

  it("handles single line and empty literals", () => {
    const cases: [string, (config: any) => void][] = [
      ["{}", (c) => (c.a = 1)],
      ["{ a: {}, b: [] }", (c) => (c.b.push("x"), (c.c = { d: 1 }))],
      ["{ a: 1, b: 2 }", (c) => delete c.a],
      ["{ a: 1, b: 2 }", (c) => delete c.b],
      ["{ a: 1 }", (c) => delete c.a],
      ["[1, 2]", (c) => c.shift()],
      ["[1, 2]", (c) => c.unshift(0)],
      ["[1, // one\n2]", (c) => c.pop()],
      ["[1, /* two */ 2]", (c) => c.shift()],
      ["{ // about\n  a: 1 }", (c) => delete c.a],
      ["{ a: 1, a: 2 }", (c) => (c.a = 3)],
      ["{ a: 1, a: 2 }", (c) => delete c.a],
      ["{ a: [1] as const, b: (2) }", (c) => (c.a.push(2), (c.b = 3))],
      ["{ a: fn() }", (c) => c.a.$args.push({ b: 1 })],
      ["{ a: 1 /* , */, b: 2 }", (c) => (c.c = 3)],
    ];
    expect(cases.map(([code, update]) => edit(`export default ${code}`, update).slice(15)))
      .toMatchInlineSnapshot(`
      [
        "{
        a: 1,
      }",
        "{ a: {}, b: ["x"], c: { d: 1 } }",
        "{ b: 2 }",
        "{ a: 1 }",
        "{}",
        "[2]",
        "[0, 1, 2]",
        "[1 // one
      ]",
        "[ /* two */ 2]",
        "{ // about
        }",
        "{ a: 1, a: 3 }",
        "{}",
        "{ a: [1, 2] as const, b: 3 }",
        "{ a: fn({ b: 1 }) }",
        "{ a: 1, /* , */ b: 2, c: 3 }",
      ]
    `);
  });

  it("keeps formatting when a value is replaced with a copy", () => {
    expect(
      edit("export default {\n  a: [\n    1, // one\n  ],\n  b: { ...x, c: 1 },\n}", (config) => {
        config.a = [...config.a, 2];
        config.b = { c: 1 };
      }),
    ).toMatchInlineSnapshot(`
      "export default {
        a: [
          1, // one
          2,
        ],
        b: {
          c: 1,
        },
      }"
    `);
  });

  it("writes special values", () => {
    expect(
      edit("export default {\n  a: 1,\n}", (config) => {
        config.b = [-0, 1n, /x/g, new Date(0), new Set([1]), "\"'\\\n"];
        config["__proto__x"] = Number.NaN;
      }),
    ).toMatchInlineSnapshot(`
      "export default {
        a: 1,
        b: [-0, 1n, /x/g, new Date("1970-01-01T00:00:00.000Z"), new Set([1]), "\\"'\\\\\\n"],
        __proto__x: NaN,
      }"
    `);
  });

  it("preserves CRLF, tabs and BOM", () => {
    expect(
      edit("\uFEFFexport default {\r\n\ta: 1,\r\n}\r\n", (config) => {
        config.b = { c: 2 };
      }),
    ).toBe("\uFEFFexport default {\r\n\ta: 1,\r\n\tb: {\r\n\t\tc: 2,\r\n\t},\r\n}\r\n");
  });

  it("rejects values that cannot be written", () => {
    expect(() => edit("export default {}", (c) => (c.a = () => {}))).toThrow(TypeError);
    expect(() => edit("export default { a: b }", (c) => (c.a.x = 1))).toThrow(TypeError);
  });
});
