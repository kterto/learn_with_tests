from typing import Final

ENGLISH_HELLO_PREFIX: Final = "Hello, "


def hello(name: str) -> str:
    if not name:
        name = "World"
    return f"{ENGLISH_HELLO_PREFIX}{name}"


if __name__ == "__main__":
    print(hello("world"))
