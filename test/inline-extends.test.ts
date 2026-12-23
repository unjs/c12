import { execFile } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { normalize } from "pathe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../src/index.ts";

const r = (path: string) => normalize(fileURLToPath(new URL(path, import.meta.url)));

const load = (overrides: Record<string, any>, opts: Record<string, any> = {}) =>
  loadConfig<Record<string, any>>({
    name: "test",
    cwd: r("./fixture/json"),
    configFile: "missing.config",
    rcFile: false,
    overrides,
    ...opts,
  });

describe("inline extends", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extends from an object", async () => {
    const { config, layers } = await load({ a: 1, extends: { a: 2, b: 2 } });
    expect(config).toEqual({ a: 1, b: 2 });
    expect(layers!.at(-1)).toMatchObject({ config: { a: 2, b: 2 }, cwd: r("./fixture/json") });
    expect(warn).not.toHaveBeenCalled();
  });

  it("extends from sync and async functions with context", async () => {
    const { config } = await load(
      { extends: [(ctx: any) => ({ a: ctx.value }), async () => ({ b: 2 })] },
      { context: { value: 1 } },
    );
    expect(config).toEqual({ a: 1, b: 2 });
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps order when mixed with files and nested sources", async () => {
    const { config, layers } = await load({
      extends: [{ from: "first", extends: ["./base.json", { nested: true }] }, { from: "last" }],
    });
    expect(config).toMatchObject({ from: "first", nested: true });
    expect(layers!.filter((l) => l.configFile?.endsWith("/base.json"))).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("applies env config, meta and source options", async () => {
    const { config, layers } = await load(
      {
        extends: [
          [
            { a: 1, $meta: { name: "inline" }, $production: { a: 2 } },
            { meta: { extra: true }, overrides: { b: 3 } },
          ],
        ],
      },
      { envName: "production", omit$Keys: true },
    );
    expect(config).toEqual({ a: 2, b: 3 });
    expect(layers!.at(-1)!.meta).toEqual({ name: "inline", extra: true });
  });

  it("does not mutate shared or frozen objects", async () => {
    const base = Object.freeze({ a: 1, $meta: { name: "base" }, extends: [{ b: 2 }] });
    for (let i = 0; i < 2; i++) {
      const { config } = await load({ extends: [base, () => base] });
      expect(config).toEqual({ a: 1, b: 2 });
    }
    expect(Object.keys(base)).toEqual(["a", "$meta", "extends"]);
  });

  it("merges a shared base only once", async () => {
    const base = { list: ["base"] };
    const fn = () => ({ list: ["fn"] });
    const extend = [
      { a: 1, extends: [base, fn] },
      { b: 1, extends: [() => base, fn] },
    ];
    const { config, layers } = await load({ extends: extend });
    expect(config).toEqual({ a: 1, b: 1, list: ["base", "fn"] });
    expect(layers!.filter((l) => l.config?.list)).toHaveLength(2);

    const { config: dup } = await load({ extends: extend }, { extend: { dedupe: false } });
    expect(dup.list).toHaveLength(4);
  });

  it("merges a base shared between config files only once", async () => {
    const { config } = await load({ extends: ["../inline/a", "../inline/b"] });
    expect(config).toEqual({ a: 1, b: 1, list: ["base"], sibling: true });
    expect(warn).not.toHaveBeenCalled();
  });

  it("does not recurse on circular configs", async () => {
    const circular: Record<string, any> = { a: 1 };
    circular.extends = [circular];
    const circularFn = () => ({ b: 1, extends: [circularFn] });
    const selfFn = () => selfFn;
    for (const dedupe of [true, false]) {
      const { config } = await load(
        { extends: [circular, circularFn, selfFn] },
        { extend: { dedupe } },
      );
      expect(config).toEqual({ a: 1, b: 1 });
    }
  });

  it("unwraps modules imported by configs loaded with jiti", async () => {
    // Node rejects the TS enum in the fixture, so c12 falls back to jiti
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        [
          `import { loadConfig } from ${JSON.stringify(pathToFileURL(r("../src/index.ts")).href)};`,
          `const { config } = await loadConfig({ name: "test", cwd: ${JSON.stringify(r("./fixture/inline/jiti"))} });`,
          `console.log(JSON.stringify(config));`,
        ].join("\n"),
      ],
      { env: { ...process.env, NODE_OPTIONS: "" } },
    );
    expect(JSON.parse(stdout.trim())).toEqual({ jiti: 1, list: ["base"], b: 1 });
  });

  it("extends from promises and modules", async () => {
    const { config } = await load({
      extends: [
        Promise.resolve({ a: 1 }),
        import("./fixture/inline/base.mts"),
        () => import("./fixture/inline/b/missing.config.mts"),
      ],
    });
    expect(config).toEqual({ a: 1, b: 1, list: ["base"] });
    expect(warn).not.toHaveBeenCalled();
  });

  it("supports `source` with an inline config", async () => {
    const { config, layers } = await load({
      extends: { source: { a: 1 }, options: { meta: { name: "ref" } } },
    });
    expect(config).toEqual({ a: 1 });
    expect(layers!.at(-1)!.meta).toEqual({ name: "ref" });
  });

  it("warns for source options passed as a separate item", async () => {
    await load({ extends: ["./base.json", { auth: "SECRET", install: true }] });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain("auth, install");
    expect(warn.mock.calls[0]![0]).not.toContain("SECRET");

    warn.mockClear();
    await load({ extends: ["./base.json", { auth: "x", other: 1 }] });
    await load({ extends: [["./base.json", { auth: "x" }]] });
    expect(warn).not.toHaveBeenCalled();
  });

  it("warns for invalid sources", async () => {
    const { config } = await load({ a: 1, extends: [42, () => undefined, () => [1]] });
    expect(config).toEqual({ a: 1 });
    expect(warn).toHaveBeenCalledTimes(3);
  });
});
