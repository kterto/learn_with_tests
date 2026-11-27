"""Runs a learner's files through pytest inside Pyodide and reports the result.

The JavaScript worker loads this module once, then calls ``run_tests`` with a
JSON object of ``{filename: source}`` for every run. Each run gets a clean
working directory and a clean module cache, so edits always take effect.
"""

from __future__ import annotations

import importlib
import io
import json
import os
import shutil
import sys
from contextlib import redirect_stderr, redirect_stdout
from typing import Any

import pytest

WORKDIR = "/home/pyodide/exercise"


class _Collector:
    """A tiny pytest plugin that records what happened to each test."""

    def __init__(self) -> None:
        self.tests: list[dict[str, Any]] = []
        self.errors: list[dict[str, str]] = []

    def pytest_runtest_logreport(self, report: pytest.TestReport) -> None:
        # A test's real outcome lives in the "call" phase, but a failure while
        # setting up or tearing down (a broken fixture) is just as real.
        if report.when == "call" or report.outcome == "failed":
            self.tests.append(
                {
                    "id": report.nodeid,
                    "name": report.nodeid.split("::")[-1],
                    "outcome": report.outcome,
                    "duration": round(report.duration, 4),
                    "message": report.longreprtext if report.failed else "",
                }
            )

    def pytest_collectreport(self, report: pytest.CollectReport) -> None:
        if report.failed:
            self.errors.append({"id": report.nodeid, "message": report.longreprtext})


def _forget_previous_run() -> None:
    """Drop modules imported from the workdir so the next import is fresh."""
    for name, module in list(sys.modules.items()):
        location = getattr(module, "__file__", None) or ""
        if location.startswith(WORKDIR):
            del sys.modules[name]
    importlib.invalidate_caches()


def _write_files(files: dict[str, str]) -> None:
    shutil.rmtree(WORKDIR, ignore_errors=True)
    os.makedirs(WORKDIR)
    for filename, source in files.items():
        path = os.path.join(WORKDIR, filename)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(source)


def run_tests(files_json: str) -> str:
    files: dict[str, str] = json.loads(files_json)
    _forget_previous_run()
    _write_files(files)

    collector = _Collector()
    output = io.StringIO()
    previous_cwd = os.getcwd()
    os.chdir(WORKDIR)
    sys.path.insert(0, WORKDIR)
    sys.dont_write_bytecode = True
    try:
        with redirect_stdout(output), redirect_stderr(output):
            exit_code = pytest.main(
                [
                    "-p",
                    "no:cacheprovider",
                    "-p",
                    "no:faulthandler",
                    "--capture=sys",
                    "--color=no",
                    "--tb=short",
                    "--doctest-modules",
                    "-q",
                    WORKDIR,
                ],
                plugins=[collector],
            )
    finally:
        sys.path.remove(WORKDIR)
        os.chdir(previous_cwd)

    code = int(exit_code)
    if collector.errors or code in (
        pytest.ExitCode.INTERNAL_ERROR,
        pytest.ExitCode.USAGE_ERROR,
    ):
        status = "error"
    elif code == pytest.ExitCode.NO_TESTS_COLLECTED:
        status = "no-tests"
    elif code == pytest.ExitCode.OK:
        status = "passed"
    else:
        status = "failed"

    return json.dumps(
        {
            "status": status,
            "tests": collector.tests,
            "errors": collector.errors,
            "output": output.getvalue(),
        }
    )
