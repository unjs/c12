import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolve } from "pathe";
import { loadConfig } from "../src/index.ts";

describe("global rc", () => {
  let dir: string;
  let home: string;
  let cwd: string;
  const env = {
    HOME: process.env.HOME,
    USERPROFILE: process.env.USERPROFILE,
    XDG_CONFIG_HOME: process.env.XDG_CONFIG_HOME,
  };

  const restoreEnv = () => {
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  };

  beforeEach(async () => {
    dir = await mkdtemp(resolve(tmpdir(), "c12-global-rc-"));
    home = resolve(dir, "home");
    cwd = resolve(dir, "project");
    await mkdir(resolve(home, ".config"), { recursive: true });
    await mkdir(cwd, { recursive: true });
    process.env.HOME = home;
    process.env.USERPROFILE = home;
    delete process.env.XDG_CONFIG_HOME;
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    restoreEnv();
    await rm(dir, { recursive: true, force: true });
  });

  const load = () => loadConfig({ cwd, name: "test", globalRc: true, packageJson: false });

  it("reads the legacy home rc file", async () => {
    await writeFile(resolve(home, ".testrc"), "legacy=true\nshared=home\n");
    const { config } = await load();
    expect(config).toMatchObject({ legacy: true, shared: "home" });
  });

  it("reads the rc file from ~/.config", async () => {
    await writeFile(resolve(home, ".config/.testrc"), "xdg=true\nshared=config\n");
    const { config } = await load();
    expect(config).toMatchObject({ xdg: true, shared: "config" });
  });

  it("prefers ~/.config over the legacy home rc file", async () => {
    await writeFile(resolve(home, ".testrc"), "legacy=true\nshared=home\n");
    await writeFile(resolve(home, ".config/.testrc"), "xdg=true\nshared=config\n");
    const { config } = await load();
    expect(config).toMatchObject({ legacy: true, xdg: true, shared: "config" });
  });

  it("still reads the legacy home rc file when ~/.config rc is empty", async () => {
    await writeFile(resolve(home, ".config/.testrc"), "");
    await writeFile(resolve(home, ".testrc"), "legacy=true\nshared=home\n");
    const { config } = await load();
    expect(config).toMatchObject({ legacy: true, shared: "home" });
  });

  it("prefers the project rc file over both", async () => {
    await writeFile(resolve(home, ".testrc"), "shared=home\n");
    await writeFile(resolve(home, ".config/.testrc"), "shared=config\n");
    await writeFile(resolve(cwd, ".testrc"), "shared=project\n");
    const { config } = await load();
    expect(config).toMatchObject({ shared: "project" });
  });

  it("still reads the legacy home rc file when XDG_CONFIG_HOME is set", async () => {
    const xdg = resolve(dir, "xdg");
    await mkdir(xdg, { recursive: true });
    process.env.XDG_CONFIG_HOME = xdg;
    await writeFile(resolve(xdg, ".testrc"), "xdg=true\nshared=config\n");
    await writeFile(resolve(home, ".testrc"), "legacy=true\nshared=home\n");
    const { config } = await load();
    expect(config).toMatchObject({ xdg: true, legacy: true, shared: "config" });
  });

  it("selects an alternate config set via APPNAME with reusable options", async () => {
    const xdg = resolve(dir, "xdg");
    await mkdir(xdg);
    process.env.XDG_CONFIG_HOME = xdg;
    await Promise.all([
      writeFile(resolve(cwd, "my-app.config.json"), '{"main":"default"}'),
      writeFile(resolve(cwd, "my-app-next.config.json"), '{"main":"alternate"}'),
      writeFile(resolve(xdg, ".my-apprc"), "rc=default\n"),
      writeFile(resolve(xdg, ".my-app-nextrc"), "rc=alternate\n"),
      writeFile(
        resolve(cwd, "package.json"),
        '{"my-app":{"pkg":"default"},"my-app-next":{"pkg":"alternate"}}',
      ),
    ]);
    const options = { cwd, name: "my-app", globalRc: true, packageJson: true };

    vi.stubEnv("MY_APP_APPNAME", undefined);
    vi.stubEnv("MY_APP_APPNAME_CONFIG", undefined);
    vi.stubEnv("MY_APP_APPNAME_PACKAGE", undefined);
    expect((await loadConfig(options)).config).toEqual({
      main: "default",
      rc: "default",
      pkg: "default",
    });

    vi.stubEnv("MY_APP_APPNAME", "my-app-next");
    const { config, configFile } = await loadConfig(options);
    expect(configFile).toBe(resolve(cwd, "my-app-next.config.json"));
    expect(config).toEqual({ main: "alternate", rc: "alternate", pkg: "alternate" });
    expect(options).toEqual({ cwd, name: "my-app", globalRc: true, packageJson: true });

    vi.stubEnv("MY_APP_APPNAME_CONFIG", "my-app");
    expect((await loadConfig(options)).config).toEqual({
      main: "default",
      rc: "default",
      pkg: "alternate",
    });

    vi.stubEnv("MY_APP_APPNAME_CONFIG", "");
    vi.stubEnv("MY_APP_APPNAME_PACKAGE", "my-app");
    expect((await loadConfig(options)).config).toEqual({
      main: "alternate",
      rc: "alternate",
      pkg: "default",
    });

    vi.stubEnv("MY_APP_APPNAME", "");
    vi.stubEnv("MY_APP_APPNAME_PACKAGE", "");
    vi.stubEnv("MY_APP_APPNAME_CONFIG", "my-app-next");
    expect((await loadConfig(options)).config).toEqual({
      main: "alternate",
      rc: "alternate",
      pkg: "default",
    });

    vi.stubEnv("MY_APP_APPNAME_CONFIG", "");
    expect((await loadConfig(options)).config).toEqual({
      main: "default",
      rc: "default",
      pkg: "default",
    });
  });

  it("gives explicit configFile, rcFile, and packageJson options priority over APPNAME", async () => {
    vi.stubEnv("TEST_APPNAME", "alternate");
    vi.stubEnv("TEST_APPNAME_CONFIG", "alternate");
    vi.stubEnv("TEST_APPNAME_PACKAGE", "alternate");
    await Promise.all([
      writeFile(resolve(cwd, "explicit.json"), '{"main":"explicit"}'),
      writeFile(resolve(cwd, ".explicitrc"), "rc=explicit\n"),
      writeFile(resolve(cwd, ".alternaterc"), "rc=alternate\n"),
      writeFile(resolve(cwd, "package.json"), '{"explicit":{"pkg":"explicit"}}'),
    ]);
    const options = { cwd, name: "test", configFile: "explicit", packageJson: "explicit" };
    const { config } = await loadConfig({ ...options, rcFile: ".explicitrc" });
    expect(config).toEqual({ main: "explicit", rc: "explicit", pkg: "explicit" });

    const disabled = await loadConfig({ ...options, rcFile: false, packageJson: false });
    expect(disabled.config).toEqual({ main: "explicit" });
  });
});
