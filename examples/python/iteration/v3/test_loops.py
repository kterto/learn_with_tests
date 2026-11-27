from loops import number_lines, repeat


def test_repeats_a_character() -> None:
    assert repeat("a", 5) == "aaaaa"


def test_repeating_zero_times_gives_an_empty_string() -> None:
    assert repeat("a", 0) == ""


def test_numbers_lines_from_one() -> None:
    assert number_lines(["apples", "pears"]) == ["1. apples", "2. pears"]


def test_numbering_no_lines_gives_no_lines() -> None:
    assert number_lines([]) == []
