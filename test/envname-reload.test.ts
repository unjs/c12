import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolve } from "pathe";
import { watchConfig, type ConfigWatcher } from "../src/index.ts";

describe("watchConfig envName defaulting", () => {
  let dir: string;
  let watcher: ConfigWatcher | undefined;

  beforeEach(async () => {
    dir = await mkdtemp(resolve(tmpdir(), "c12-envname-reload-"));
    vi.stubEnv("NODE_ENV", undefined);
    await writeFile(resolve(dir, ".env"), "NODE_ENV=production\n");
    await writeFile(
      resolve(dir, "test.config.json"),
      JSON.stringify({ flavor: "base", $production: { flavor: "prod" } }),
    );
  });

  afterEach(async () => {
    await watcher?.unwatch();
    watcher = undefined;
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it("applies $<envName> overrides on reload once dotenv defines NODE_ENV (#375)", async () => {
    watcher = await watchConfig({
      cwd: dir,
      name: "test",
      dotenv: { fileName: ".env" },
      packageJson: false,
      debounce: 10,
    });
    // Initial load snapshots envName before dotenv runs (upstream behavior)
    expect(watcher.config.flavor).toBe("base");

    await writeFile(
      resolve(dir, "test.config.json"),
      JSON.stringify({ flavor: "edited", $production: { flavor: "prod-edited" } }),
    );

    await vi.waitFor(() => expect(watcher!.config.flavor).toBe("prod-edited"), {
      timeout: 3000,
    });
  });
});
