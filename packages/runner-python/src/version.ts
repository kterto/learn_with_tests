/**
 * The Pyodide release the browser runner loads.
 *
 * Keep this equal to the `pyodide` devDependency in package.json (the runner
 * tests check it) and the examples' Python version equal to the CPython this
 * release bundles, so code behaves the same in the browser and locally.
 */
export const PYODIDE_VERSION = "314.0.7";

/**
 * Where Pyodide and its packages are downloaded from. Defaults to the official
 * CDN; set PUBLIC_PYODIDE_INDEX_URL at build time to self-host (for offline
 * use, or to keep every request on your own domain). The folder must hold the
 * Pyodide distribution and the pytest wheels listed in its pyodide-lock.json.
 */
export const PYODIDE_INDEX_URL: string =
  (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env
    ?.PUBLIC_PYODIDE_INDEX_URL ?? `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
