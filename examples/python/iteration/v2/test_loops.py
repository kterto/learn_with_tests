from loops import repeat


def test_repeats_a_character() -> None:
    assert repeat("a", 5) == "aaaaa"


def test_repeating_zero_times_gives_an_empty_string() -> None:
    assert repeat("a", 0) == ""
