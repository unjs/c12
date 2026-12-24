import { fileURLToPath } from "node:url";
import { beforeEach, expect, it, describe, afterAll, vi } from "vitest";
import { join, normalize } from "pathe";
import { mkdir, rm, unlink, writeFile } from "node:fs/promises";
import { loadDotenv, setupDotenv } from "../src/index.ts";

const tmpDir = normalize(fileURLToPath(new URL(".tmp-dotenv", import.meta.url)));
const r = (path: string) => join(tmpDir, path);

const cwdEnvFileName = ".env.12345";
const cwdEnvPath = join(process.cwd(), cwdEnvFileName);

describe("update config file", () => {
  beforeEach(async () => {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    await mkdir(tmpDir, { recursive: true });
  });
  afterAll(async () => {
    // await rm(tmpDir, { recursive: true, force: true });
    await unlink(cwdEnvPath).catch(console.error);
  });
  it("should read .env file into process.env", async () => {
    await setupDotenv({ cwd: tmpDir });
    expect(process.env.dotenv).toBeUndefined();

    await writeFile(r(".env"), "dotenv=123");
    await setupDotenv({ cwd: tmpDir });
    expect(process.env.dotenv).toBe("123");

    await writeFile(r(".env"), "dotenv=456");
    await setupDotenv({ cwd: tmpDir });
    expect(process.env.dotenv).toBe("456");
  });
  it("should not override OS environment values", async () => {
    process.env.override = "os";

    await writeFile(r(".env"), "override=123");
    await setupDotenv({ cwd: tmpDir });
    expect(process.env.override).toBe("os");

    await writeFile(r(".env"), "override=456");
    await setupDotenv({ cwd: tmpDir });
    expect(process.env.override).toBe("os");
  });

  it("should load envs files with the correct priorities", async () => {
    await writeFile(r(".my-env"), "foo=bar");
    await setupDotenv({ cwd: tmpDir, fileName: ".my-env" });
    expect(process.env.foo).toBe("bar");

    await writeFile(r(".my-env"), "fizz=buzz");
    await writeFile(r(".my-env"), "api_key=12345678");
    await writeFile(r(".my-env.local"), "fizz=buzz_local");
    await setupDotenv({ cwd: tmpDir, fileName: [".my-env", ".my-env.local"] });
    expect(process.env.api_key).toBe("12345678");
    expect(process.env.fizz).toBe("buzz_local");
  });

  it("should default to `process.cwd()` when `options.cwd` is not provided", async () => {
    await writeFile(cwdEnvPath, "humpty=dumpty");

    await setupDotenv({ fileName: [cwdEnvFileName] });

    expect(process.env.humpty).toBe("dumpty");
  });

  it("should support _FILE env vars when enabled", async () => {
    const secretPath = r(".secret");
    await writeFile(secretPath, "my-secret-value");
    process.env.TEST_SECRET_FILE = secretPath;

    await setupDotenv({ cwd: tmpDir, expandFileReferences: true });
    expect(process.env.TEST_SECRET).toBe("my-secret-value");

    delete process.env.TEST_SECRET;
    delete process.env.TEST_SECRET_FILE;
  });

  it("should not interpolate the content of _FILE references", async () => {
    await writeFile(r(".secret"), "pa\\$s${HOME}word$USER");
    await writeFile(
      r(".env"),
      `DB_PASSWORD_FILE=${r(".secret")}\nDATABASE_URL=postgres://u:\${DB_PASSWORD}@db`,
    );

    const env = await loadDotenv({
      cwd: tmpDir,
      env: { HOME: "/home/me" },
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.DB_PASSWORD).toBe("pa\\$s${HOME}word$USER");
    expect(env.DATABASE_URL).toBe("postgres://u:pa\\$s${HOME}word$USER@db");
  });

  it("should keep the content of _FILE references literal when loading again", async () => {
    await writeFile(r(".secret"), "pa\\$s${HOME}word");
    await writeFile(r(".env"), `DB_PASSWORD_FILE=${r(".secret")}\nDB_URL=u:\${DB_PASSWORD}@db`);

    const env: Record<string, string> = { HOME: "/home/me" };
    for (let i = 0; i < 2; i++) {
      await setupDotenv({ cwd: tmpDir, env, expandFileReferences: true });
      expect(env.DB_PASSWORD).toBe("pa\\$s${HOME}word");
      expect(env.DB_URL).toBe("u:pa\\$s${HOME}word@db");
    }
  });

  it("should interpolate the path of _FILE references", async () => {
    await mkdir(r("secrets"), { recursive: true });
    await writeFile(r("secrets/api_key"), "my-api-key");
    await writeFile(r(".env"), `SECRETS_DIR=${r("secrets")}\nAPI_KEY_FILE=\${SECRETS_DIR}/api_key`);

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.API_KEY).toBe("my-api-key");
    expect(env.API_KEY_FILE).toBe(r("secrets/api_key"));
  });

  it("should resolve _FILE paths that reference other _FILE values", async () => {
    await mkdir(r("secrets"), { recursive: true });
    await writeFile(r("secrets/api_key"), "my-api-key");
    await writeFile(r(".secrets_dir"), r("secrets"));
    await writeFile(
      r(".env"),
      `API_KEY_FILE=\${SECRETS_DIR}/api_key\nSECRETS_DIR_FILE=${r(".secrets_dir")}`,
    );

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.SECRETS_DIR).toBe(r("secrets"));
    expect(env.API_KEY).toBe("my-api-key");
  });

  it("should use correct _FILE path after dependency resolves, not fallback", async () => {
    await mkdir(r("secrets"), { recursive: true });
    await mkdir(r("fallback"), { recursive: true });
    await writeFile(r("secrets/api_key"), "correct-secret");
    await writeFile(r("fallback/api_key"), "wrong-secret");
    await writeFile(r(".secrets_dir"), r("secrets"));
    await writeFile(
      r(".env"),
      `SECRETS_DIR_FILE=${r(".secrets_dir")}\nAPI_KEY_FILE=\${SECRETS_DIR:-${r("fallback")}}/api_key`,
    );

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.API_KEY).toBe("correct-secret");
  });

  it("should resolve _FILE path that depends on a pending target through an intermediate variable", async () => {
    await mkdir(r("secrets/subpath"), { recursive: true });
    await mkdir(r("fallback/subpath"), { recursive: true });
    await writeFile(r("secrets/subpath/api_key"), "correct-secret");
    await writeFile(r("fallback/subpath/api_key"), "wrong-secret");
    await writeFile(r(".secrets_dir"), r("secrets"));
    await writeFile(
      r(".env"),
      `SECRETS_DIR_FILE=${r(".secrets_dir")}\nSECRET_PATH=\${SECRETS_DIR}/subpath\nAPI_KEY_FILE=\${SECRET_PATH:-${r("fallback/subpath")}}/api_key`,
    );

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.API_KEY).toBe("correct-secret");
  });

  it("should fall back to default path when _FILE dependency cannot load", async () => {
    await mkdir(r("fallback"), { recursive: true });
    await writeFile(r("fallback/api_key"), "fallback-secret");
    await writeFile(
      r(".env"),
      `SECRETS_DIR_FILE=${r(".nonexistent")}\nAPI_KEY_FILE=\${SECRETS_DIR:-${r("fallback")}}/api_key`,
    );

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.API_KEY).toBe("fallback-secret");
  });

  it("should not duplicate surrounding text for guarded _FILE self-references", async () => {
    await mkdir(r("fallback"), { recursive: true });
    await writeFile(r("fallback/api_key"), "fallback-secret");
    await writeFile(r(".env"), `API_KEY_FILE=\${API_KEY_FILE:-${r("fallback")}}/api_key`);

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.API_KEY_FILE).toBe(r("fallback/api_key"));
    expect(env.API_KEY).toBe("fallback-secret");
  });

  it("should read _FILE references again when loading again", async () => {
    await writeFile(r(".env"), `DB_PASSWORD_FILE=${r(".secret")}`);

    const env: Record<string, string> = {};
    const load = () => setupDotenv({ cwd: tmpDir, env, expandFileReferences: true });
    for (const secret of ["old-secret", "pa\\$s${HOME}word"]) {
      await writeFile(r(".secret"), secret);
      await load();
      expect(env.DB_PASSWORD).toBe(secret);
    }

    // The last known value is kept as-is when the file is gone
    await rm(r(".secret"));
    await load();
    expect(env.DB_PASSWORD).toBe("pa\\$s${HOME}word");
  });

  it("should warn about circular _FILE paths", async () => {
    await writeFile(r(".env"), "A_FILE=${B}/key\nB_FILE=${A}/key");

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const env = await loadDotenv({
        cwd: tmpDir,
        env: {},
        interpolate: true,
        expandFileReferences: true,
      });
      expect(env).not.toHaveProperty("A");
      expect(env).not.toHaveProperty("B");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("recursive"));
    } finally {
      warn.mockRestore();
    }
  });

  // Takes exponential time (and hits the test timeout) if shared references are not cached
  it("should resolve shared references once", async () => {
    await writeFile(r(".empty"), "");
    const depth = 20;
    const lines = [`X${depth}_FILE=${r(".empty")}`];
    for (let i = depth - 1; i >= 0; i--) {
      lines.unshift(`X${i}_FILE=${tmpDir}/\${X${i + 1}}\${X${i + 1}}/.empty`);
    }
    await writeFile(r(".env"), lines.join("\n"));

    const env = await loadDotenv({
      cwd: tmpDir,
      env: {},
      interpolate: true,
      expandFileReferences: true,
    });
    expect(env.X0).toBe("");
    expect(env[`X${depth}`]).toBe("");
  });

  it("should not expand _FILE env vars by default", async () => {
    const secretPath = r(".secret");
    await writeFile(secretPath, "my-secret-value");
    process.env.TEST_SECRET_FILE = secretPath;

    await setupDotenv({ cwd: tmpDir });
    expect(process.env.TEST_SECRET).toBeUndefined();

    delete process.env.TEST_SECRET;
    delete process.env.TEST_SECRET_FILE;
  });

  it("should support a custom `parse` function", async () => {
    await writeFile(r(".env"), "custom: parser");
    const parse = vi.fn((src: string) => {
      const [key, value] = src.split(": ");
      return { [key!]: value! };
    });

    const env = await loadDotenv({ cwd: tmpDir, parse });
    expect(parse).toHaveBeenCalledWith("custom: parser");
    expect(env.custom).toBe("parser");

    await setupDotenv({ cwd: tmpDir, parse, env: {} });
    expect(parse).toHaveBeenCalledTimes(2);
  });
});

const interpolateDir = normalize(
  fileURLToPath(new URL(".tmp-dotenv-interpolate", import.meta.url)),
);

describe("dotenv interpolation", () => {
  beforeEach(async () => {
    await rm(interpolateDir, { recursive: true, force: true }).catch(() => {});
    await mkdir(interpolateDir, { recursive: true });
  });
  afterAll(async () => {
    await rm(interpolateDir, { recursive: true, force: true }).catch(() => {});
  });

  const loadEnv = async (contents: string) => {
    await writeFile(join(interpolateDir, ".env"), contents);
    const env = await loadDotenv({
      cwd: interpolateDir,
      env: {},
      interpolate: true,
    });
    return { ...env };
  };

  it("resolves `${VAR}` and `$VAR`", async () => {
    expect(
      await loadEnv(
        [
          "BASE_DIR=/test",
          "BRACED=${BASE_DIR}/further",
          "PLAIN=$BASE_DIR/further",
          "MIXED=${BASE_DIR}:$BASE_DIR",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "BASE_DIR": "/test",
        "BRACED": "/test/further",
        "MIXED": "/test:/test",
        "PLAIN": "/test/further",
      }
    `);
  });

  it("keeps unresolvable references as-is", async () => {
    expect(await loadEnv(["BRACED=${UNSET}", "PLAIN=$UNSET"].join("\n"))).toMatchInlineSnapshot(`
      {
        "BRACED": "\${UNSET}",
        "PLAIN": "$UNSET",
      }
    `);
  });

  it("supports escaping with `\\$`", async () => {
    expect(
      await loadEnv(
        ["BASE_DIR=/test", String.raw`BRACED=\${BASE_DIR}`, String.raw`PLAIN=\$BASE_DIR`].join(
          "\n",
        ),
      ),
    ).toMatchInlineSnapshot(`
      {
        "BASE_DIR": "/test",
        "BRACED": "\${BASE_DIR}",
        "PLAIN": "$BASE_DIR",
      }
    `);
  });

  it("keeps an escaped value literal when it is referenced", async () => {
    const lines = ["BASE_DIR=/test", String.raw`ESCAPED=\${BASE_DIR}`, "REF=${ESCAPED}"];
    const expected = { BASE_DIR: "/test", ESCAPED: "${BASE_DIR}", REF: "${BASE_DIR}" };
    expect(await loadEnv(lines.join("\n"))).toEqual(expected);
    // The result must not depend on whether the reference comes first
    expect(await loadEnv([lines[2], lines[0], lines[1]].join("\n"))).toEqual(expected);
  });

  it("supports `${VAR:-default}` (unset or empty)", async () => {
    expect(
      await loadEnv(
        [
          "SET=value",
          "EMPTY=",
          "FROM_SET=${SET:-fallback}",
          "FROM_EMPTY=${EMPTY:-fallback}",
          "FROM_UNSET=${UNSET:-fallback}",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "EMPTY": "",
        "FROM_EMPTY": "fallback",
        "FROM_SET": "value",
        "FROM_UNSET": "fallback",
        "SET": "value",
      }
    `);
  });

  it("supports `${VAR-default}` (unset only)", async () => {
    expect(
      await loadEnv(
        [
          "SET=value",
          "EMPTY=",
          "FROM_SET=${SET-fallback}",
          "FROM_EMPTY=${EMPTY-fallback}",
          "FROM_UNSET=${UNSET-fallback}",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "EMPTY": "",
        "FROM_EMPTY": "",
        "FROM_SET": "value",
        "FROM_UNSET": "fallback",
        "SET": "value",
      }
    `);
  });

  it("supports empty default values", async () => {
    expect(await loadEnv(["EMPTY=", "A=${UNSET:-}", "B=${EMPTY:-}", "C=${UNSET-}"].join("\n")))
      .toMatchInlineSnapshot(`
      {
        "A": "",
        "B": "",
        "C": "",
        "EMPTY": "",
      }
    `);
  });

  it("supports nested default values", async () => {
    expect(
      await loadEnv(
        [
          "BASE_DIR=/test",
          "NESTED=${UNSET:-${BASE_DIR}/nested}",
          "NESTED_DEFAULT=${UNSET:-${ALSO_UNSET:-deep}}",
          "NESTED_MISSING=${UNSET:-${ALSO_UNSET}}",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "BASE_DIR": "/test",
        "NESTED": "/test/nested",
        "NESTED_DEFAULT": "deep",
        "NESTED_MISSING": "\${ALSO_UNSET}",
      }
    `);
  });

  it("supports special characters within default values", async () => {
    expect(
      await loadEnv(
        [
          "URL='${UNSET:-https://example.com/a b.c}'",
          "PRICE='${UNSET:-$5.00}'",
          "COLON='${UNSET:-a:b:c}'",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "COLON": "a:b:c",
        "PRICE": "$5.00",
        "URL": "https://example.com/a b.c",
      }
    `);
  });

  it("only supports default values within braces", async () => {
    expect(await loadEnv(["NAME=c12", "SET=$NAME-suffix", "UNSET=$UNKNOWN-suffix"].join("\n")))
      .toMatchInlineSnapshot(`
      {
        "NAME": "c12",
        "SET": "c12-suffix",
        "UNSET": "$UNKNOWN-suffix",
      }
    `);
  });

  it("supports `:` within variable names", async () => {
    expect(
      await loadEnv(
        ["COLON=${a:b:-c}", "TRAILING_COLON=${a::-b}", "IN_DEFAULT=${UNSET:-:b}"].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "COLON": "c",
        "IN_DEFAULT": ":b",
        "TRAILING_COLON": "b",
      }
    `);
  });

  it("stops an unbraced `$VAR` at a `:`", async () => {
    expect(
      await loadEnv(
        [
          "HOST=localhost",
          "PORT=5432",
          "USER=admin",
          "PASSWORD=secret",
          "ADDR=$HOST:$PORT",
          "DATABASE_URL=postgres://$USER:$PASSWORD@$HOST:$PORT/app",
          "TRAILING=$HOST:",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "ADDR": "localhost:5432",
        "DATABASE_URL": "postgres://admin:secret@localhost:5432/app",
        "HOST": "localhost",
        "PASSWORD": "secret",
        "PORT": "5432",
        "TRAILING": "localhost:",
        "USER": "admin",
      }
    `);
  });

  it("supports braces within default values", async () => {
    expect(
      await loadEnv(
        ["BARE='${UNSET:-{a}b}'", "JSON='${UNSET:-{\"j\":1}}'", "ESCAPED='${UNSET:-a\\}b}'"].join(
          "\n",
        ),
      ),
    ).toMatchInlineSnapshot(`
      {
        "BARE": "{a}b",
        "ESCAPED": "a}b",
        "JSON": "{"j":1}",
      }
    `);
  });

  it("keeps degenerate references as-is", async () => {
    expect(
      await loadEnv(
        [
          "SET=value",
          "UNTERMINATED=${SET:-",
          "EMPTY_REF=${}",
          "NO_KEY=${:-x}",
          "LONE_DOLLAR=$",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "EMPTY_REF": "\${}",
        "LONE_DOLLAR": "$",
        "NO_KEY": "\${:-x}",
        "SET": "value",
        "UNTERMINATED": "\${SET:-",
      }
    `);
  });

  it("does not mangle `$` replacement patterns within values", async () => {
    expect(await loadEnv(["AMP=$&", "REF=${AMP}", "BASE_DIR=/test", "STRAY=$BASE_DIR}"].join("\n")))
      .toMatchInlineSnapshot(`
      {
        "AMP": "$&",
        "BASE_DIR": "/test",
        "REF": "$&",
        "STRAY": "/test}",
      }
    `);
  });

  it("does not warn for self references guarded by a default", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await loadEnv(
        [
          "PORT=${PORT-3000}",
          "LOG_LEVEL=${LOG_LEVEL:-info}",
          "NESTED=${NESTED:-${NESTED:-x}}",
        ].join("\n"),
      ),
    ).toMatchInlineSnapshot(`
      {
        "LOG_LEVEL": "info",
        "NESTED": "x",
        "PORT": "3000",
      }
    `);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("does not duplicate surrounding text for guarded self references", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(
      await loadEnv(
        [
          "OTHER_BEFORE=$API_URL",
          "API_URL=https://${API_URL:-localhost}/api",
          "OTHER_AFTER=$API_URL",
          "TAG=v-${TAG-0}-rc",
        ].join("\n"),
      ),
    ).toEqual({
      OTHER_BEFORE: "https://localhost/api",
      API_URL: "https://localhost/api",
      OTHER_AFTER: "https://localhost/api",
      TAG: "v-0-rc",
    });
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it("warns with the starting key for direct self references", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await loadEnv("SELF=prefix_${SELF}")).toEqual({
      SELF: "",
    });
    expect(warn).toHaveBeenCalledWith(
      "Please avoid recursive environment variables ( loop: SELF > SELF )",
    );
    warn.mockRestore();
  });

  it("warns and resolves to an empty value for recursive variables", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await loadEnv(["A=${B}", "B=${A}"].join("\n"))).toMatchInlineSnapshot(`
      {
        "A": "",
        "B": "",
      }
    `);
    expect(warn).toHaveBeenCalledWith(
      "Please avoid recursive environment variables ( loop: A > B > A )",
    );
    warn.mockRestore();
  });

  it("warns for recursive variables reached through a default value", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await loadEnv(["A=${B:-${A}}"].join("\n"))).toMatchInlineSnapshot(`
      {
        "A": "",
      }
    `);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
