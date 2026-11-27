from typing import Final

SPANISH: Final = "Spanish"
ENGLISH_HELLO_PREFIX: Final = "Hello, "
SPANISH_HELLO_PREFIX: Final = "Hola, "


def hello(name: str, language: str = "English") -> str:
    if not name:
        name = "World"
    if language == SPANISH:
        return f"{SPANISH_HELLO_PREFIX}{name}"
    return f"{ENGLISH_HELLO_PREFIX}{name}"


if __name__ == "__main__":
    print(hello("world"))
