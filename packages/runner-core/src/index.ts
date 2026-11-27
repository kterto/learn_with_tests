/**
 * The contract every language runner implements.
 *
 * The site only ever talks to a `Runner`, so adding a language means writing
 * one new implementation: in the browser (Pyodide for Python, a sandboxed
 * worker for JavaScript) or against a remote sandbox (Rust, later).
 */

/** Source files for one run, keyed by path relative to the project root. */
export type SourceFiles = Record<string, string>;

export type TestOutcome = "passed" | "failed" | "skipped";

export interface TestResult {
  /** Stable id from the test framework, e.g. `test_hello.py::test_hello`. */
  id: string;
  /** Short display name, e.g. `test_hello`. */
  name: string;
  outcome: TestOutcome;
  /** Seconds. */
  duration: number;
  /** Failure details as the framework reports them; empty when passing. */
  message: string;
}

/**
 * - `passed`: every test passed.
 * - `failed`: tests ran and at least one failed.
 * - `error`: the tests couldn't run at all (syntax error, bad import...).
 * - `no-tests`: nothing was collected.
 * - `timeout`: the run took too long and was stopped.
 * - `unavailable`: the runtime itself failed to load.
 */
export type RunStatus =
  | "passed"
  | "failed"
  | "error"
  | "no-tests"
  | "timeout"
  | "unavailable";

export interface RunReport {
  status: RunStatus;
  tests: TestResult[];
  /** Problems that stopped tests from being collected. */
  errors: { id: string; message: string }[];
  /** The test framework's own terminal output, exactly as a reader would see it locally. */
  output: string;
}

export type PrepareStage = "downloading" | "installing" | "ready";

export interface RunOptions {
  /** Stop the run after this many milliseconds. */
  timeoutMs?: number;
}

export interface Runner {
  /** Language id, matching the content folder name (`python`, `go`...). */
  readonly language: string;
  /** Load the runtime ahead of the first run. Safe to call repeatedly. */
  prepare(onStage?: (stage: PrepareStage) => void): Promise<void>;
  run(files: SourceFiles, options?: RunOptions): Promise<RunReport>;
}
