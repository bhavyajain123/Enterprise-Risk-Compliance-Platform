from functools import lru_cache
from app.core.config import settings
@lru_cache(maxsize=1)
def model():
 from sentence_transformers import SentenceTransformer
 return SentenceTransformer(settings.EMBEDDING_MODEL)
def embed_texts(texts):
 return model().encode(texts,normalize_embeddings=True,show_progress_bar=False).tolist()
def embed_query(text): return embed_texts([text])[0]
