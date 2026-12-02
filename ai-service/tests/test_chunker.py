from app.services.rag.chunker import chunk_text
def test_chunks():
 parts=chunk_text("word "*1200,size=300,overlap=40)
 assert len(parts)>1
 assert all(len(x)<=300 for x in parts)
