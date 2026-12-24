def evaluate_recommender(predictions: list[dict[str, object]]) -> dict[str, float]:
    return {"coverage": float(bool(predictions)), "offline_metric": 0.0}
