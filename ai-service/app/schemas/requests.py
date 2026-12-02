from pydantic import BaseModel, Field

class NLPRequest(BaseModel):
    text: str = Field(min_length=3, max_length=100000)
    tasks: list[str] = ["ner", "classification", "sentiment", "keywords", "summary"]

class ChatRequest(BaseModel):
    organization_id: str = Field(min_length=1, max_length=100)
    message: str = Field(min_length=1, max_length=12000)
    conversationId: str | None = None
    mode: str = "rag"
    topK: int = Field(default=5, ge=1, le=15)

class KnowledgeQuery(BaseModel):
    organization_id: str = Field(min_length=1, max_length=100)
    question: str = Field(min_length=3, max_length=10000)
    topK: int = Field(default=5, ge=1, le=15)
    includeSources: bool = True

class RiskRequest(BaseModel):
    likelihood: float = Field(ge=1, le=5)
    impact: float = Field(ge=1, le=5)
    control_effectiveness: float = Field(default=.5, ge=0, le=1)
    exposure_days: float = Field(default=0, ge=0)
    financial_exposure: float = Field(default=0, ge=0)
    incident_count: int = Field(default=0, ge=0)
    text: str = ""
