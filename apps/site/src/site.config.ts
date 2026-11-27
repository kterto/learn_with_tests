/** Where the book's source lives. Used for "see the full code" links. */
export const REPOSITORY_URL = "https://github.com/your-org/learn-with-tests";
export const DEFAULT_BRANCH = "main";

export function exampleUrl(language: string, dir: string): string {
  return `${REPOSITORY_URL}/tree/${DEFAULT_BRANCH}/examples/${language}/${dir}`;
}
