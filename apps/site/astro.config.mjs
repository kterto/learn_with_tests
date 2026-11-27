// @ts-check
import mdx from "@astrojs/mdx";
import expressiveCode from "astro-expressive-code";
import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  integrations: [
    expressiveCode(),
    mdx(),
  ],
  vite: {
    resolve: {
      alias: { "@site": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    // Chapters and examples live at the repo root, outside the site folder.
    server: { fs: { allow: ["../.."] } },
  },
});
