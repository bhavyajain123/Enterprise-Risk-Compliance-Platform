
from pathlib import Path

from app.core.config import settings


def collection():
    import chromadb

    client = chromadb.PersistentClient(
        path=str(Path(settings.VECTOR_DIR))
    )

    return client.get_or_create_collection(
        "ercip_knowledge",
        metadata={"hnsw:space": "cosine"}
    )


def upsert(ids, docs, metas, vectors):
    collection().upsert(
        ids=ids,
        documents=docs,
        metadatas=metas,
        embeddings=vectors
    )


def search(vector, organization_id, top_k=5):
    result = collection().query(
        query_embeddings=[vector],
        n_results=top_k,
        where={"organization_id": organization_id},
        include=["documents", "metadatas", "distances"]
    )

    docs = result.get("documents", [[]])[0]
    metas = result.get("metadatas", [[]])[0]
    dists = result.get("distances", [[]])[0]
    ids = result.get("ids", [[]])[0]

    return [
        {
            "id": ids[i],
            "text": docs[i],
            "metadata": metas[i] or {},
            "score": max(0, 1 - float(dists[i]))
        }
        for i in range(len(docs))
    ]


def delete_document(document_id, organization_id):
    collection().delete(
        where={
            "$and": [
                {"document_id": document_id},
                {"organization_id": organization_id}
            ]
        }
    )


def count(organization_id=None):
    if organization_id:
        return collection().get(
            where={"organization_id": organization_id},
            include=[]
        )["ids"].__len__()

    return collection().count()
