import { fileURLToPath } from "node:url";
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

  it("warns for invalid sources", async () => {
    const { config } = await load({ a: 1, extends: [42, () => undefined, () => [1]] });
    expect(config).toEqual({ a: 1 });
    expect(warn).toHaveBeenCalledTimes(3);
  });
});
