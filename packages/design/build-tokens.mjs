// Compiles tokens.json (the design system's single source) into CSS custom
// properties. Light is the default; dark applies when the reader's system
// asks for it, or when <html data-theme="dark"> forces it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const tokens = JSON.parse(readFileSync(new URL("./tokens.json", import.meta.url), "utf8"));
const [first, ...others] = tokens.color.themes.map((theme) => theme.id);

const colorValue = (raw) =>
  typeof raw === "string" && raw.startsWith("{") ? `var(--${raw.slice(1, -1)})` : raw;

function colors(theme) {
  return tokens.color.tokens
    .map((token) => {
      const raw = typeof token.value === "string" ? token.value : (token.value[theme] ?? token.value[first]);
      return `  --${token.name}: ${colorValue(raw)};`;
    })
    .join("\n");
}

const scales = ["spacing", "radius", "size"]
  .flatMap((family) => tokens[family]?.tokens ?? [])
  .map((token) => `  --${token.name}: ${token.value};`);
const families = Object.entries(tokens.type.families).map(([key, stack]) => `  --font-${key}: ${stack};`);

const css = [
  `/* ${tokens.name}: generated from tokens.json by build-tokens.mjs. Don't edit by hand. */`,
  `:root {\n${[...scales, ...families].join("\n")}\n}`,
  `:root, [data-theme="${first}"] {\n  color-scheme: light;\n${colors(first)}\n}`,
  ...others.flatMap((theme) => [
    `@media (prefers-color-scheme: ${theme}) {\n  :root:not([data-theme="${first}"]) {\n    color-scheme: ${theme};\n${colors(theme).replaceAll("\n", "\n  ").replace(/^/, "  ")}\n  }\n}`,
    `[data-theme="${theme}"] {\n  color-scheme: ${theme};\n${colors(theme)}\n}`,
  ]),
].join("\n\n");

mkdirSync(new URL("./dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("./dist/tokens.css", import.meta.url), `${css}\n`);
console.log(`tokens.css: ${tokens.color.tokens.length} colours, ${scales.length} scale values`);
