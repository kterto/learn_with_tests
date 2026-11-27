import pytest

from lists import sum_all


@pytest.mark.parametrize(
    ("number_lists", "expected"),
    [
        pytest.param([[1, 2], [0, 9]], [3, 9], id="two lists"),
        pytest.param([[1, 2, 3]], [6], id="one list"),
        pytest.param([[]], [0], id="an empty list"),
        pytest.param([], [], id="no lists"),
    ],
)
def test_sums_each_list(number_lists: list[list[int]], expected: list[int]) -> None:
    assert sum_all(*number_lists) == expected
