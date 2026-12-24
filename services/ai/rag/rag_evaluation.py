def evaluate_grounding(answer: str, sources: list[dict[str, str]]) -> dict[str, bool]:
    return {"grounded": bool(answer and sources)}
