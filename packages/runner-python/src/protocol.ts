import type { PrepareStage, RunReport, SourceFiles } from "@lpwt/runner-core";

/** Messages the page sends to the worker. */
export type WorkerRequest =
  | { type: "prepare" }
  | { type: "run"; id: number; files: SourceFiles };

/** Messages the worker sends back. */
export type WorkerResponse =
  | { type: "stage"; stage: PrepareStage }
  | { type: "prepare-failed"; message: string }
  | { type: "result"; id: number; report: RunReport };
