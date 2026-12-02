import importlib.util
for m in ["fastapi","sklearn","spacy","chromadb","sentence_transformers","pypdf","docx"]:
 print(m, "installed" if importlib.util.find_spec(m) else "missing")
