/**
 * Content lives at the repo root, outside the site:
 *   content/tracks/<track>/track.yaml        the track and its curriculum
 *   content/tracks/<track>/chapters/*.mdx    written chapters
 */
import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const CONTENT = "../../content/tracks";
const runs = z.enum(["browser", "partial", "local"]);

const tracks = defineCollection({
  loader: glob({ pattern: "*/track.yaml", base: CONTENT, generateId: ({ entry }) => entry.split("/")[0] }),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    title: z.string(),
    mark: z.string().length(2),
    kind: z.enum(["language", "framework"]),
    status: z.enum(["ready", "planned"]),
    blurb: z.string(),
    description: z.string().optional(),
    prerequisites: z.array(z.string()).default([]),
    tools: z.array(z.string()).default([]),
    setup: z.string().optional(),
    parts: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          blurb: z.string(),
          chapters: z.array(
            z.object({ slug: z.string(), title: z.string(), topics: z.string(), runs }),
          ),
        }),
      )
      .default([]),
  }),
});

const chapters = defineCollection({
  loader: glob({
    pattern: "*/chapters/*.mdx",
    base: CONTENT,
    generateId: ({ entry }) => entry.replace("/chapters/", "/").replace(/\.mdx$/, ""),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    runs,
    /** The chapter's folder under examples/<language>/. */
    examples: z.string(),
    /** One entry per version folder with an exercise, in order: the step strip and progress. None for a reading-only chapter. */
    steps: z
      .array(z.object({ id: z.string(), title: z.string(), kind: z.enum(["make-it-pass", "refactor"]) }))
      .default([]),
    status: z.enum(["draft", "published"]).default("published"),
  }),
});

export const collections = { tracks, chapters };
