from ml.data.dataset_loader import load_catalog
from ml.data.preprocessing import normalize_query

def recommend(query: str, budget: int | None = None) -> list[dict[str, object]]:
    normalized = normalize_query(query)
    items = load_catalog()
    scored: list[tuple[int, dict[str, object]]] = []
    for item in items:
        price = int(item["price"])
        if budget is not None and price > budget:
            continue
        tags = [str(tag).lower() for tag in item["tags"]]
        score = sum(1 for tag in tags if tag in normalized)
        scored.append((
            score,
            {
                "name": item["name"],
                "price": price,
                "reason": "Matches your stated preference" if score > 0 else "Popular local-demo recommendation",
            },
        ))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [entry for _, entry in scored]
