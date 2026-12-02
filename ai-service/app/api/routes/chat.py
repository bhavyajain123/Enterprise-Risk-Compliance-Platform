from fastapi import APIRouter, Depends

from app.core.internal_auth import verify_internal_api_key
from app.schemas.requests import ChatRequest
from app.services.chat.orchestrator import answer

router = APIRouter(
    dependencies=[Depends(verify_internal_api_key)]
)


@router.post("/chat")
async def chat(req: ChatRequest):
    return await answer(
        req.message,
        req.organization_id,
        req.topK
    )