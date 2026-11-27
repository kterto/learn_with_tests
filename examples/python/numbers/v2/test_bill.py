from bill import split_bill


def test_splits_evenly_when_it_can() -> None:
    assert split_bill(900, 3) == [300, 300, 300]


def test_gives_leftover_cents_to_the_first_people() -> None:
    assert split_bill(1000, 3) == [334, 333, 333]


def test_never_loses_a_cent() -> None:
    assert sum(split_bill(1001, 4)) == 1001
