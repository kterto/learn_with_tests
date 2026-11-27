import type {
  PrepareStage,
  RunOptions,
  RunReport,
  Runner,
  SourceFiles,
} from "@lpwt/runner-core";
import type { WorkerRequest, WorkerResponse } from "./protocol";

export { PYODIDE_VERSION } from "./version";

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Runs Python tests with pytest inside Pyodide, in a Web Worker.
 *
 * One worker serves every exercise on the page, and runs are queued so they
 * never overlap. A run that exceeds its timeout (an infinite loop, say) gets
 * the worker terminated; the next run starts a fresh one.
 */
export class PythonRunner implements Runner {
  readonly language = "python";

  #worker: Worker | undefined;
  #ready: Promise<void> | undefined;
  #stageListeners = new Set<(stage: PrepareStage) => void>();
  #pending = new Map<number, (report: RunReport) => void>();
  #nextId = 1;
  #queue: Promise<unknown> = Promise.resolve();

  prepare(onStage?: (stage: PrepareStage) => void): Promise<void> {
    if (onStage) this.#stageListeners.add(onStage);
    this.#ready ??= this.#start();
    return this.#ready;
  }

  run(files: SourceFiles, options: RunOptions = {}): Promise<RunReport> {
    const next = this.#queue.then(() => this.#runNow(files, options));
    this.#queue = next.catch(() => undefined);
    return next;
  }

  async #runNow(files: SourceFiles, options: RunOptions): Promise<RunReport> {
    try {
      await this.prepare();
    } catch (error) {
      return unavailable(error);
    }
    const worker = this.#worker;
    if (!worker) return unavailable("The Python worker stopped unexpectedly.");

    const id = this.#nextId++;
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    return new Promise<RunReport>((resolve) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        this.#reset();
        resolve({
          status: "timeout",
          tests: [],
          errors: [],
          output: `Stopped after ${timeoutMs / 1000} seconds. Look for a loop that never ends.`,
        });
      }, timeoutMs);

      this.#pending.set(id, (report) => {
        clearTimeout(timer);
        resolve(report);
      });
      this.#post({ type: "run", id, files });
    });
  }

  #start(): Promise<void> {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    this.#worker = worker;

    return new Promise<void>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const message = event.data;
        switch (message.type) {
          case "stage":
            for (const listener of this.#stageListeners) listener(message.stage);
            if (message.stage === "ready") resolve();
            break;
          case "prepare-failed":
            this.#reset();
            reject(new Error(message.message));
            break;
          case "result":
            this.#pending.get(message.id)?.(message.report);
            this.#pending.delete(message.id);
            break;
        }
      };
      worker.onerror = (event) => {
        this.#reset();
        reject(new Error(event.message || "The Python worker failed to start."));
      };
      this.#post({ type: "prepare" });
    });
  }

  #post(request: WorkerRequest): void {
    this.#worker?.postMessage(request);
  }

  #reset(): void {
    this.#worker?.terminate();
    this.#worker = undefined;
    this.#ready = undefined;
  }
}

function unavailable(error: unknown): RunReport {
  const reason = error instanceof Error ? error.message : String(error);
  return {
    status: "unavailable",
    tests: [],
    errors: [],
    output: `Python couldn't load in this browser: ${reason}`,
  };
}

let shared: PythonRunner | undefined;

/** The page-wide runner, created on first use. */
export function getPythonRunner(): PythonRunner {
  shared ??= new PythonRunner();
  return shared;
}
