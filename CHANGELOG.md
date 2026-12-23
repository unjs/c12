# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## v4.0.0-rc.5

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-rc.4...v4.0.0-rc.5)

### 🚀 Enhancements

- **loader:** Support inline configs and functions in `extends` ([#376](https://github.com/unjs/c12/pull/376))

### 🩹 Fixes

- **updateConfig:** Update configs returned by an arrow function ([#371](https://github.com/unjs/c12/pull/371))
- **dotenv:** Interpolate `_FILE` paths and keep file contents literal ([#366](https://github.com/unjs/c12/pull/366))

### ❤️ Contributors

- SwastikTripathi ([@SwastikTripathi](https://github.com/SwastikTripathi))
- Pi0x <x@pi0.io>
- Mansur Akhmadi <mansurakhmadi@gmail.com>

## v4.0.0-rc.4

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-rc.3...v4.0.0-rc.4)

### 🩹 Fixes

- **loader:** Reload changed config files on Bun ([d0d2129](https://github.com/unjs/c12/commit/d0d2129))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v4.0.0-rc.3

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-rc.2...v4.0.0-rc.3)

### 🚀 Enhancements

- Dedupe extended layers ([#345](https://github.com/unjs/c12/pull/345))

### 🩹 Fixes

- Dedupe repeated `envName` entries ([da5a9f3](https://github.com/unjs/c12/commit/da5a9f3))
- **updateConfig:** Resolve dotted config names in `.config` dir like the loader ([#352](https://github.com/unjs/c12/pull/352))
- **loader:** Treat a null config or a config function returning nothing as empty ([#349](https://github.com/unjs/c12/pull/349))
- Handle layers resolving to `null` or `undefined` ([#355](https://github.com/unjs/c12/pull/355))
- **loader:** Keep null configs null so empty layers are skipped ([e6ad3ad](https://github.com/unjs/c12/commit/e6ad3ad))
- Apply env-specific config to `overrides` ([#353](https://github.com/unjs/c12/pull/353))
- **dotenv:** Resolve references against raw values so escaped literals stay literal ([#348](https://github.com/unjs/c12/pull/348))
- **loader:** Resolve `export default null` to an empty config instead of the module namespace ([#357](https://github.com/unjs/c12/pull/357))

### 📖 Documentation

- Link documentation references in v4 migration guide ([#350](https://github.com/unjs/c12/pull/350))

### ✅ Tests

- **watch:** Skip parent dir rename test on windows ([9f8e54c](https://github.com/unjs/c12/commit/9f8e54c))

### ❤️ Contributors

- Pi0x <x@pi0.io>
- Kevin ([@kevin9327](https://github.com/kevin9327))
- Daniel Roe ([@danielroe](https://github.com/danielroe))
- Pooya Parsa ([@pi0](https://github.com/pi0))
- Alperen ([@lprnmns](https://github.com/lprnmns))
- Raphael Fakhri <rjf11@mail.aub.edu>
- Mawonekev <mawonekev@gmail.com>

## v4.0.0-rc.2

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-rc.1...v4.0.0-rc.2)

### 🚀 Enhancements

- **dotenv:** Support `${VAR:-default}` fallback syntax ([#337](https://github.com/unjs/c12/pull/337))
- **dotenv:** Support custom `parse` option ([c299035](https://github.com/unjs/c12/commit/c299035))
- Support multiple env names in `envName` ([7cd4a6d](https://github.com/unjs/c12/commit/7cd4a6d))
- Add envMerger option for env-specific overrides ([#341](https://github.com/unjs/c12/pull/341))
- ⚠️  Use native `node:fs` watcher instead of chokidar ([#342](https://github.com/unjs/c12/pull/342))
- Support `schema` option for standard schema validation ([#343](https://github.com/unjs/c12/pull/343))

### 🩹 Fixes

- **dotenv:** Stop an unbraced `$VAR` reference at a `:` ([#339](https://github.com/unjs/c12/pull/339))
- **watch:** Handle replaced dirs, symlinks, hook errors and unwatch races ([bf5c3c2](https://github.com/unjs/c12/commit/bf5c3c2))
- Support non-extensible config objects ([#323](https://github.com/unjs/c12/pull/323))

### 📖 Documentation

- Note shared references between merged config and layers ([eff5fe8](https://github.com/unjs/c12/commit/eff5fe8))

### 🏡 Chore

- Update deps ([f6a4922](https://github.com/unjs/c12/commit/f6a4922))

#### ⚠️ Breaking Changes

- ⚠️  Use native `node:fs` watcher instead of chokidar ([#342](https://github.com/unjs/c12/pull/342))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Naveentehrpariya ([@naveentehrpariya](https://github.com/naveentehrpariya))
- Pi0x <x@pi0.io>
- Mochammad Fadhlan Al-Ghiffari ([@MFA-G](https://github.com/MFA-G))

## v4.0.0-rc.1

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-beta.5...v4.0.0-rc.1)

### 🚀 Enhancements

- Read global rc from xdg config dir ([#328](https://github.com/unjs/c12/pull/328))

### 🔥 Performance

- Load `pkg-types` only when it is needed ([#330](https://github.com/unjs/c12/pull/330))

### 🩹 Fixes

- Install layer deps with `--ignore-workspace` ([#318](https://github.com/unjs/c12/pull/318))
- Normalize layer `install` option ([72709ac](https://github.com/unjs/c12/commit/72709ac))
- Parse `.json` configs with `JSON.parse` ([6a4dfc6](https://github.com/unjs/c12/commit/6a4dfc6))
- Allow trailing commas in `.jsonc` configs ([ef6eb78](https://github.com/unjs/c12/commit/ef6eb78))

### 📖 Documentation

- Document createDefineConfig and $meta ([#327](https://github.com/unjs/c12/pull/327))

### 🏡 Chore

- Update release script ([435d33d](https://github.com/unjs/c12/commit/435d33d))
- Update deps ([4886c34](https://github.com/unjs/c12/commit/4886c34))
- Update tsconfig ([c882c22](https://github.com/unjs/c12/commit/c882c22))
- Update deps ([af745db](https://github.com/unjs/c12/commit/af745db))
- Update confbox ([fdb1760](https://github.com/unjs/c12/commit/fdb1760))
- Update lockfile ([ba7551c](https://github.com/unjs/c12/commit/ba7551c))
- Prepare for rc ([81f7cce](https://github.com/unjs/c12/commit/81f7cce))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Vittorio Esposito <esposito.vittorio@rocketmail.com>
- Daniel Roe ([@danielroe](https://github.com/danielroe))
- Lubos ([@mrlubos](https://github.com/mrlubos))

## v4.0.0-beta.5

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-beta.4...v4.0.0-beta.5)

### 🚀 Enhancements

- Support `jitiOptions` ([e968ad7](https://github.com/unjs/c12/commit/e968ad7))

### 📖 Documentation

- Add genapi to the 'Used Projects' list ([#312](https://github.com/unjs/c12/pull/312))

### 🏡 Chore

- Update deps ([2e2d54a](https://github.com/unjs/c12/commit/2e2d54a))
- Update release script ([f5a03a3](https://github.com/unjs/c12/commit/f5a03a3))

### ✅ Tests

- Add tests for `jitiOptions` ([c918506](https://github.com/unjs/c12/commit/c918506))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Mao Mr ([@hairyf](https://github.com/hairyf))

## v4.0.0-beta.4

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-beta.3...v4.0.0-beta.4)

### 🩹 Fixes

- Bust esm module cache for native js config imports ([#306](https://github.com/unjs/c12/pull/306))
- **loader:** Use statSync to detect directories with dots in name ([#305](https://github.com/unjs/c12/pull/305))

### 🏡 Chore

- Update deps ([5eb0366](https://github.com/unjs/c12/commit/5eb0366))
- Init agents.md ([be767fa](https://github.com/unjs/c12/commit/be767fa))
- Fix ref in claude.md ([f65b96f](https://github.com/unjs/c12/commit/f65b96f))

### ❤️ Contributors

- Terminalchai <terminalchai@gmail.com>
- Pooya Parsa ([@pi0](https://github.com/pi0))
- Daniel Roe ([@danielroe](https://github.com/danielroe))

## v4.0.0-beta.3

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-beta.2...v4.0.0-beta.3)

### 🩹 Fixes

- Disable `expandFileReferences` by default ([#303](https://github.com/unjs/c12/pull/303))

### 📖 Documentation

- Add migration section ([85ba131](https://github.com/unjs/c12/commit/85ba131))

### 🏡 Chore

- Update deps ([51e3b71](https://github.com/unjs/c12/commit/51e3b71))
- Ignore .tmp for oxfmt ([01d8fb2](https://github.com/unjs/c12/commit/01d8fb2))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Mila ([@locksten](https://github.com/locksten))

## v4.0.0-beta.2

[compare changes](https://github.com/unjs/c12/compare/v4.0.0-beta.1...v4.0.0-beta.2)

### 🚀 Enhancements

- Support expanding env with `_FILE` references ([#297](https://github.com/unjs/c12/pull/297))

### 🔥 Performance

- Use native dotenv parser ([#296](https://github.com/unjs/c12/pull/296))

### 📦 Build

- Optional giget peer dependency ([25ee78f](https://github.com/unjs/c12/commit/25ee78f))

### 🏡 Chore

- Strict esm-ts syntax ([46703bc](https://github.com/unjs/c12/commit/46703bc))
- Add bench ([cd3f225](https://github.com/unjs/c12/commit/cd3f225))
- Use named exports ([c9d6b25](https://github.com/unjs/c12/commit/c9d6b25))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v4.0.0-beta.1

[compare changes](https://github.com/unjs/c12/compare/v3.3.3...v4.0.0-beta.1)

### 🔥 Performance

- ⚠️ Optional jiti loader ([#295](https://github.com/unjs/c12/pull/295))

### 📦 Build

- Simplify exports field ([5297997](https://github.com/unjs/c12/commit/5297997))
- Make `chokidar` optional peer dependency ([8b7c6a2](https://github.com/unjs/c12/commit/8b7c6a2))

### 🏡 Chore

- Update release script ([49106de](https://github.com/unjs/c12/commit/49106de))
- Use oxlint and oxfmt ([7874678](https://github.com/unjs/c12/commit/7874678))
- Update deps ([58e7800](https://github.com/unjs/c12/commit/58e7800))
- Prepare for v4 ([df97bab](https://github.com/unjs/c12/commit/df97bab))

#### ⚠️ Breaking Changes

- ⚠️ Optional jiti loader ([#295](https://github.com/unjs/c12/pull/295))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v3.3.3

[compare changes](https://github.com/unjs/c12/compare/v3.3.2...v3.3.3)

### 📦 Build

- Update chokidar to 5.x ([0dcf338](https://github.com/unjs/c12/commit/0dcf338))

### 🏡 Chore

- Update dev deps ([78ca00b](https://github.com/unjs/c12/commit/78ca00b))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v3.3.2

[compare changes](https://github.com/unjs/c12/compare/v3.3.1...v3.3.2)

### 📖 Documentation

- Fix typo in `globalRc` option ([#281](https://github.com/unjs/c12/pull/281))

### 📦 Build

- Switch to obuild (rolldown) ([9addbb1](https://github.com/unjs/c12/commit/9addbb1))
- Relax `magicast` peer dependency range ([eae6be1](https://github.com/unjs/c12/commit/eae6be1))

### 🏡 Chore

- Update dev deps ([26fe8fe](https://github.com/unjs/c12/commit/26fe8fe))
- Update deps ([16fd49d](https://github.com/unjs/c12/commit/16fd49d))
- Update deps ([120c0e6](https://github.com/unjs/c12/commit/120c0e6))
- Update scripts ([543b39c](https://github.com/unjs/c12/commit/543b39c))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Jan T. Sott <git@idleberg.com>

## v3.3.1

[compare changes](https://github.com/unjs/c12/compare/v3.3.0...v3.3.1)

### 🩹 Fixes

- Extend with explicit extensions only ([#268](https://github.com/unjs/c12/pull/268), [#276](https://github.com/unjs/c12/pull/276))

### 🏡 Chore

- Update lockfile ([7dc6386](https://github.com/unjs/c12/commit/7dc6386))
- Update fixture ([128f2f6](https://github.com/unjs/c12/commit/128f2f6))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Ígor Jacaúna ([@igorjacauna](https://github.com/igorjacauna))

## v3.3.0

[compare changes](https://github.com/unjs/c12/compare/v3.2.0...v3.3.0)

### 🚀 Enhancements

- Support loading config with array exports ([#272](https://github.com/unjs/c12/pull/272))
- Allow extends without extension ([#268](https://github.com/unjs/c12/pull/268))

### 🩹 Fixes

- **loadDotenv:** `cwd` is optional ([#273](https://github.com/unjs/c12/pull/273))

### 📖 Documentation

- Improve `dotenv` section with multiple files example ([#270](https://github.com/unjs/c12/pull/270))

### 🏡 Chore

- Update readme ([5f803d6](https://github.com/unjs/c12/commit/5f803d6))
- Sort a-z ([40207d2](https://github.com/unjs/c12/commit/40207d2))
- Update lockfile ([2cc4f5e](https://github.com/unjs/c12/commit/2cc4f5e))
- Update lockfile ([38e04db](https://github.com/unjs/c12/commit/38e04db))

### ✅ Tests

- Add missing await ([63e5b5e](https://github.com/unjs/c12/commit/63e5b5e))
- Update snapshot ([bc671c4](https://github.com/unjs/c12/commit/bc671c4))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- Devbro1 <farzadk@gmail.com>
- Carson ([@carson2222](https://github.com/carson2222))
- Igal Klebanov <igalklebanov@gmail.com>

## v3.2.0

[compare changes](https://github.com/unjs/c12/compare/v3.1.0...v3.2.0)

### 🚀 Enhancements

- Support scoped env files ([#256](https://github.com/unjs/c12/pull/256))
- Support `context` for function config ([#258](https://github.com/unjs/c12/pull/258))
- Support `configFileRequired` ([#241](https://github.com/unjs/c12/pull/241))

### 🏡 Chore

- **readme:** Add prisma to the "used by" list ([#255](https://github.com/unjs/c12/pull/255))
- Update deps ([bb49bc2](https://github.com/unjs/c12/commit/bb49bc2))
- Update dotenv to v17 ([9044e56](https://github.com/unjs/c12/commit/9044e56))
- Simplify readme ([61fdae7](https://github.com/unjs/c12/commit/61fdae7))
- Simplify docs ([e896c6a](https://github.com/unjs/c12/commit/e896c6a))

### ✅ Tests

- Update snapshot ([c4db5e5](https://github.com/unjs/c12/commit/c4db5e5))

### ❤️ Contributors

- Kanon ([@ysknsid25](https://github.com/ysknsid25))
- Pooya Parsa ([@pi0](https://github.com/pi0))
- SilverSnow <1664816390@qq.com>
- Giorgio Boa ([@gioboa](https://github.com/gioboa))
- Alberto Schiabel ([@jkomyno](https://github.com/jkomyno))

## v3.1.0

[compare changes](https://github.com/unjs/c12/compare/v3.0.4...v3.1.0)

### 🚀 Enhancements

- Pass raw configs to function sources ([#253](https://github.com/unjs/c12/pull/253))

### 📖 Documentation

- Update nitro link ([#248](https://github.com/unjs/c12/pull/248))

### 🏡 Chore

- Update deps ([998de19](https://github.com/unjs/c12/commit/998de19))
- Lint ([2a6a251](https://github.com/unjs/c12/commit/2a6a251))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))
- @beer ([@iiio2](https://github.com/iiio2))

## v3.0.4

[compare changes](https://github.com/unjs/c12/compare/v3.0.3...v3.0.4)

### 🩹 Fixes

- Handle watcher reload errors ([#247](https://github.com/unjs/c12/pull/247))

### 🏡 Chore

- Update deps ([1891b2e](https://github.com/unjs/c12/commit/1891b2e))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v3.0.3

[compare changes](https://github.com/unjs/c12/compare/v3.0.2...v3.0.3)

### 🩹 Fixes

- Check if `.env/` is a directory before accessing ([#238](https://github.com/unjs/c12/pull/238))
- Update dotenv assigned env variables on subsequent calls ([#243](https://github.com/unjs/c12/pull/243))

### 📖 Documentation

- Add `resolve` option ([#240](https://github.com/unjs/c12/pull/240))
- Remove unsupported `configFile: false` ([#239](https://github.com/unjs/c12/pull/239))

### 🏡 Chore

- Update deps ([b5b3e43](https://github.com/unjs/c12/commit/b5b3e43))
- Update confbox to 0.2x ([cbbf9a5](https://github.com/unjs/c12/commit/cbbf9a5))

### ✅ Tests

- Only include `src` for coverage report ([#242](https://github.com/unjs/c12/pull/242))

### ❤️ Contributors

- Kricsleo ([@kricsleo](https://github.com/kricsleo))
- Kanon ([@ysknsid25](https://github.com/ysknsid25))
- Daniel Roe ([@danielroe](https://github.com/danielroe))
- Pooya Parsa ([@pi0](https://github.com/pi0))

## v3.0.2

[compare changes](https://github.com/unjs/c12/compare/v3.0.1...v3.0.2)

### 🏡 Chore

- Update exsolve to 1.0.0 ([937bfe4](https://github.com/unjs/c12/commit/937bfe4))
- Update deps ([0156c8d](https://github.com/unjs/c12/commit/0156c8d))

### ❤️ Contributors

- Pooya Parsa ([@pi0](https://github.com/pi0))

## v3.0.1

[compare changes](https://github.com/unjs/c12/compare/v3.0.0...v3.0.1)

### 🩹 Fixes

- Fix windows related resolve issues ([#235](https://github.com/unjs/c12/pull/235))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v3.0.0

[compare changes](https://github.com/unjs/c12/compare/v2.0.4...v3.0.0)

### 🩹 Fixes

- Allow custom giget provider ([#207](https://github.com/unjs/c12/pull/207))

### 💅 Refactors

- Migrate from `mlly` to `exsolve` for module resolution ([822af14](https://github.com/unjs/c12/commit/822af14))
- Fully migrate to exsolve for module resolution ([146899e](https://github.com/unjs/c12/commit/146899e))

### 📦 Build

- ⚠️ Esm-only ([d53d0a2](https://github.com/unjs/c12/commit/d53d0a2))

### 🏡 Chore

- Update deps ([83da8d6](https://github.com/unjs/c12/commit/83da8d6))
- Update pkg-types to v2 ([6607dcf](https://github.com/unjs/c12/commit/6607dcf))
- Update lock file ([e180e22](https://github.com/unjs/c12/commit/e180e22))
- Update giget to v2 ([89d16b3](https://github.com/unjs/c12/commit/89d16b3))

#### ⚠️ Breaking Changes

- ⚠️ Esm-only ([d53d0a2](https://github.com/unjs/c12/commit/d53d0a2))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Ayax <simonskyskate@hotmail.com>

## v2.0.4

[compare changes](https://github.com/unjs/c12/compare/v2.0.3...v2.0.4)

### 📦 Build

- Fix typo in exports ([82f560c](https://github.com/unjs/c12/commit/82f560c))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.3

[compare changes](https://github.com/unjs/c12/compare/v2.0.2...v2.0.3)

### 💅 Refactors

- Upgrade to ohash v2 ([#230](https://github.com/unjs/c12/pull/230))

### 📦 Build

- Update `exports` ([acee667](https://github.com/unjs/c12/commit/acee667))

### 🏡 Chore

- Update deps ([f5badac](https://github.com/unjs/c12/commit/f5badac))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.2

[compare changes](https://github.com/unjs/c12/compare/v2.0.1...v2.0.2)

### 🩹 Fixes

- Preserve `meta` for main config ([#227](https://github.com/unjs/c12/pull/227))

### 📖 Documentation

- Add kysely-ctl to readme ([#225](https://github.com/unjs/c12/pull/225))

### 🏡 Chore

- Update readme ([bc5a6b6](https://github.com/unjs/c12/commit/bc5a6b6))
- Update deps ([0d4778b](https://github.com/unjs/c12/commit/0d4778b))
- Fix ci ([38a0e95](https://github.com/unjs/c12/commit/38a0e95))
- Update pathe to 2.x ([cc72a9a](https://github.com/unjs/c12/commit/cc72a9a))

### ❤️ Contributors

- Daniel Roe ([@danielroe](http://github.com/danielroe))
- Pooya Parsa ([@pi0](http://github.com/pi0))
- Igal Klebanov <igalklebanov@gmail.com>

## v2.0.1

[compare changes](https://github.com/unjs/c12/compare/v2.0.0...v2.0.1)

### 🩹 Fixes

- Update to jiti 2.3 ([1420b72](https://github.com/unjs/c12/commit/1420b72))

### 🏡 Chore

- Update deps ([40b510e](https://github.com/unjs/c12/commit/40b510e))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.0

[compare changes](https://github.com/unjs/c12/compare/v2.0.0-beta.3...v2.0.0)

### 🏡 Chore

- Update release script ([7cfd90f](https://github.com/unjs/c12/commit/7cfd90f))
- Update deps ([6639a4b](https://github.com/unjs/c12/commit/6639a4b))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.0-beta.3

[compare changes](https://github.com/unjs/c12/compare/v2.0.0-beta.2...v2.0.0-beta.3)

### 💅 Refactors

- Update to jiti 2.0.0 ([c2cc1e9](https://github.com/unjs/c12/commit/c2cc1e9))

### 🏡 Chore

- Update deps ([24e8c47](https://github.com/unjs/c12/commit/24e8c47))
- Update chokidar to v4 ([77aa9a2](https://github.com/unjs/c12/commit/77aa9a2))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.0-beta.2

[compare changes](https://github.com/unjs/c12/compare/v2.0.0-beta.1...v2.0.0-beta.2)

### 🚀 Enhancements

- Allow disabling remote extend with `giget: false` ([#181](https://github.com/unjs/c12/pull/181))
- Support update existing `.config/[name].[ext]` config ([#169](https://github.com/unjs/c12/pull/169))

### 🩹 Fixes

- **updateConfig:** Properly resolve config relative to cwd ([#188](https://github.com/unjs/c12/pull/188))

### 🏡 Chore

- Update deps ([6d22a97](https://github.com/unjs/c12/commit/6d22a97))

### ❤️ Contributors

- Yizack Rangel ([@Yizack](http://github.com/Yizack))
- Samuel Braun <office.samigo.a@gmail.com>
- Pooya Parsa ([@pi0](http://github.com/pi0))

## v2.0.0-beta.1

[compare changes](https://github.com/unjs/c12/compare/v1.11.1...v2.0.0-beta.1)

### 🚀 Enhancements

- Upgrade to jiti v2 beta ([#172](https://github.com/unjs/c12/pull/172))

### 🏡 Chore

- Aadd hey-api to list of users ([#171](https://github.com/unjs/c12/pull/171))
- Update release script for beta ([0127b2d](https://github.com/unjs/c12/commit/0127b2d))
- Stricter tsconfig ([e930e6b](https://github.com/unjs/c12/commit/e930e6b))
- Update deps ([da3595c](https://github.com/unjs/c12/commit/da3595c))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Lubos ([@mrlubos](http://github.com/mrlubos))

## v1.11.1

[compare changes](https://github.com/unjs/c12/compare/v1.11.0...v1.11.1)

### 🩹 Fixes

- **update:** Await on `onUpdate` ([6b37c98](https://github.com/unjs/c12/commit/6b37c98))
- **update:** Respect falsy value of `onCreate` ([cc4e991](https://github.com/unjs/c12/commit/cc4e991))
- **update:** Use relative path to resolve config ([8b58b25](https://github.com/unjs/c12/commit/8b58b25))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.11.0

[compare changes](https://github.com/unjs/c12/compare/v1.10.0...v1.11.0)

### 🚀 Enhancements

- Resolvable configs ([#159](https://github.com/unjs/c12/pull/159))
- Custom merger to replace built-in defu ([#160](https://github.com/unjs/c12/pull/160))
- Config update util ([#162](https://github.com/unjs/c12/pull/162))

### 🩹 Fixes

- **loadConfig:** `config` is not nullable ([#161](https://github.com/unjs/c12/pull/161))

### 💅 Refactors

- Internally use named sources ([#158](https://github.com/unjs/c12/pull/158))

### 🏡 Chore

- Update dependencies ([3105900](https://github.com/unjs/c12/commit/3105900))
- Update to eslint v9 ([ddbb78c](https://github.com/unjs/c12/commit/ddbb78c))
- Lint ([06f21a1](https://github.com/unjs/c12/commit/06f21a1))
- Apply automated updates ([fa0fda1](https://github.com/unjs/c12/commit/fa0fda1))
- Fix typo (overridden) ([09bb378](https://github.com/unjs/c12/commit/09bb378))
- Update snapshot ([8b64427](https://github.com/unjs/c12/commit/8b64427))
- Update test ([764f4ac](https://github.com/unjs/c12/commit/764f4ac))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.10.0

[compare changes](https://github.com/unjs/c12/compare/v1.9.0...v1.10.0)

### 🚀 Enhancements

- Support `auth` shortcut for layer config ([#142](https://github.com/unjs/c12/pull/142))

### 🏡 Chore

- Update automd ([a5834c7](https://github.com/unjs/c12/commit/a5834c7))
- Update ci ([b970591](https://github.com/unjs/c12/commit/b970591))
- Apply automated updates ([db37eaa](https://github.com/unjs/c12/commit/db37eaa))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.9.0

[compare changes](https://github.com/unjs/c12/compare/v1.8.0...v1.9.0)

### 🚀 Enhancements

- Use confbox ([#140](https://github.com/unjs/c12/pull/140))

### 🔥 Performance

- Lazy load `chokidar` ([a8b3a1d](https://github.com/unjs/c12/commit/a8b3a1d))

### 🩹 Fixes

- Deep merge rc sources with defu ([#139](https://github.com/unjs/c12/pull/139))
- **watcher:** Watch `.config` and all supported extensions ([94c8181](https://github.com/unjs/c12/commit/94c8181))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Sébastien Chopin ([@Atinux](http://github.com/Atinux))

## v1.8.0

[compare changes](https://github.com/unjs/c12/compare/v1.7.0...v1.8.0)

### 🚀 Enhancements

- Support `.config` dir ([#136](https://github.com/unjs/c12/pull/136))

### 🩹 Fixes

- Use default export of `json5` for parsing ([#135](https://github.com/unjs/c12/pull/135))

### 🏡 Chore

- Add used by section ([9e998a8](https://github.com/unjs/c12/commit/9e998a8))
- Use automd ([b114398](https://github.com/unjs/c12/commit/b114398))

### ✅ Tests

- Refactor to use named configs ([329b6f8](https://github.com/unjs/c12/commit/329b6f8))
- Update tests ([593619a](https://github.com/unjs/c12/commit/593619a))

### ❤️ Contributors

- Sadegh Barati ([@sadeghbarati](http://github.com/sadeghbarati))
- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.7.0

[compare changes](https://github.com/unjs/c12/compare/v1.6.1...v1.7.0)

### 🚀 Enhancements

- `.jsonc` config support ([#132](https://github.com/unjs/c12/pull/132))
- Json5 support ([#133](https://github.com/unjs/c12/pull/133))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.6.1

[compare changes](https://github.com/unjs/c12/compare/v1.6.0...v1.6.1)

### 🩹 Fixes

- Preserve cloned dir if `install` option provided ([81e2891](https://github.com/unjs/c12/commit/81e2891))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.6.0

[compare changes](https://github.com/unjs/c12/compare/v1.5.1...v1.6.0)

### 🚀 Enhancements

- Option to omit $ keys from resolved config ([#100](https://github.com/unjs/c12/pull/100))
- Support `install` for source options ([#126](https://github.com/unjs/c12/pull/126))

### 🩹 Fixes

- Normalize windows backslash for `configFile` and `source` ([#48](https://github.com/unjs/c12/pull/48))
- Clone sub layers into `node_modules/.c12` ([#125](https://github.com/unjs/c12/pull/125))
- Handle `http://` prefixes with giget as well ([6c09735](https://github.com/unjs/c12/commit/6c09735))

### 📖 Documentation

- Add package pronunciation ([#118](https://github.com/unjs/c12/pull/118))

### 🏡 Chore

- Update docs ([54ed82b](https://github.com/unjs/c12/commit/54ed82b))
- Update lockfile and vitest ([fecad1a](https://github.com/unjs/c12/commit/fecad1a))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Lo ([@LoTwT](http://github.com/LoTwT))
- Alex Kozack
- Nozomu Ikuta

## v1.5.1

[compare changes](https://github.com/unjs/c12/compare/v1.4.2...v1.5.1)

### 🚀 Enhancements

- Improve extending github layers ([#109](https://github.com/unjs/c12/pull/109))
- Allow setting giget clone options ([#112](https://github.com/unjs/c12/pull/112))

### 🏡 Chore

- Update dependencies ([1f2ab64](https://github.com/unjs/c12/commit/1f2ab64))
- Update release script ([6c21f09](https://github.com/unjs/c12/commit/6c21f09))

### ✅ Tests

- Update gh fixture to main ([a8b73c2](https://github.com/unjs/c12/commit/a8b73c2))

### 🎨 Styles

- Lint with prettier v3 ([7940e9b](https://github.com/unjs/c12/commit/7940e9b))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.4.2

[compare changes](https://github.com/unjs/c12/compare/v1.4.1...v1.4.2)

### 🩹 Fixes

- Allow extends dir to start with dot ([#71](https://github.com/unjs/c12/pull/71))

### 📖 Documentation

- Fix typo for `configFile` ([#83](https://github.com/unjs/c12/pull/83))

### 🏡 Chore

- **release:** V1.4.1 ([2b87193](https://github.com/unjs/c12/commit/2b87193))
- Update dependencies ([309454a](https://github.com/unjs/c12/commit/309454a))
- Lint project ([a102400](https://github.com/unjs/c12/commit/a102400))
- Lint ([e19a6ff](https://github.com/unjs/c12/commit/e19a6ff))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Rijk Van Zanten ([@rijkvanzanten](http://github.com/rijkvanzanten))

## v1.4.1

[compare changes](https://github.com/unjs/c12/compare/v1.4.0...v1.4.1)

### 🩹 Fixes

- **watchConfig:** Handle custom config names ([eedd141](https://github.com/unjs/c12/commit/eedd141))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.4.0

[compare changes](https://github.com/unjs/c12/compare/v1.3.0...v1.4.0)

### 🚀 Enhancements

- `watchConfig` utility ([#77](https://github.com/unjs/c12/pull/77))
- **watchConfig:** Support hmr ([#78](https://github.com/unjs/c12/pull/78))

### 📖 Documentation

- Fix small grammer issues ([5f2b3a1](https://github.com/unjs/c12/commit/5f2b3a1))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))

## v1.3.0

[compare changes](https://github.com/unjs/c12/compare/v1.2.0...v1.3.0)

### 🚀 Enhancements

- Generic types support ([#64](https://github.com/unjs/c12/pull/64))

### 🩹 Fixes

- Use `rm` instead of `rmdir` for recursive remove ([#69](https://github.com/unjs/c12/pull/69))

### 🏡 Chore

- **readme:** Update badges ([ff08ce2](https://github.com/unjs/c12/commit/ff08ce2))
- **readme:** Add emoji ([9df0498](https://github.com/unjs/c12/commit/9df0498))
- Update to pnpm 8 ([ecec1f2](https://github.com/unjs/c12/commit/ecec1f2))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Daniel Roe <daniel@roe.dev>
- Sébastien Chopin ([@Atinux](http://github.com/Atinux))

## v1.2.0

[compare changes](https://github.com/unjs/c12/compare/v1.1.2...v1.2.0)

### 🚀 Enhancements

- Load config from `package.json` ([#52](https://github.com/unjs/c12/pull/52))
- Environment specific configuration ([#61](https://github.com/unjs/c12/pull/61))
- Layer meta and source options ([#62](https://github.com/unjs/c12/pull/62))
- `envName` config ([4a0227d](https://github.com/unjs/c12/commit/4a0227d))

### 🩹 Fixes

- Allow extending from npm packages with subpath ([#54](https://github.com/unjs/c12/pull/54))

### 📖 Documentation

- Fix grammer and typos ([3e8436c](https://github.com/unjs/c12/commit/3e8436c))
- Don't mention unsupported usage ([ea7ac6e](https://github.com/unjs/c12/commit/ea7ac6e))

### 🏡 Chore

- Update badge ([b0c78e2](https://github.com/unjs/c12/commit/b0c78e2))
- Update readme ([8480e41](https://github.com/unjs/c12/commit/8480e41))
- Update mlly ([cf6ef84](https://github.com/unjs/c12/commit/cf6ef84))

### ✅ Tests

- Update test for env extends ([f363687](https://github.com/unjs/c12/commit/f363687))
- Update snapshot ([071180f](https://github.com/unjs/c12/commit/071180f))

### ❤️ Contributors

- Pooya Parsa ([@pi0](http://github.com/pi0))
- Christian Preston ([@cpreston321](http://github.com/cpreston321))
- Guillaume Chau ([@Akryum](http://github.com/Akryum))

## v1.1.2

[compare changes](https://github.com/unjs/c12/compare/v1.1.1...v1.1.2)

### 🏡 Chore

- Update dependencies ([efac912](https://github.com/unjs/c12/commit/efac912))

### ❤️ Contributors

- Pooya Parsa <pooya@pi0.io>

## v1.1.1

[compare changes](https://github.com/unjs/c12/compare/v1.1.0...v1.1.1)

### 🏡 Chore

- Update mlly ([b085c9b](https://github.com/unjs/c12/commit/b085c9b))

### 🎨 Styles

- Format with prettier ([f66ddd6](https://github.com/unjs/c12/commit/f66ddd6))

### ❤️ Contributors

- Pooya Parsa <pooya@pi0.io>

## [1.1.0](https://github.com/unjs/c12/compare/v1.0.1...v1.1.0) (2022-12-06)

### Features

- use giget to clone github urls ([4c7590a](https://github.com/unjs/c12/commit/4c7590ab94c667acd45fb1df05026d49b89431bc))

### Bug Fixes

- remove tmp dir to clone ([020e0b0](https://github.com/unjs/c12/commit/020e0b0ede67d02ce6953402201d3913c237dd1c))

### [1.0.1](https://github.com/unjs/c12/compare/v1.0.0...v1.0.1) (2022-11-15)

## [1.0.0](https://github.com/unjs/c12/compare/v0.2.13...v1.0.0) (2022-11-15)

### [0.2.13](https://github.com/unjs/c12/compare/v0.2.12...v0.2.13) (2022-09-19)

### [0.2.12](https://github.com/unjs/c12/compare/v0.2.11...v0.2.12) (2022-09-14)

### Features

- `defaultConfig` to be applied before extending ([1c4e898](https://github.com/unjs/c12/commit/1c4e8984e9ecacdeedfe5e2a98e5cb3991e94462))

### [0.2.11](https://github.com/unjs/c12/compare/v0.2.10...v0.2.11) (2022-09-06)

### Features

- custom `jiti` and `jitiOptions` ([bfd1be5](https://github.com/unjs/c12/commit/bfd1be5a21556eff57c75c1a9d6bece109823923))
- support loading rc from workspace dir in global mode ([7365a9c](https://github.com/unjs/c12/commit/7365a9cea52c6f9b7d266338bf8096c87c24b5ce))

### Bug Fixes

- `jitiOptions` is optional ([457a045](https://github.com/unjs/c12/commit/457a045683bb491bf9a42d035135b3dc7afce07b))
- validate sources value to be string ([#32](https://github.com/unjs/c12/issues/32)) ([f97c850](https://github.com/unjs/c12/commit/f97c850e81f2049e74194b76b82c82974a775141))

### [0.2.10](https://github.com/unjs/c12/compare/v0.2.9...v0.2.10) (2022-09-01)

### Features

- allow extending from multiple keys ([33cb210](https://github.com/unjs/c12/commit/33cb21032ec9d06baac4c69fc0dbf174b89b8944)), closes [#24](https://github.com/unjs/c12/issues/24)

### [0.2.9](https://github.com/unjs/c12/compare/v0.2.8...v0.2.9) (2022-08-04)

### Features

- use native esm resolution where possible ([#26](https://github.com/unjs/c12/issues/26)) ([9744621](https://github.com/unjs/c12/commit/97446215b1069b5f8dec68528e0cfcecdd9f5659))

### [0.2.8](https://github.com/unjs/c12/compare/v0.2.7...v0.2.8) (2022-06-29)

### Features

- try resolving paths as npm package ([7c48947](https://github.com/unjs/c12/commit/7c48947754bce2f881d153eb3c490f2940814c80))

### Bug Fixes

- warn when extend layers cannot be resolved ([f6506e8](https://github.com/unjs/c12/commit/f6506e814520716908944be0d2845b489feac353))

### [0.2.7](https://github.com/unjs/c12/compare/v0.2.6...v0.2.7) (2022-04-20)

### Bug Fixes

- check resolved config file existence before loading ([dda579d](https://github.com/unjs/c12/commit/dda579d26467bb8e3f2964de2f76057cc48edbcf))

### [0.2.6](https://github.com/unjs/c12/compare/v0.2.5...v0.2.6) (2022-04-20)

### Bug Fixes

- only ignore `MODULE_NOT_FOUND` when message contains configFile ([e067a56](https://github.com/unjs/c12/commit/e067a56e5d47bf396b6b8abd898fff249a1037fd))

### [0.2.5](https://github.com/unjs/c12/compare/v0.2.4...v0.2.5) (2022-04-07)

### [0.2.4](https://github.com/unjs/c12/compare/v0.2.3...v0.2.4) (2022-03-21)

### Bug Fixes

- avoid double merging of layers ([367cbf8](https://github.com/unjs/c12/commit/367cbf876bad7c389a462409c1cb1481c7b61804)), closes [nuxt/framework#3800](https://github.com/nuxt/framework/issues/3800)

### [0.2.3](https://github.com/unjs/c12/compare/v0.2.2...v0.2.3) (2022-03-18)

### Bug Fixes

- don't strip empty config files ([#8](https://github.com/unjs/c12/issues/8)) ([67bb1ee](https://github.com/unjs/c12/commit/67bb1ee1d36a0668ccf259a42148002b20ff0c25))

### [0.2.2](https://github.com/unjs/c12/compare/v0.2.0...v0.2.2) (2022-03-16)

## [0.2.0](https://github.com/unjs/c12/compare/v0.1.4...v0.2.0) (2022-03-16)

### ⚠ BREAKING CHANGES

- preserve all merging sources

### Features

- preserve all merging sources ([7a69480](https://github.com/unjs/c12/commit/7a694809c6b21c22fada40256373aced9d56d706))

### [0.1.4](https://github.com/unjs/c12/compare/v0.1.3...v0.1.4) (2022-03-07)

### Bug Fixes

- disable `requireCache` ([#6](https://github.com/unjs/c12/issues/6)) ([1a6f7d3](https://github.com/unjs/c12/commit/1a6f7d368b643bcebfa38d160c3c31dd7339ae65))

### [0.1.3](https://github.com/unjs/c12/compare/v0.1.2...v0.1.3) (2022-02-10)

### Bug Fixes

- apply defaults after extending ([c86024c](https://github.com/unjs/c12/commit/c86024cdc13708b837e5da717fde91ed1bbf6e9a))

### [0.1.2](https://github.com/unjs/c12/compare/v0.1.1...v0.1.2) (2022-02-10)

### Features

- extend options ([a76db4d](https://github.com/unjs/c12/commit/a76db4d6c363e0af7e7249f225f036117a750738))
- support custom resolver ([bd9997b](https://github.com/unjs/c12/commit/bd9997b3e897a9312d4c1bf0862db641d1e5f18f))

### 0.1.1 (2022-01-31)

### Features

- basic extends support ([#1](https://github.com/unjs/c12/issues/1)) ([ef199fc](https://github.com/unjs/c12/commit/ef199fcdbcfbff85f4a434ffc70aa1fb065c9a9f))
- extends support with remote repo ([17ef358](https://github.com/unjs/c12/commit/17ef3586c5b844d7a52e44508d05dbb92618f8fa))
- nested extend support ([4885487](https://github.com/unjs/c12/commit/48854874d9121724961b4275e96675706a86c465))

### Bug Fixes

- escape unsupported chars from tmpdir ([fd04922](https://github.com/unjs/c12/commit/fd04922c40a9893e7e98e06d3be650674b5c6508))
- temp directory initialization ([3aaf5db](https://github.com/unjs/c12/commit/3aaf5dbf57ceb34704de02c4756f0ac50281c6d1))
