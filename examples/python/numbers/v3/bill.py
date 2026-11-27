from decimal import Decimal


def to_cents(amount: str) -> int:
    """Convert an amount written as text, like "12.34", to whole cents.

    >>> to_cents("12.34")
    1234
    """
    return int(Decimal(amount) * 100)


def split_bill(total_cents: int, people: int) -> list[int]:
    """Split a bill fairly: the first few people pay any leftover cents.

    >>> split_bill(1000, 3)
    [334, 333, 333]
    """
    share, leftover = divmod(total_cents, people)
    return [share + 1] * leftover + [share] * (people - leftover)
