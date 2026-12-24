from pydantic import BaseModel, Field

class SearchRequest(BaseModel):
    query: str = Field(default="", max_length=200)
    budget: int | None = Field(default=None, ge=0)

class SupportRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=600)
