
from pathlib import Path

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends
)

from app.core.config import settings
from app.core.internal_auth import verify_internal_api_key
from app.schemas.requests import KnowledgeQuery
from app.services.rag.ingestion import ingest, SUPPORTED
from app.services.rag.retrieval import retrieve
from app.services.rag.prompting import build_prompt
from app.services.llm.client import generate
from app.services.llm.fallback import fallback
from app.services.rag.vector_store import (
    count,
    delete_document
)

router = APIRouter(
    dependencies=[Depends(verify_internal_api_key)]
)


@router.post("/ingest")
async def ingest_file(
    file: UploadFile = File(...),
    organization_id: str = Form(...),
    document_id: str = Form(...)
):
    name = Path(file.filename or "upload").name
    ext = Path(name).suffix.lower()

    if ext not in SUPPORTED:
        raise HTTPException(
            415,
            "Use PDF, DOCX, TXT, MD or CSV"
        )

    content = await file.read()

    if len(content) > settings.MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            413,
            "Upload exceeds configured size limit"
        )

    path = (
        Path(settings.UPLOAD_DIR)
        / organization_id
        / f"{document_id}_{name}"
    )

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)

    try:
        return ingest(path, organization_id, document_id)
    except Exception as error:
        path.unlink(missing_ok=True)
        raise HTTPException(
            500,
            f"Ingestion failed: {error}"
        ) from error


@router.post("/query")
async def query(req: KnowledgeQuery):
    try:
        passages = retrieve(
            req.question,
            req.organization_id,
            req.topK
        )
    except Exception as error:
        raise HTTPException(
            500,
            "Knowledge retrieval failed"
        ) from error

    if not passages:
        return {
            "answer": "No relevant information was found in this organization's indexed documents.",
            "sources": [],
            "mode": "no_results"
        }

    answer = await generate(
        build_prompt(req.question, passages)
    )

    sources = [
        {
            "id": passage["id"],
            "title": passage["metadata"].get(
                "filename", "Document"
            ),
            "documentId": passage["metadata"].get(
                "document_id"
            ),
            "excerpt": passage["text"][:400],
            "score": round(
                float(passage.get("score", 0)), 4
            )
        }
        for passage in passages
    ]

    return {
        "answer": answer or fallback(passages),
        "sources": sources,
        "mode": "rag"
    }


@router.delete("/documents/{document_id}")
def remove_document(
    document_id: str,
    organization_id: str
):
    delete_document(document_id, organization_id)

    return {
        "success": True,
        "document_id": document_id,
        "organization_id": organization_id
    }
