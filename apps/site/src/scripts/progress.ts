/**
 * Reading and writing the reader's progress. Everything lives in this
 * browser's localStorage; there are no accounts.
 *
 *   lpwt:v1:passed:<exercise id>   an exercise has passed at least once
 *   lpwt:v1:code:<exercise id>     the reader's code for an exercise
 *   lpwt:v1:last:<track>           the chapter slug the reader was last on
 */
import type { ProgressChapter, Step } from "../lib/tracks";

const PREFIX = "lpwt:v1:";

function keys(): string[] {
  try {
    return Object.keys(localStorage).filter((key) => key.startsWith(PREFIX));
  } catch {
    return [];
  }
}

export function stepPassed(chapter: ProgressChapter, step: Step): boolean {
  const prefix = `${PREFIX}passed:${chapter.examples}${step.id}/`;
  return keys().some((key) => key.startsWith(prefix));
}

export interface ChapterProgress {
  passed: Set<string>;
  /** The first step not yet passed, or undefined when the chapter is done. */
  current: Step | undefined;
  currentIndex: number;
  done: boolean;
}

export function chapterProgress(chapter: ProgressChapter): ChapterProgress {
  const passed = new Set(chapter.steps.filter((step) => stepPassed(chapter, step)).map((step) => step.id));
  const currentIndex = chapter.steps.findIndex((step) => !passed.has(step.id));
  return {
    passed,
    current: chapter.steps[currentIndex],
    currentIndex,
    done: currentIndex === -1,
  };
}

export function setLastChapter(track: string, slug: string): void {
  try {
    localStorage.setItem(`${PREFIX}last:${track}`, slug);
  } catch {
    // Progress just won't be remembered.
  }
}

export function lastChapter(track: string): string | null {
  try {
    return localStorage.getItem(`${PREFIX}last:${track}`);
  } catch {
    return null;
  }
}

export function clearProgress(): void {
  for (const key of keys()) localStorage.removeItem(key);
}

/** Fired on document when an exercise passes, so progress UI can update. */
export const PROGRESS_EVENT = "lwt:progress";

export function readJson<T>(id: string): T | undefined {
  const text = document.getElementById(id)?.textContent;
  return text ? (JSON.parse(text) as T) : undefined;
}
