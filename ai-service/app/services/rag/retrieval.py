from app.services.rag.embeddings import embed_query
from app.services.rag.vector_store import search


def retrieve(question, organization_id, top_k=5):
    return search(
        embed_query(question),
        organization_id,
        top_k
    )