from pathlib import Path
from app.services.rag.ingestion import ingest
def main():
 for p in Path("data/knowledge_seed").glob("*.txt"): print(ingest(p))
if __name__=="__main__":main()
