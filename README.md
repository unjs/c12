# ⚙️ c12

<!-- automd:badges color=yellow codecov -->

[![npm version](https://img.shields.io/npm/v/c12?color=yellow)](https://npmjs.com/package/c12)
[![npm downloads](https://img.shields.io/npm/dm/c12?color=yellow)](https://npm.chart.dev/c12)
[![codecov](https://img.shields.io/codecov/c/gh/unjs/c12?color=yellow)](https://codecov.io/gh/unjs/c12)

<!-- /automd -->

c12 (pronounced as /siːtwelv/, like c-twelve) is a smart configuration loader.

> [!NOTE]
> See the [Migration section](#migration) for upgrading from v3 to v4.

## ✅ Features

- `.js`, `.ts`, `.mjs`, `.cjs`, `.mts`, `.cts` config loader with customizable import or [unjs/jiti](https://jiti.unjs.io) fallback.
- `.json` config loader with `JSON.parse` and `.jsonc`, `.json5`, `.yaml`, `.yml`, `.toml` with [unjs/confbox](https://confbox.unjs.io)
- `.config/` directory support ([config dir proposal](https://github.com/pi0/config-dir))
- `.rc` config support with [unjs/rc9](https://github.com/unjs/rc9)
- `.env` support with variable interpolation and optional `_FILE` references resolution
- Multiple sources merged with [unjs/defu](https://github.com/unjs/defu)
- Reads config from the nearest `package.json` file
- [Extends configurations](https://github.com/unjs/c12#extending-configuration) from multiple local or git sources
- Overwrite with [environment-specific configuration](#environment-specific-configuration)
- Config watcher with auto-reload and HMR support
- Create or update configuration files with [magicast](https://github.com/unjs/magicast)

## 🦴 Used by

- [Hey API](https://github.com/hey-api/openapi-ts)
- [Gen API](https://github.com/hairyf/genapi)
- [Kysely](https://github.com/kysely-org/kysely-ctl)
- [Nitro](https://nitro.build/)
- [Nuxt](https://nuxt.com/)
- [Prisma](https://github.com/prisma/prisma)
- [Trigger.dev](https://github.com/triggerdotdev/trigger.dev)
- [UnJS](https://github.com/unjs)
- [WXT](https://github.com/wxt-dev/wxt)

## Usage

Install package:

```sh
# ✨ Auto-detect
npx nypm install c12
```

Import:

```js
// ESM import
import { loadConfig, watchConfig } from "c12";

// or using dynamic import
const { loadConfig, watchConfig } = await import("c12");
```

Load configuration:

```js
// Get loaded config
const { config } = await loadConfig({});

// Get resolved config and extended layers
const { config, configFile, layers } = await loadConfig({});
```

> [!NOTE]
> Merged `config` may share nested object references with `layers[].config`, so mutating `config` can also mutate a layer (and vice versa). If you need to mutate the result, clone it first using a deep clone strategy that fits your config (for example [`klona`](https://github.com/lukeed/klona) or `structuredClone`):
>
> ```js
> import { klona } from "klona";
>
> const { config: _config, layers } = await loadConfig({});
> const config = klona(_config);
> ```

## Loading priority

c12 merged config sources with [unjs/defu](https://github.com/unjs/defu) by below order:

1. Config overrides passed by options
2. Config file in CWD
3. RC file in CWD
4. RC file in the workspace directory
5. RC file in the user's config directory (`$XDG_CONFIG_HOME` or `~/.config`)
6. Legacy RC file in the user's home directory
7. Config from `package.json`
8. Default config passed by options
9. Extended config layers

## Options

### `cwd`

Resolve configuration from this working directory. The default is `process.cwd()`

### `name`

Configuration base name. The default is `config`.

Set `<NAME>_APPNAME` to run the same app with a different config profile. For `name: "my-app"`, setting `MY_APP_APPNAME=my-app-next` selects:

- `my-app-next.config` instead of `my-app.config`
- `.my-app-nextrc` instead of `.my-apprc`
- The `my-app-next` key in `package.json` instead of `my-app` when `packageJson: true`

Switch the sources independently when you only want to try part of a profile:

- `MY_APP_APPNAME_CONFIG=my-app-next` selects the alternate config and RC files.
- `MY_APP_APPNAME_PACKAGE=my-app-next` selects the alternate `package.json` key.

Each source uses its specific variable first, then the shared `<NAME>_APPNAME`, then `name`. For example, set only `MY_APP_APPNAME_CONFIG=my-app-next` to try the alternate files while keeping the `my-app` key in `package.json`.

You can test a new config alongside your usual one without spinning up a container, or run the same container image with a different profile per instance. c12 selects the config; the container runtime provides process and filesystem isolation. The idea comes from Neovim's [`NVIM_APPNAME`](https://neovim.io/doc/user/starting.html#%24NVIM_APPNAME) and its [discussion of isolated configuration profiles](https://github.com/neovim/neovim/issues/21691).

The variable prefix uppercases `name` and replaces characters other than ASCII letters, digits, and underscores with `_`. Unset and empty values are skipped. Explicit filenames, explicit `packageJson` keys, and options that disable a source take precedence. `watchConfig` uses the selections made when the watcher starts.

### `configFile`

Configuration file name without extension. Default is generated from `name` (f.e., if `name` is `foo`, the config file will be => `foo.config`).

### `rcFile`

RC Config file name. Default is generated from `name` (name=foo => `.foorc`).

Set to `false` to disable loading RC config.

### `globalRc`

Load RC config from the workspace directory, the user's config directory (`$XDG_CONFIG_HOME` or `~/.config`) and the user's home directory. Only enabled when `rcFile` is provided. Set to `false` to disable this functionality.

When the same key is set in more than one of these, the workspace wins over the user config directory, which wins over the home directory.

### `dotenv`

Loads `.env` file when `true` or an options object is passed. It is disabled by default.

Supports loading multiple files that extend eachother in left-to-right order when a `fileName`s array of relative/absolute paths is passed in the options object.

**Example:**

```ini
# .env
CONNECTION_POOL_MAX="10"
DATABASE_URL="<...rds...>"
```

```ini
# .env.local
DATABASE_URL="<...localhost...>"
```

```js
export default {
  connectionPoolMax: process.env.CONNECTION_POOL_MAX,
  databaseURL: process.env.DATABASE_URL,
};
```

```ts
import { loadConfig } from "c12";

const config = await loadConfig({
  dotenv: {
    fileName: [".env", ".env.local"],
  },
});

console.log(config.config.connectionPoolMax); // "10"
console.log(config.config.databaseURL); // "<...localhost...>"
```

#### `interpolate`

Enabled by default. Variables within `.env` files are interpolated using `$VAR` or `${VAR}` syntax (use `\${VAR}` to escape). Within braces, a default value can be provided with `${VAR:-default}` (used when `VAR` is unset **or** empty) or `${VAR-default}` (used when `VAR` is unset only). Default values can themselves contain interpolations. A reference that cannot be resolved is kept as-is rather than replaced with an empty value. Set to `false` to disable.

```ini
# .env
BASE_DIR="/test"
# "/test/further"
ANOTHER_DIR="${BASE_DIR}/further"
# "/test/fallback" when CACHE_DIR_INPUT is unset or empty
CACHE_DIR="${CACHE_DIR_INPUT:-${BASE_DIR}/fallback}"
# "info" when LOG_LEVEL_INPUT is unset (an empty value is kept as-is)
LOG_LEVEL="${LOG_LEVEL_INPUT-info}"
# kept as the literal "${UNKNOWN}" since it cannot be resolved
UNRESOLVED="${UNKNOWN}"
```

#### `expandFileReferences`

Disabled by default. Environment variables ending with `_FILE` are resolved by reading the file at the specified path and assigning its trimmed content to the base key (without the `_FILE` suffix). This is useful for container secrets (e.g. Docker, Kubernetes) where sensitive values are mounted as files. Set to `true` to enable. With `interpolate`, the file path can reference other variables (`${SECRETS_DIR}/db_password`), and the file content is used verbatim.

```ini
# .env
DATABASE_PASSWORD_FILE="/run/secrets/db_password"
```

```ts
import { loadConfig } from "c12";

const config = await loadConfig({
  dotenv: {
    expandFileReferences: true,
  },
});

// DATABASE_PASSWORD is now set to the contents of /run/secrets/db_password
```

#### `parse`

Custom `.env` file parser with `(src: string) => Record<string, string>` signature (exported as `DotenvParseFn` type). By default, `node:util.parseEnv` is used when available, falling back to the optional `dotenv` package.

```ts
import { loadConfig } from "c12";
import { parse } from "dotenv";

const config = await loadConfig({
  dotenv: { parse },
});
```

### `packageJson`

Loads config from nearest `package.json` file. It is disabled by default.

If `true` is passed, c12 reads the field whose key is the effective configuration [name](#name).

You can also pass either a string or an array of strings as a value to use those fields.

### `defaults`

Specify default configuration. It has the **lowest** priority and is applied **after extending** config.

### `defaultConfig`

Specify default configuration. It is applied **before** extending config.

### `overrides`

Specify override configuration. It has the **highest** priority and is applied **before extending** config.

[Environment specific configuration](#environment-specific-configuration) keys in `overrides` are applied the same way as in config files.

### `omit$Keys`

Exclude environment-specific and built-in keys start with `$` in the resolved config. The default is `false`.

### `import`

Custom import function used to load configuration files. By default, c12 uses native `import()` with [unjs/jiti](https://github.com/unjs/jiti) as fallback.

**Example:** Using a custom [jiti](https://github.com/unjs/jiti) instance with options:

```js
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {/* jiti options */});

const { config } = await loadConfig({
  import: (id) => jiti.import(id),
});
```

### `jitiOptions`

Options passed to [unjs/jiti](https://github.com/unjs/jiti) when c12 falls back to it for loading config files. Has no effect if a custom `import` is provided.

**Example:**

```js
const { config } = await loadConfig({
  jitiOptions: {
    fsCache: false,
    transformOptions: {/* ... */},
  },
});
```

### `resolveModule`

Custom resolver for picking which export to use from the loaded module. Default: `mod.default` if the module has a `default` export (even when it is `null` or `undefined`), otherwise `mod`.

**Example:** Using a named export:

```js
const { config } = await loadConfig({
  resolveModule: (mod) => mod.myConfig,
});
```

### `giget`

Options passed to [unjs/giget](https://github.com/unjs/giget) when extending layer from git source.

### `merger`

Custom options merger function. Default is [defu](https://github.com/unjs/defu).

**Note:** Custom merge function should deeply merge options with arguments high -> low priority.

### `envMerger`

Custom merger used to apply [environment specific configuration](#environment-specific-configuration) (`$<envName>` and `$env.<envName>` keys) onto the config. Defaults to [`merger`](#merger) (or [defu](https://github.com/unjs/defu)).

**Note:** It only applies when merging the env keys of a layer (or of `overrides`) onto that same layer. Layers (`extends`), `overrides`, RC, `package.json` and `defaults` are still combined with `merger`.

Useful when an environment override should replace a value instead of being merged into it. For example, to replace arrays instead of concatenating them:

```js
import { createDefu } from "defu";

const replaceArrays = createDefu((obj, key, value) => {
  if (Array.isArray(value)) {
    obj[key] = [...value];
    return true;
  }
});

const { config } = await loadConfig({
  envMerger: (...sources) => replaceArrays({}, ...sources),
});
```

### `envName`

Environment name used for [environment specific configuration](#environment-specific-configuration).

The default is `process.env.NODE_ENV`. You can set `envName` to `false` or an empty string to disable the feature.

You can also pass an array of names (e.g. `["production", "prerender"]`) to apply several environments. Later names have higher priority.

### `context`

Context object passed to dynamic config functions.

### `resolve`

You can define a custom function that resolves the config.

### `configFileRequired`

If this option is set to `true`, loader fails if the main config file does not exists.

### `schema`

A [Standard Schema](https://standardschema.dev) (zod, valibot, arktype, ...) used to validate the final config, after all layers are merged.

```js
import { z } from "zod";

const { config } = await loadConfig({
  name: "app",
  schema: z.looseObject({ port: z.coerce.number().default(3000) }),
});
```

The validated output replaces `config`, so schema defaults and transforms are applied (and unknown keys may be stripped depending on your schema). On failure, an error listing all issues is thrown (raw issues are available on `error.cause`).

Notes:

- The schema should output an object.
- Environment-specific keys (`$development`, `$env`, ...) are passed to the schema unless [`omit$Keys`](#omitkeys) is enabled.
- `layers` keep the raw (unvalidated) configs, and the validated `config` may not share references with them.
- With `watchConfig`, a validation error on reload is logged and the previous config is kept.

## Extending configuration

If resolved config contains a `extends` key, it will be used to extend the configuration.

Extending can be nested and each layer can extend from one base or more.

The final config is merged result of extended options and user options with [unjs/defu](https://github.com/unjs/defu).

Each item in extends is a string that can be either an absolute or relative path to the current config file pointing to a config file for extending or the directory containing the config file.
If it starts with either `github:`, `gitlab:`, `bitbucket:`, or `https:`, c12 automatically clones it.

For custom merging strategies, you can directly access each layer with `layers` property.

When the same layer is reached more than once (for example, two layers both extend a shared base), it is only loaded once and the first occurrence is kept. Local layers are compared by the real path of their config file, remote sources by their source string, and layers returned by a custom `resolve` hook by their `configFile` (or `cwd`). Options passed to a repeated reference (such as `meta` or `overrides`) are ignored. Set `extend: { dedupe: false }` to disable this.

**Example:**

```js
// config.ts
export default {
  colors: {
    primary: "user_primary",
  },
  extends: ["./theme"],
};
```

```js
// config.dev.ts
export default {
  dev: true,
};
```

```js
// theme/config.ts
export default {
  extends: "../base",
  colors: {
    primary: "theme_primary",
    secondary: "theme_secondary",
  },
};
```

```js
// base/config.ts
export default {
  colors: {
    primary: "base_primary",
    text: "base_text",
  },
};
```

The loaded configuration would look like this:

```js
const config = {
  dev: true,
  colors: {
    primary: "user_primary",
    secondary: "theme_secondary",
    text: "base_text",
  },
};
```

Layers:

```js
[
  {
    config: {/* theme config */},
    configFile: "/path/to/theme/config.ts",
    cwd: "/path/to/theme ",
  },
  {
    config: {/* base  config */},
    configFile: "/path/to/base/config.ts",
    cwd: "/path/to/base",
  },
  {
    config: {/* dev   config */},
    configFile: "/path/to/config.dev.ts",
    cwd: "/path/",
  },
];
```

### Extending from inline config

Items in `extends` can also be a config object, or a (sync or async) function returning one. This is useful to extend from a config that is imported from another module:

```js
// config.ts
import { baseConfig } from "./base.ts";

export default {
  extends: [baseConfig, "./theme", () => ({ colors: { secondary: "green" } })],
};
```

Promises are awaited and the default export of a module is used, so `import("./base.ts")` works too.

Inline configs support environment-specific keys, `$meta` and nested `extends`. Relative paths in a nested `extends` are resolved from the directory of the config including it. The same object or function is only merged once, unless `extend.dedupe` is `false`.

**Note:** When config files are loaded with the `jiti` fallback, each one gets its own copy of the modules it imports, so an inline config shared between them is merged once per file. Extend from its path instead (`extends: ["./base"]`) to merge it only once.

**Note:** An object with a `source` key is a reference to another source (`{ source, options }`), not an inline config. If your config has its own `source` key, wrap it in a function (`() => ({ source: "src" })`). To pass options to a source in an array, wrap both in a nested array (`[["./theme", { meta }]]`).

## Extending config layer from remote sources

> [!NOTE]
> Extending from remote sources requires the [`giget`](https://giget.unjs.io) peer dependency to be installed.
>
> ```sh
> # ✨ Auto-detect
> npx nypm install giget
> ```

You can also extend configuration from remote sources such as npm or github.

In the repo, there should be a `config.ts` (or `config.{name}.ts`) file to be considered as a valid config layer.

**Example:** Extend from a github repository

```js
// config.ts
export default {
  extends: "gh:user/repo",
};
```

**Example:** Extend from a github repository with branch and subpath

```js
// config.ts
export default {
  extends: "gh:user/repo/theme#dev",
};
```

**Example:** Extend a private repository and install dependencies:

```js
// config.ts
export default {
  extends: [["gh:user/repo", { auth: process.env.GITHUB_TOKEN, install: true }]],
};
```

You can pass more options to `giget: {}` in layer config or disable it by setting it to `false`.

Refer to [unjs/giget](https://giget.unjs.io) for more information.

## Environment-specific configuration

Users can define environment-specific configuration using these config keys:

- `$test: {...}`
- `$development: {...}`
- `$production: {...}`
- `$env: { [env]: {...} }`

c12 tries to match [`envName`](#envname) and override environment config if specified.

**Note:** Environment will be applied when extending each configuration layer and to [`overrides`](#overrides) (including per-layer `extends` overrides). This way layers can provide environment-specific configuration. RC files, `package.json`, `defaultConfig` and `defaults` do not support environment-specific keys.

**Example:**

```js
export default {
  // Default configuration
  logLevel: "info",

  // Environment overrides
  $test: { logLevel: "silent" },
  $development: { logLevel: "warning" },
  $production: { logLevel: "error" },
  $env: {
    staging: { logLevel: "debug" },
  },
};
```

## Typed `defineConfig` helpers

Libraries that expose a typed config file can use [`createDefineConfig`](https://github.com/unjs/c12/blob/main/src/types.ts) to ship a `defineConfig`-style helper for `.ts` configs.

```ts
import { createDefineConfig, loadConfig } from "c12";

interface MyConfig {
  apiUrl: string;
  logLevel?: "info" | "debug" | "error";
}

interface MyMeta {
  name?: string;
  author?: string;
}

export const defineMyConfig = createDefineConfig<MyConfig, MyMeta>();

// my.config.ts
export default defineMyConfig({
  apiUrl: "https://api.example.com",
  logLevel: "info",
  $meta: {
    name: "my-app",
    author: "acme",
  },
  $development: {
    logLevel: "debug",
  },
});
```

`createDefineConfig` is an identity function at runtime. Its value is TypeScript inference: the returned helper accepts your config keys plus c12 reserved keys (`$meta`, `$development`, `$production`, `$test`, `$env`).

Pass the same generics to `loadConfig` so resolved `config` and `meta` stay typed:

```ts
const { config, meta } = await loadConfig<MyConfig, MyMeta>({
  name: "my",
});

config.apiUrl; // string
meta?.author; // string | undefined
```

### `$meta`

`$meta` is a reserved namespace for **layer metadata**, not user-facing options. Use it for values such as layer name, author, repository, or credentials that describe the config layer itself.

c12 reads `$meta` (merged with `sourceOptions.meta` when extending) into the resolved layer's `meta` field and **removes** it from `config`, so it does not mix with regular options.

```ts
const { config, meta, layers } = await loadConfig<MyConfig, MyMeta>({});

// Regular options live on `config`
console.log(config.apiUrl);

// Layer metadata lives on `meta` / `layers[].meta`
console.log(meta?.name);
```

## Watching configuration

you can use `watchConfig` instead of `loadConfig` to load config and watch for changes, add and removals in all expected configuration paths and auto reload with new config.

Watching uses native (non-recursive) [`fs.watch`](https://nodejs.org/api/fs.html#fswatchfilename-options-listener) on the directories of expected config paths, no extra dependencies are needed.

### Lifecycle hooks

- `onWatch`: This function is always called when config is updated, added, or removed before attempting to reload the config.
- `acceptHMR`: By implementing this function, you can compare old and new functions and return `true` if a full reload is not needed.
- `onUpdate`: This function is always called after the new config is updated. If `acceptHMR` returns true, it will be skipped.

```ts
import { watchConfig } from "c12";

const config = watchConfig({
  cwd: ".",
  // debounce: 200 // Default is 100. You can set it to false to disable debounced watcher
  onWatch: (event) => {
    console.log("[watcher]", event.type, event.path);
  },
  acceptHMR({ oldConfig, newConfig, getDiff }) {
    const diff = getDiff();
    if (diff.length === 0) {
      console.log("No config changed detected!");
      return true; // No changes!
    }
  },
  onUpdate({ oldConfig, newConfig, getDiff }) {
    const diff = getDiff();
    console.log("Config updated:\n" + diff.map((i) => i.toJSON()).join("\n"));
  },
});

console.log("watching config files:", config.watchingFiles);
console.log("initial config", config.config);

// Stop watcher when not needed anymore
// await config.unwatch();
```

## Updating config

> [!NOTE]
> This feature is experimental

Update or create a new configuration files.

Add `magicast` peer dependency:

```sh
# ✨ Auto-detect
npx nypm install -D magicast
```

Import util from `c12/update`

```js
const { configFile, created } = await updateConfig({
  cwd: ".",
  configFile: "foo.config",
  onCreate: ({ configFile }) => {
    // You can prompt user if wants to create a new config file and return false to cancel
    console.log(`Creating new config file in ${configFile}...`);
    return "export default { test: true }";
  },
  onUpdate: (config) => {
    // You can update the config contents just like an object
    config.test2 = false;
  },
});

console.log(`Config file ${created ? "created" : "updated"} in ${configFile}`);
```

The default export can be an object or array literal, or an arrow function directly returning one (`(ctx) => ({ ... })`), optionally wrapped in `defineConfig()`. With `onUpdate`, shapes that cannot be edited, such as functions with a block body or variable references (`export default config`), throw an error.

## Configuration functions

You can use a function to define your configuration dynamically based on context.

```ts
// config.ts
export default (ctx) => {
  return {
    apiUrl: ctx?.dev ? "http://localhost:3000" : "https://api.example.com",
  };
};
```

```ts
// Usage
import { loadConfig } from "c12";

const config = await loadConfig({
  context: { dev: true },
});
```

## Migration

### v3 to v4

c12 install size is now down to [380kB](https://packagephobia.com/result?p=c12@4.0.0-beta.2) from [3.44MB](https://packagephobia.com/result?p=c12@3.3.3) ([20 deps](https://npmgraph.js.org/?q=c12@3) to [7 deps](https://npmgraph.js.org/?q=c12#select=c12%404.0.0-beta.2)).

Loading TypeScript files is significantly faster (on cold cache) — simple TS config loads ~2.5x faster ([bench](https://github.com/unjs/c12/tree/main/test/bench)).

- If you need extends feature with remote/git source, install giget as a peer dependency ([docs](#extending-config-layer-from-remote-sources)).
- `watchConfig` now uses native `node:fs` watching. The `chokidar` peer dependency and `chokidarOptions` option are removed (#260).
- If you need legacy TypeScript support (mixed ESM/CJS, no import extensions, etc.), install jiti as a peer dependency (c12 automatically falls back) or provide a [custom import config](#import).
- Dotenv parsing now uses native runtime features (see #296). You might need to add dotenv as a peer dependency only for legacy/Deno support.

## Contribution

<details>
  <summary>Local development</summary>

- Clone this repository
- Install the latest LTS version of [Node.js](https://nodejs.org/en/)
- Enable [Corepack](https://github.com/nodejs/corepack) using `corepack enable`
- Install dependencies using `pnpm install`
- Run tests using `pnpm dev` or `pnpm test`

</details>

<!-- /automd -->

## License

<!-- automd:contributors license=MIT author="pi0" -->

Published under the [MIT](https://github.com/unjs/c12/blob/main/LICENSE) license.
Made by [@pi0](https://github.com/pi0) and [community](https://github.com/unjs/c12/graphs/contributors) 💛
<br><br>
<a href="https://github.com/unjs/c12/graphs/contributors">
<img src="https://contrib.rocks/image?repo=unjs/c12" />
</a>

<!-- /automd -->

<!-- automd:with-automd -->

---

_🤖 auto updated with [automd](https://automd.unjs.io)_

<!-- /automd -->
