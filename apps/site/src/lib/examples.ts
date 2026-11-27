/**
 * Build-time access to the example code in /examples.
 *
 * Chapters never paste code: they point at files that CI tests, lints and
 * type-checks, so what readers see is exactly what passed.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, posix, resolve, sep } from "node:path";

/** Repo-root /examples, resolved from the site folder that Astro runs in. */
const EXAMPLES_ROOT = resolve(process.env.EXAMPLES_DIR ?? join(process.cwd(), "../../examples"));

const REGION_START = /^\s*#\s*region\s+(\S+)\s*$/;
const REGION_END = /^\s*#\s*endregion\b/;

function resolveExample(language: string, path: string): string {
  const full = resolve(EXAMPLES_ROOT, language, path);
  if (!full.startsWith(EXAMPLES_ROOT + sep) || !existsSync(full)) {
    throw new Error(`Example not found: examples/${language}/${path}`);
  }
  return full;
}

/** Strip region markers, keeping the code between them. */
function withoutMarkers(lines: string[]): string[] {
  return lines.filter((line) => !REGION_START.test(line) && !REGION_END.test(line));
}

/**
 * Read an example file, or just one `# region name` ... `# endregion` part of it.
 * Region markers never reach the reader.
 */
export function readExample(language: string, path: string, region?: string): string {
  const lines = readFileSync(resolveExample(language, path), "utf8").replace(/\n$/, "").split("\n");
  if (!region) return withoutMarkers(lines).join("\n");

  const start = lines.findIndex((line) => REGION_START.exec(line)?.[1] === region);
  if (start === -1) throw new Error(`Region "${region}" not found in examples/${language}/${path}`);
  const end = lines.findIndex((line, index) => index > start && REGION_END.test(line));
  return withoutMarkers(lines.slice(start + 1, end === -1 ? undefined : end)).join("\n");
}

/** Every source file in an example version folder, keyed by file name. */
export function readVersion(language: string, dir: string): Record<string, string> {
  const folder = resolveExample(language, dir);
  const files: Record<string, string> = {};
  for (const name of readdirSync(folder).sort()) {
    if (name.endsWith(".py")) files[name] = `${readExample(language, posix.join(dir, name))}\n`;
  }
  return files;
}

export function isTestFile(name: string): boolean {
  const file = basename(name);
  return file.startsWith("test_") || file.endsWith("_test.py");
}
