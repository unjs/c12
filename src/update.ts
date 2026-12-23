import { resolveModulePath } from "exsolve";
import { SUPPORTED_EXTENSIONS } from "./loader.ts";
import { ConfigEditor, type ParsedModule } from "./edit.ts";
import { join, normalize } from "pathe";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname } from "node:path";

const UPDATABLE_EXTS = [".js", ".ts", ".mjs", ".cjs", ".mts", ".cts"] as const;

/**
 * @experimental Update a config file or create a new one.
 */
export async function updateConfig(opts: UpdateConfigOptions): Promise<UpdateConfigResult> {
  const { parseSync } = await import("oxbox");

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
  const parse = (code: string): ParsedModule => {
    const result = parseSync(configFile, code, { sourceType: "module" });
    const error = result.errors.find((e) => e.severity === "Error");
    if (error) {
      throw new SyntaxError(
        `Cannot parse ${configFile}: ${error.message}${error.codeframe ? `\n${error.codeframe}` : ""}`,
      );
    }
    return result;
  };

  const editor = new ConfigEditor(contents, parse(contents));
  if (!editor.hasDefaultExport) {
    throw new Error("Default export is missing in the config file!");
  }

  if (opts.onUpdate) {
    if (!editor.config) {
      throw new Error(
        `Unsupported default export in ${configFile}: expected an object or array literal, or an arrow function directly returning one, optionally wrapped in \`defineConfig()\`.`,
      );
    }
    await opts.onUpdate(editor.config);
    const code = editor.generate();
    if (code !== contents) {
      parse(code); // Never write a broken config
      await writeFile(configFile, code, "utf8");
    }
  }

  return {
    configFile,
    created,
  };
}

// --- Internal ---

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
   * Update function.
   *
   * Receives the config as plain objects and arrays which can be mutated. Expressions without a static
   * value (functions, variables, ...) are read-only placeholders with their source as `code`. For
   * function calls, arguments can be edited with `$args`.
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
