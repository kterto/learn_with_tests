def repeat(character: str, times: int) -> str:
    repeated = ""
    for _ in range(times):
        repeated += character
    return repeated
