def sum_all(*number_lists: list[int]) -> list[int]:
    return [sum(numbers) for numbers in number_lists]
