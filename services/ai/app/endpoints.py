from fastapi import APIRouter
from app.schemas import SearchRequest, SupportRequest
from rag.response_generation import generate_answer
from rag.semantic_retrieval import retrieve
from recommendations.inference import recommend

router = APIRouter()

@router.post("/v1/recommendations")
def recommendations(request: SearchRequest):
    return {"data": recommend(request.query, request.budget), "model": "rule-based-demo", "simulated": True}

@router.post("/v1/support")
def support(request: SupportRequest):
    sources = retrieve(request.question)
    return {"data": {"answer": generate_answer(request.question, sources), "sources": sources}, "mode": "local-demo"}
