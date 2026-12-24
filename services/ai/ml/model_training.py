def train_recommender(rows: list[dict[str, object]]) -> dict[str, object]:
    return {"model": "rule-based-demo", "catalog_size": len(rows), "trained": False}
