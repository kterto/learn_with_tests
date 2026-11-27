from hello import hello


def test_hello() -> None:
    assert hello("Chris") == "Hello, Chris"
