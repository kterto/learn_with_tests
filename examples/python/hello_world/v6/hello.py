from typing import Final

SPANISH: Final = "Spanish"
FRENCH: Final = "French"
ENGLISH_HELLO_PREFIX: Final = "Hello, "
SPANISH_HELLO_PREFIX: Final = "Hola, "
FRENCH_HELLO_PREFIX: Final = "Bonjour, "


def hello(name: str, language: str = "English") -> str:
    if not name:
        name = "World"

    prefix = ENGLISH_HELLO_PREFIX
    if language == SPANISH:
        prefix = SPANISH_HELLO_PREFIX
    elif language == FRENCH:
        prefix = FRENCH_HELLO_PREFIX

    return f"{prefix}{name}"


if __name__ == "__main__":
    print(hello("world"))
