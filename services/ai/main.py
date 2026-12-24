"""FastAPI entry point for the modular Foodie AI service."""
from fastapi import FastAPI
from app.endpoints import router

app = FastAPI(title="Foodie AI", version="0.2.0")
app.include_router(router)

@app.get("/health")
def health():
    return {"status": "ok", "mode": "local-demo"}
