import pytest

from lists import sum_all, sum_all_tails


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


@pytest.mark.parametrize(
    ("number_lists", "expected"),
    [
        pytest.param([[1, 2], [0, 9]], [2, 9], id="two lists"),
        pytest.param([[5]], [0], id="a list of one"),
        pytest.param([[]], [0], id="an empty list"),
    ],
)
def test_sums_all_but_the_first_number(
    number_lists: list[list[int]], expected: list[int]
) -> None:
    assert sum_all_tails(*number_lists) == expected
