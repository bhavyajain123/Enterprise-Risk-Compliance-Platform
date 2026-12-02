from fastapi import APIRouter
from app.schemas.requests import NLPRequest
from app.services.nlp.pipeline import analyze
router=APIRouter()
@router.post("/analyze")
def analyze_text(req:NLPRequest): return analyze(req.text)
