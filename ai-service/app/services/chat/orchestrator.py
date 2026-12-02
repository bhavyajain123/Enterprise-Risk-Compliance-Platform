from app.services.rag.retrieval import retrieve
from app.services.rag.prompting import build_prompt
from app.services.llm.client import generate
from app.services.llm.fallback import fallback


async def answer(message, organization_id, top_k=5):
    passages = retrieve(
        message,
        organization_id,
        top_k
    )

    text = (
        await generate(build_prompt(message, passages))
        if passages else ""
    )

    return {
        "answer": text or fallback(passages),
        "sources": [
            {
                "id": p["id"],
                "title": p["metadata"].get("filename", "Document"),
                "documentId": p["metadata"].get("document_id"),
                "excerpt": p["text"][:300],
                "score": round(float(p.get("score", 0)), 4)
            }
            for p in passages
        ],
        "mode": "rag" if passages else "no_results"
    }