// Runs the same harness the browser uses, in Pyodide under Node, so the
// browser runner is tested in CI without a browser.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, describe, it } from "node:test";
import { loadPyodide, version } from "pyodide";

const harnessSource = readFileSync(new URL("../src/harness.py", import.meta.url), "utf8");
const versionSource = readFileSync(new URL("../src/version.ts", import.meta.url), "utf8");

const TEST_FILE = `from hello import hello


def test_hello() -> None:
    assert hello() == "Hello, world"
`;
const PASSING = `def hello() -> str:\n    return "Hello, world"\n`;
const FAILING = `def hello() -> str:\n    return "Hello"\n`;

let runTests;
function run(files) {
  return JSON.parse(runTests(JSON.stringify(files)));
}

before(async () => {
  const pyodide = await loadPyodide();
  await pyodide.loadPackage("pytest", { messageCallback: () => {} });
  pyodide.FS.mkdirTree("/home/pyodide/lpwt");
  pyodide.FS.writeFile("/home/pyodide/lpwt/lpwt_harness.py", harnessSource);
  pyodide.runPython("import sys; sys.path.insert(0, '/home/pyodide/lpwt')");
  runTests = pyodide.pyimport("lpwt_harness").run_tests;
});

describe("python harness", () => {
  it("pins the browser runner to the tested Pyodide version", () => {
    assert.match(versionSource, new RegExp(`PYODIDE_VERSION = "${version}"`));
  });

  it("reports a passing test", () => {
    const report = run({ "hello.py": PASSING, "test_hello.py": TEST_FILE });
    assert.equal(report.status, "passed");
    assert.deepEqual(
      report.tests.map((test) => [test.name, test.outcome]),
      [["test_hello", "passed"]],
    );
  });

  it("reports a failing test with pytest's assertion details", () => {
    const report = run({ "hello.py": FAILING, "test_hello.py": TEST_FILE });
    assert.equal(report.status, "failed");
    assert.equal(report.tests[0].outcome, "failed");
    assert.match(report.tests[0].message, /assert 'Hello' == 'Hello, world'/);
  });

  it("reports an import error as a collection error", () => {
    const report = run({ "hello.py": "", "test_hello.py": TEST_FILE });
    assert.equal(report.status, "error");
    assert.equal(report.tests.length, 0);
    assert.match(report.errors[0].message, /cannot import name 'hello'/);
  });

  it("picks up edits between runs", () => {
    assert.equal(run({ "hello.py": FAILING, "test_hello.py": TEST_FILE }).status, "failed");
    assert.equal(run({ "hello.py": PASSING, "test_hello.py": TEST_FILE }).status, "passed");
    assert.equal(run({ "hello.py": FAILING, "test_hello.py": TEST_FILE }).status, "failed");
  });

  it("forgets files from the previous run", () => {
    run({ "hello.py": PASSING, "test_hello.py": TEST_FILE, "test_extra.py": "def test_x() -> None:\n    pass\n" });
    const report = run({ "hello.py": PASSING, "test_hello.py": TEST_FILE });
    assert.deepEqual(report.tests.map((test) => test.name), ["test_hello"]);
  });

  it("runs doctests in the learner's code", () => {
    const withDoctest = (result) => `def hello() -> str:\n    """Greet.\n\n    >>> hello()\n    '${result}'\n    """\n    return "Hello, world"\n`;
    const passing = run({ "hello.py": withDoctest("Hello, world"), "test_hello.py": TEST_FILE });
    assert.equal(passing.status, "passed");
    assert.deepEqual(passing.tests.map((test) => test.name).sort(), ["hello.hello", "test_hello"]);

    const failing = run({ "hello.py": withDoctest("Hi"), "test_hello.py": TEST_FILE });
    assert.equal(failing.status, "failed");
    assert.match(failing.tests.find((test) => test.name === "hello.hello").message, /Expected:\s+'Hi'\s+Got:\s+'Hello, world'/);
  });

  it("reports a syntax error in the learner's code", () => {
    const report = run({ "hello.py": "def hello(:\n", "test_hello.py": TEST_FILE });
    assert.equal(report.status, "error");
    assert.match(report.errors[0].message, /SyntaxError/);
  });
});
