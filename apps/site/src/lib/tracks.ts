/**
 * Everything the site knows about tracks and chapters, built from
 * content/tracks/<track>/track.yaml and the chapters that exist on disk.
 * Navigation (sidebar, curriculum, previous/next) is generated from here, so
 * it can't drift from the content.
 */
import { getCollection, type CollectionEntry } from "astro:content";

export type Track = CollectionEntry<"tracks">;
export type ChapterEntry = CollectionEntry<"chapters">;
export type RunMode = "browser" | "partial" | "local";

export interface Step {
  id: string;
  title: string;
  kind: "make-it-pass" | "refactor";
}

export interface OutlineChapter {
  slug: string;
  title: string;
  topics: string;
  runs: RunMode;
  /** Two-digit position across the whole track. */
  number: string;
  partId: string;
  partTitle: string;
  /** Set when the chapter is written and published. */
  href?: string;
  entry?: ChapterEntry;
}

export interface Outline {
  track: Track;
  parts: { id: string; title: string; blurb: string; label: string; chapters: OutlineChapter[] }[];
  chapters: OutlineChapter[];
}

/** What the browser needs to show progress for a chapter. */
export interface ProgressChapter {
  track: string;
  slug: string;
  title: string;
  href: string;
  /** Exercise ids start with this, e.g. "python/hello_world/". */
  examples: string;
  steps: Step[];
}

const showDrafts = import.meta.env.DEV;

export async function getTracks(): Promise<Track[]> {
  const tracks = await getCollection("tracks");
  return tracks.sort(
    (a, b) =>
      Number(b.data.status === "ready") - Number(a.data.status === "ready") ||
      a.data.name.localeCompare(b.data.name),
  );
}

export async function getOutline(track: Track): Promise<Outline> {
  const entries = await getCollection(
    "chapters",
    (entry) => entry.id.startsWith(`${track.id}/`) && (showDrafts || entry.data.status === "published"),
  );
  const bySlug = new Map(entries.map((entry) => [entry.id.split("/")[1], entry]));

  let position = 0;
  const parts = track.data.parts.map((part, index) => ({
    id: part.id,
    title: part.title,
    blurb: part.blurb,
    label: `Part ${index + 1}`,
    chapters: part.chapters.map((chapter): OutlineChapter => {
      position += 1;
      const entry = bySlug.get(chapter.slug);
      return {
        ...chapter,
        number: String(position).padStart(2, "0"),
        partId: part.id,
        partTitle: part.title,
        href: entry ? `/${track.id}/${chapter.slug}/` : undefined,
        entry,
      };
    }),
  }));

  for (const slug of bySlug.keys()) {
    if (!parts.some((part) => part.chapters.some((chapter) => chapter.slug === slug))) {
      throw new Error(`content/tracks/${track.id}/chapters/${slug}.mdx isn't listed in track.yaml`);
    }
  }

  return { track, parts, chapters: parts.flatMap((part) => part.chapters) };
}

/** Chapters with exercises, which is what progress is tracked for. */
export function progressData(outline: Outline): ProgressChapter[] {
  return outline.chapters.flatMap((chapter) =>
    chapter.entry && chapter.href && chapter.entry.data.steps.length > 0
      ? [
          {
            track: outline.track.id,
            slug: chapter.slug,
            title: chapter.title,
            href: chapter.href,
            examples: `${outline.track.id}/${chapter.entry.data.examples}/`,
            steps: chapter.entry.data.steps,
          },
        ]
      : [],
  );
}

export const RUN_LABELS: Record<RunMode, string> = {
  browser: "In browser",
  partial: "Partly",
  local: "Local only",
};

/** The design system's tile modifier for a track. */
export function tileClass(trackId: string): string {
  return `lwt-tile--${trackId === "typescript" ? "ts" : trackId}`;
}
