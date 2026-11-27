import sys


def test_runs_on_python_3_14_or_newer() -> None:
    assert sys.version_info >= (3, 14)
