import re

def embed(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))
