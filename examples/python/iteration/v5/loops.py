def repeat(character: str, times: int) -> str:
    return character * times


def number_lines(lines: list[str]) -> list[str]:
    numbered = []
    for number, line in enumerate(lines, start=1):
        numbered.append(f"{number}. {line}")
    return numbered


def scoreboard(names: list[str], scores: list[int]) -> list[str]:
    board = []
    for name, score in zip(names, scores, strict=True):
        board.append(f"{name}: {score}")
    return board


def collatz_steps(n: int) -> int:
    steps = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        steps += 1
    return steps
