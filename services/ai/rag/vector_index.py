from .embedding_generation import embed

class VectorIndex:
    def __init__(self, documents: list[str]):
        self.documents = documents

    def search(self, query: str) -> list[str]:
        query_terms = embed(query)
        if not query_terms:
            return []
        ranked = [
            (len(query_terms & embed(document)), document)
            for document in self.documents
        ]
        matches = [(score, document) for score, document in ranked if score > 0]
        matches.sort(key=lambda pair: pair[0], reverse=True)
        return [document for _, document in matches]
