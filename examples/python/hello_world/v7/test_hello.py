from hello import hello


def test_says_hello_to_people() -> None:
    assert hello("Chris") == "Hello, Chris"


def test_says_hello_world_when_given_an_empty_string() -> None:
    assert hello("") == "Hello, World"


def test_says_hello_in_spanish() -> None:
    assert hello("Elodie", language="Spanish") == "Hola, Elodie"


def test_says_hello_in_french() -> None:
    assert hello("Lauren", language="French") == "Bonjour, Lauren"
