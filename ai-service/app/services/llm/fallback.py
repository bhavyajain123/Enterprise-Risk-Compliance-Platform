from app.services.nlp.heuristics import summarize
def fallback(passages):
 if not passages: return "No relevant indexed evidence found. Upload the applicable policy or report first."
 lines=[]
 for p in passages[:3]:
  meta=p.get("metadata",{}); lines.append(f"{summarize(p['text'],2)} [Source: {meta.get('filename','document')}, chunk {meta.get('chunk_index',0)}]")
 return "Retrieved evidence excerpts:\\n\\n"+"\\n\\n".join(lines)+"\\n\\nConfigure an LLM endpoint for synthesized answers."
