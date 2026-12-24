def generate_answer(question: str, sources: list[dict[str, str]]) -> str:
    if not sources: return "I could not find an approved policy for that question."
    return sources[0]["content"]
