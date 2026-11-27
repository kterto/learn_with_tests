def sum_all(*number_lists: list[int]) -> list[int]:
    return [sum(numbers) for numbers in number_lists]


def sum_all_tails(*number_lists: list[int]) -> list[int]:
    return [sum(numbers[1:]) for numbers in number_lists]


def split_first(numbers: list[int]) -> tuple[int, list[int]]:
    first, *rest = numbers
    return first, rest


def squares_of_evens(numbers: list[int]) -> list[int]:
    return [n * n for n in numbers if n % 2 == 0]
