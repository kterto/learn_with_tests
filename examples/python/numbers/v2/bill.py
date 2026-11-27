def split_bill(total_cents: int, people: int) -> list[int]:
    """Split a bill fairly: the first few people pay any leftover cents.

    >>> split_bill(1000, 3)
    [334, 333, 333]
    """
    share, leftover = divmod(total_cents, people)
    return [share + 1] * leftover + [share] * (people - leftover)
