from fastapi import APIRouter
from app.api.routes import health, nlp, chat, knowledge, risk
router = APIRouter()
router.include_router(health.router, tags=["health"])
router.include_router(nlp.router, prefix="/nlp", tags=["nlp"])
router.include_router(chat.router, prefix="/ai", tags=["llm"])
router.include_router(knowledge.router, prefix="/knowledge", tags=["rag"])
router.include_router(risk.router, prefix="/risk", tags=["ml"])
