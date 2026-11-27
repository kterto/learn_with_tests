"""Money arithmetic for splitting a bill, in whole cents."""

from decimal import ROUND_HALF_UP, Decimal
from typing import Final

CENTS_PER_UNIT: Final = 100


def to_cents(amount: str) -> int:
    """Convert an amount written as text, like "12.34", to whole cents.

    >>> to_cents("12.34")
    1234
    """
    return int(Decimal(amount) * CENTS_PER_UNIT)


def add_tip(total_cents: int, percent: int) -> int:
    """Add a tip, rounding half a cent up, as people expect.

    >>> add_tip(1000, 15)
    1150
    """
    return total_cents + _round_half_up(Decimal(total_cents) * percent / 100)


def split_bill(total_cents: int, people: int) -> list[int]:
    """Split a bill fairly: the first few people pay any leftover cents.

    >>> split_bill(1000, 3)
    [334, 333, 333]
    """
    share, leftover = divmod(total_cents, people)
    return [share + 1] * leftover + [share] * (people - leftover)


def _round_half_up(value: Decimal) -> int:
    return int(value.quantize(Decimal(1), rounding=ROUND_HALF_UP))
