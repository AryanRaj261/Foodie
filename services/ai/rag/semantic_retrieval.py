from .vector_index import VectorIndex

POLICIES = ["Orders can be cancelled before restaurant acceptance.", "Refund eligibility depends on the final order state and verified payment.", "Delivery partners cannot view payment credentials."]
def retrieve(question: str) -> list[dict[str, str]]:
    matches = VectorIndex(POLICIES).search(question)[:2]
    return [{"source": f"policy-{index + 1}", "content": text} for index, text in enumerate(matches)]
