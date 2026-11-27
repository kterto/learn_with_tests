def repeat(character: str, times: int) -> str:
    return character * times


def number_lines(lines: list[str]) -> list[str]:
    numbered = []
    for number, line in enumerate(lines, start=1):
        numbered.append(f"{number}. {line}")
    return numbered
