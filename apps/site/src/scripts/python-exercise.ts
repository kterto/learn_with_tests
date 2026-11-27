import { indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec } from "@codemirror/state";
import { keymap } from "@codemirror/view";
import type { PrepareStage, RunReport } from "@lpwt/runner-core";
import { getPythonRunner } from "@lpwt/runner-python";
import { tags } from "@lezer/highlight";
import { EditorView, basicSetup } from "codemirror";

interface ExerciseData {
  id: string;
  kind: "make-it-pass" | "refactor";
  edit: string;
  starter: string;
  solution: string;
  readOnly: { name: string; content: string }[];
}

/** idle → running → red | green | blue (green while refactoring) | error */
type State = "idle" | "running" | "red" | "green" | "blue" | "error";

const STORAGE_PREFIX = "lpwt:v1:";
const PROGRESS_EVENT = "lwt:progress";

const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(STORAGE_PREFIX + key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, value);
    } catch {
      // Private mode or full storage: progress just won't be remembered.
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(STORAGE_PREFIX + key);
    } catch {
      // As above.
    }
  },
};

const editorTheme = EditorView.theme({
  "&": {
    fontSize: "0.875rem",
    backgroundColor: "var(--code-bg)",
    color: "var(--ink)",
  },
  ".cm-content": { fontFamily: "var(--font-mono)", padding: "0.75rem 0" },
  ".cm-gutters": {
    backgroundColor: "var(--code-bg)",
    color: "var(--muted)",
    border: "none",
  },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--surface-sunken)" },
  "&.cm-focused": { outline: "none" },
  ".cm-cursor": { borderLeftColor: "var(--ink)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
    backgroundColor: "var(--accent-low) !important",
  },
});

/** Syntax colours come from CSS variables, so they follow the light/dark theme. */
const highlightStyle = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword], color: "var(--syn-keyword)" },
  { tag: [tags.operatorKeyword, tags.bool, tags.null, tags.self], color: "var(--syn-keyword)" },
  { tag: [tags.string, tags.special(tags.string)], color: "var(--syn-string)" },
  { tag: [tags.number], color: "var(--syn-number)" },
  { tag: [tags.comment, tags.docString], color: "var(--syn-comment)", fontStyle: "italic" },
  { tag: [tags.function(tags.definition(tags.variableName)), tags.definition(tags.className)], color: "var(--ink)", fontWeight: "500" },
  { tag: [tags.standard(tags.variableName), tags.special(tags.variableName)], color: "var(--syn-builtin)" },
  { tag: [tags.typeName, tags.className], color: "var(--syn-builtin)" },
  { tag: [tags.meta, tags.annotation], color: "var(--syn-comment)" },
]);

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

const STAGE_MESSAGES: Record<PrepareStage, string> = {
  downloading: "Loading Python into your browser. The first run takes a few seconds; after that it's instant.",
  installing: "Installing pytest…",
  ready: "Running tests…",
};

class PythonExercise extends HTMLElement {
  #data!: ExerciseData;
  #editor!: EditorView;
  #status!: HTMLElement;
  #results!: HTMLElement;
  #runButton!: HTMLButtonElement;
  #solutionButton!: HTMLButtonElement;
  #draftBeforeSolution: string | undefined;
  #saveTimer: number | undefined;

  connectedCallback(): void {
    if (this.#editor) return;
    const json = this.querySelector("script[type='application/json']")?.textContent;
    const mount = this.querySelector<HTMLElement>("[data-mount]");
    if (!json || !mount) return;
    this.#data = JSON.parse(json) as ExerciseData;
    this.#build(mount);
  }

  #build(mount: HTMLElement): void {
    const { edit, readOnly, starter, id } = this.#data;
    const saved = storage.get(`code:${id}`);

    const tabs = element("div", { className: "lwt-exercise__tabs", role: "tablist" });
    const panes = element("div", { className: "lwt-exercise__panes" });
    const files = [{ name: edit, content: saved ?? starter, editable: true }].concat(
      readOnly.map((file) => ({ ...file, editable: false })),
    );

    const tabButtons: HTMLButtonElement[] = [];
    const paneNodes: HTMLElement[] = [];
    files.forEach((file, index) => {
      const tabId = `${id}:tab:${index}`.replace(/[^\w-]/g, "-");
      const paneId = `${tabId}-pane`;
      const tab = element("button", {
        type: "button",
        id: tabId,
        className: "lwt-exercise__tab",
        textContent: file.name,
        role: "tab",
        tabIndex: index === 0 ? 0 : -1,
      });
      tab.setAttribute("aria-selected", String(index === 0));
      tab.setAttribute("aria-controls", paneId);
      if (!file.editable) {
        tab.append(" ", element("i", { textContent: "read-only" }));
      }

      const pane = element("div", { id: paneId, className: "lwt-exercise__pane", role: "tabpanel", hidden: index !== 0 });
      pane.setAttribute("aria-labelledby", tabId);

      const view = new EditorView({
        parent: pane,
        state: EditorState.create({
          doc: file.content,
          extensions: [
            basicSetup,
            python(),
            syntaxHighlighting(highlightStyle),
            editorTheme,
            // PEP 8: four spaces per indentation level.
            indentUnit.of("    "),
            EditorState.tabSize.of(4),
            file.editable
              ? [
                  // Highest precedence: the default keymap binds Mod-Enter to "insert blank line".
                  Prec.highest(
                    keymap.of([
                      { key: "Mod-Enter", run: () => (void this.#run(), true) },
                      indentWithTab,
                    ]),
                  ),
                  EditorView.updateListener.of((update) => {
                    if (update.docChanged) this.#scheduleSave();
                  }),
                ]
              : [EditorState.readOnly.of(true), EditorView.editable.of(false)],
            EditorView.contentAttributes.of({ "aria-label": `${file.name}${file.editable ? "" : " (read-only)"}` }),
          ],
        }),
      });
      if (file.editable) this.#editor = view;

      tab.addEventListener("click", () => select(index));
      tab.addEventListener("keydown", (event) => {
        const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        const next = (index + step + files.length) % files.length;
        select(next);
        tabButtons[next].focus();
      });
      tabButtons.push(tab);
      paneNodes.push(pane);
      tabs.append(tab);
      panes.append(pane);
    });

    const select = (chosen: number): void => {
      tabButtons.forEach((tab, index) => {
        tab.setAttribute("aria-selected", String(index === chosen));
        tab.tabIndex = index === chosen ? 0 : -1;
        paneNodes[index].hidden = index !== chosen;
      });
    };

    this.#runButton = element("button", {
      type: "button",
      className: "lwt-btn lwt-btn--primary lwt-btn--sm",
      textContent: "Run tests",
    });
    this.#runButton.addEventListener("click", () => this.#run());

    const resetButton = element("button", {
      type: "button",
      className: "lwt-btn lwt-btn--secondary lwt-btn--sm",
      textContent: "Start over",
    });
    resetButton.addEventListener("click", () => this.#reset());

    this.#solutionButton = element("button", {
      type: "button",
      className: "lwt-btn lwt-btn--secondary lwt-btn--sm",
      textContent: "Show solution",
    });
    this.#solutionButton.addEventListener("click", () => this.#toggleSolution());

    const shortcut = element("span", {
      className: "lwt-exercise__hint",
      textContent: navigator.platform.includes("Mac") ? "⌘ Enter runs the tests" : "Ctrl+Enter runs the tests",
    });

    this.#status = element("p", { className: "lwt-exercise__status", textContent: this.#idleMessage() });
    this.#status.setAttribute("role", "status");
    this.#results = element("div");

    const toolbar = element("div", { className: "lwt-exercise__toolbar" }, [
      this.#runButton,
      resetButton,
      this.#solutionButton,
      shortcut,
    ]);

    mount.replaceChildren(tabs, panes, toolbar, this.#status, this.#results);
    this.#editor.dom.setAttribute("title", "Press Esc then Tab to move focus out of the editor");
  }

  #idleMessage(): string {
    if (storage.get(`passed:${this.#data.id}`)) return "You've passed this one before. Run the tests again any time.";
    return this.#data.kind === "refactor"
      ? "These tests already pass. Change the code, then run them to check they still do."
      : "Run the tests to see them fail, then change the code until they pass.";
  }

  #setState(state: State, message: string): void {
    this.dataset.state = state;
    this.#status.textContent = message;
  }

  async #run(): Promise<void> {
    if (this.dataset.state === "running") return;
    const { edit, readOnly, id } = this.#data;
    const files: Record<string, string> = { [edit]: this.#editor.state.doc.toString() };
    for (const file of readOnly) files[file.name] = file.content;

    this.#runButton.disabled = true;
    this.#results.replaceChildren();
    this.#setState("running", "Running tests…");

    const runner = getPythonRunner();
    await runner
      .prepare((stage) => {
        if (this.dataset.state === "running") this.#status.textContent = STAGE_MESSAGES[stage];
      })
      .catch(() => {
        // The run below reports the failure in context.
      });
    const report = await runner.run(files);

    this.#runButton.disabled = false;
    this.#show(report);
    if (report.status === "passed") {
      storage.set(`passed:${id}`, "1");
      document.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { id } }));
    }
  }

  #show(report: RunReport): void {
    const failed = report.tests.filter((test) => test.outcome === "failed").length;
    const total = report.tests.length;

    switch (report.status) {
      case "passed":
        this.#setState(
          this.#data.kind === "refactor" ? "blue" : "green",
          this.#data.kind === "refactor"
            ? `Still green: ${plural(total, "test")} passed. Keep refactoring, or move on.`
            : total === 1
              ? "The test passed."
              : `All ${total} tests passed.`,
        );
        break;
      case "failed":
        this.#setState(
          "red",
          `${total === 1 ? "The test" : `${failed} of ${total} tests`} failed. Read the failure below, then change the code.`,
        );
        break;
      case "error":
        this.#setState("red", "The tests couldn't run. Python stopped before any test started; the reason is below.");
        break;
      case "no-tests":
        this.#setState("error", "pytest found no tests to run.");
        break;
      case "timeout":
        this.#setState("error", report.output);
        return;
      case "unavailable":
        this.#setState("error", `Python didn't load, so the tests didn't run. Check your connection and try again. (${report.output})`);
        return;
    }

    const list = element("ul", { className: "lwt-exercise__tests" });
    for (const test of report.tests) {
      const item = element("li", { className: `is-${test.outcome}` }, [
        element("span", { className: "mark", ariaHidden: "true", textContent: test.outcome === "passed" ? "✓" : "✗" }),
        element("code", { textContent: test.name }),
        element("span", { className: "sr-only", textContent: ` ${test.outcome}` }),
      ]);
      if (test.message) item.append(element("pre", { textContent: test.message }));
      list.append(item);
    }
    for (const error of report.errors) {
      list.append(
        element("li", { className: "is-failed" }, [
          element("span", { className: "mark", ariaHidden: "true", textContent: "!" }),
          element("code", { textContent: error.id || "collection" }),
          element("pre", { textContent: error.message }),
        ]),
      );
    }

    const output = element("details", { className: "lwt-exercise__output" }, [
      element("summary", { textContent: "Full pytest output" }),
      element("pre", { textContent: report.output.trim() }),
    ]);
    this.#results.replaceChildren(list, output);
  }

  #replaceCode(code: string): void {
    this.#editor.dispatch({ changes: { from: 0, to: this.#editor.state.doc.length, insert: code } });
  }

  #toggleSolution(): void {
    if (this.#draftBeforeSolution === undefined) {
      this.#draftBeforeSolution = this.#editor.state.doc.toString();
      this.#replaceCode(this.#data.solution);
      this.#solutionButton.textContent = "Back to my code";
    } else {
      this.#replaceCode(this.#draftBeforeSolution);
      this.#draftBeforeSolution = undefined;
      this.#solutionButton.textContent = "Show solution";
    }
  }

  #reset(): void {
    this.#draftBeforeSolution = undefined;
    this.#solutionButton.textContent = "Show solution";
    this.#replaceCode(this.#data.starter);
    storage.remove(`code:${this.#data.id}`);
    this.#results.replaceChildren();
    this.#setState("idle", this.#idleMessage());
  }

  #scheduleSave(): void {
    window.clearTimeout(this.#saveTimer);
    this.#saveTimer = window.setTimeout(() => {
      // Don't save the solution as the reader's own work.
      if (this.#draftBeforeSolution !== undefined) return;
      storage.set(`code:${this.#data.id}`, this.#editor.state.doc.toString());
    }, 400);
  }
}

if (!customElements.get("python-exercise")) {
  customElements.define("python-exercise", PythonExercise);
}
