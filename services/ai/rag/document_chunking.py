def chunk_documents(documents: list[str]) -> list[str]:
    return [document.strip() for document in documents if document.strip()]
