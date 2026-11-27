import type { RunReport } from "@lpwt/runner-core";
import type { PyodideAPI } from "pyodide";
import harnessSource from "./harness.py?raw";
import type { WorkerRequest, WorkerResponse } from "./protocol";
import { PYODIDE_INDEX_URL } from "./version";

declare const self: DedicatedWorkerGlobalScope;

type RunTests = ((filesJson: string) => string) & { destroy?: () => void };

let runTests: Promise<RunTests> | undefined;

function send(message: WorkerResponse): void {
  self.postMessage(message);
}

async function boot(): Promise<RunTests> {
  send({ type: "stage", stage: "downloading" });
  const { loadPyodide } = (await import(
    /* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`
  )) as { loadPyodide: (options: { indexURL: string }) => Promise<PyodideAPI> };
  const pyodide = await loadPyodide({ indexURL: PYODIDE_INDEX_URL });

  send({ type: "stage", stage: "installing" });
  const packageErrors: string[] = [];
  await pyodide.loadPackage("pytest", {
    messageCallback: () => {},
    errorCallback: (message: string) => packageErrors.push(message),
  });
  if (packageErrors.length > 0) {
    throw new Error(`pytest didn't install: ${packageErrors.join(" ")}`);
  }
  pyodide.FS.mkdirTree("/home/pyodide/lpwt");
  pyodide.FS.writeFile("/home/pyodide/lpwt/lpwt_harness.py", harnessSource);
  pyodide.runPython("import sys; sys.path.insert(0, '/home/pyodide/lpwt')");
  const harness = pyodide.pyimport("lpwt_harness");

  send({ type: "stage", stage: "ready" });
  return harness.run_tests as RunTests;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;

  let run: RunTests;
  try {
    runTests ??= boot();
    run = await runTests;
  } catch (error) {
    // Let the next request try again: the network may be back by then.
    runTests = undefined;
    const message = describe(error);
    if (request.type === "run") {
      const report: RunReport = { status: "unavailable", tests: [], errors: [], output: message };
      send({ type: "result", id: request.id, report });
    } else {
      send({ type: "prepare-failed", message });
    }
    return;
  }

  if (request.type === "prepare") {
    send({ type: "stage", stage: "ready" });
    return;
  }

  try {
    const report = JSON.parse(run(JSON.stringify(request.files))) as RunReport;
    send({ type: "result", id: request.id, report });
  } catch (error) {
    // pytest reports problems in learner code itself, so this is a harness bug.
    const report: RunReport = { status: "error", tests: [], errors: [], output: describe(error) };
    send({ type: "result", id: request.id, report });
  }
};
