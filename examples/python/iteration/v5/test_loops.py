import pytest

from loops import collatz_steps, number_lines, repeat, scoreboard


def test_repeats_a_character() -> None:
    assert repeat("a", 5) == "aaaaa"


def test_repeating_zero_times_gives_an_empty_string() -> None:
    assert repeat("a", 0) == ""


def test_numbers_lines_from_one() -> None:
    assert number_lines(["apples", "pears"]) == ["1. apples", "2. pears"]


def test_numbering_no_lines_gives_no_lines() -> None:
    assert number_lines([]) == []


def test_pairs_names_with_scores() -> None:
    assert scoreboard(["Ana", "Bo"], [3, 5]) == ["Ana: 3", "Bo: 5"]


def test_refuses_lists_of_different_lengths() -> None:
    with pytest.raises(ValueError, match="shorter"):
        scoreboard(["Ana", "Bo"], [3])


def test_one_takes_no_steps() -> None:
    assert collatz_steps(1) == 0


def test_counts_steps_to_reach_one() -> None:
    assert collatz_steps(6) == 8


def test_twenty_seven_takes_the_long_way() -> None:
    assert collatz_steps(27) == 111
