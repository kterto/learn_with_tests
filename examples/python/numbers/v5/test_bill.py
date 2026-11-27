from bill import add_tip, split_bill, to_cents


def test_splits_evenly_when_it_can() -> None:
    assert split_bill(900, 3) == [300, 300, 300]


def test_gives_leftover_cents_to_the_first_people() -> None:
    assert split_bill(1000, 3) == [334, 333, 333]


def test_never_loses_a_cent() -> None:
    assert sum(split_bill(1001, 4)) == 1001


def test_converts_an_amount_to_cents() -> None:
    assert to_cents("12.34") == 1234


def test_converts_amounts_that_floats_get_wrong() -> None:
    assert to_cents("0.29") == 29


def test_adds_a_tip() -> None:
    assert add_tip(1000, 15) == 1150


def test_rounds_half_a_cent_up() -> None:
    assert add_tip(1030, 15) == 1185
