
from pathlib import Path

from app.services.rag.parser import parse_file
from app.services.rag.chunker import chunk_text
from app.services.rag.embeddings import embed_texts
from app.services.rag.vector_store import upsert
from app.core.config import settings

SUPPORTED = {".pdf", ".docx", ".txt", ".md", ".csv"}


def ingest(path: Path, organization_id: str, document_id: str):
    if path.suffix.lower() not in SUPPORTED:
        raise ValueError(
            "Supported: PDF, DOCX, TXT, MD, CSV"
        )

    chunks = chunk_text(parse_file(path))

    if not chunks:
        raise ValueError(
            "No text extracted. Scanned PDF OCR needs optional OCR setup."
        )

    vectors = embed_texts(chunks)

    ids = [
        f"{organization_id}:{document_id}:{i}"
        for i in range(len(chunks))
    ]

    metas = [
        {
            "organization_id": organization_id,
            "document_id": document_id,
            "filename": path.name,
            "chunk_index": i,
            "source": path.name
        }
        for i in range(len(chunks))
    ]

    upsert(ids, chunks, metas, vectors)

    return {
        "document_id": document_id,
        "organization_id": organization_id,
        "filename": path.name,
        "chunks_created": len(chunks),
        "status": "indexed"
    }
