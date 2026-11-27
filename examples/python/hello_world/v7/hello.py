"""Greet people in the languages we know."""

from typing import Final

SPANISH: Final = "Spanish"
FRENCH: Final = "French"

_DEFAULT_PREFIX: Final = "Hello, "
_PREFIXES: Final = {
    SPANISH: "Hola, ",
    FRENCH: "Bonjour, ",
}


def hello(name: str, language: str = "English") -> str:
    """Return a greeting for ``name`` in ``language``.

    An empty name greets the whole world, and an unknown language falls
    back to English.
    """
    if not name:
        name = "World"
    return f"{_greeting_prefix(language)}{name}"


def _greeting_prefix(language: str) -> str:
    return _PREFIXES.get(language, _DEFAULT_PREFIX)


if __name__ == "__main__":
    print(hello("world"))
