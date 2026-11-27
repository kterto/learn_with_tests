"""Check that every code example in the book is correct and idiomatic.

Each chapter keeps its code in numbered version folders (``v1``, ``v2``...).
Every version is a small, self-contained project, so we test and type-check
each one on its own: that's exactly how a reader runs it after ``cd``-ing in.

Usage:
    uv run python tooling/validate_examples.py [path ...]
"""

from __future__ import annotations

import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXAMPLES = ROOT / "examples" / "python"


@dataclass(frozen=True)
class Check:
    name: str
    command: list[str]
    cwd: Path


@dataclass(frozen=True)
class Failure:
    check: Check
    output: str


def find_versions(paths: list[Path]) -> list[Path]:
    """Return every version folder (``vN``) under ``paths`` that has tests."""
    versions = {
        test_file.parent
        for path in paths
        for test_file in path.rglob("test_*.py")
        if test_file.parent.name.startswith("v")
    }
    return sorted(versions)


def checks_for(version: Path) -> list[Check]:
    label = f"{version.parent.name}/{version.name}"
    python = sys.executable
    return [
        Check(f"pytest {label}", [python, "-m", "pytest", "-q"], version),
        Check(f"mypy {label}", [python, "-m", "mypy", "--strict", "."], version),
    ]


def project_wide_checks(paths: list[Path]) -> list[Check]:
    targets = [str(path) for path in paths]
    python = sys.executable
    return [
        Check("ruff check", [python, "-m", "ruff", "check", *targets], ROOT),
        Check(
            "ruff format",
            [python, "-m", "ruff", "format", "--check", *targets],
            ROOT,
        ),
    ]


def run(check: Check) -> Failure | None:
    result = subprocess.run(
        check.command,
        cwd=check.cwd,
        capture_output=True,
        text=True,
        check=False,
    )
    if result.returncode == 0:
        return None
    return Failure(check, result.stdout + result.stderr)


def main(argv: list[str]) -> int:
    paths = [Path(arg).resolve() for arg in argv] or [EXAMPLES]
    versions = find_versions(paths)
    if not versions:
        print("No example versions found.", file=sys.stderr)
        return 1

    checks = project_wide_checks(paths)
    for version in versions:
        checks.extend(checks_for(version))

    failures: list[Failure] = []
    for check in checks:
        failure = run(check)
        print(f"{'FAIL' if failure else 'ok  '}  {check.name}")
        if failure:
            failures.append(failure)

    for failure in failures:
        print(f"\n--- {failure.check.name} ---\n{failure.output}", file=sys.stderr)

    print(f"\n{len(checks) - len(failures)}/{len(checks)} checks passed.")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
