import re
from app.core.config import settings
def clean(text):
 text=text.replace("\\x00"," "); text=re.sub(r"[ \\t]+"," ",text); text=re.sub(r"\\n{3,}","\\n\\n",text)
 return text.strip()
def chunk_text(text,size=None,overlap=None):
 text=clean(text); size=size or settings.CHUNK_SIZE; overlap=settings.CHUNK_OVERLAP if overlap is None else overlap
 if overlap>=size: raise ValueError("overlap must be smaller than size")
 chunks=[]; start=0
 while start<len(text):
  end=min(start+size,len(text))
  if end<len(text):
   boundary=text.rfind(" ",start+size//2,end)
   if boundary>start: end=boundary
  part=text[start:end].strip()
  if part: chunks.append(part)
  if end>=len(text): break
  start=max(end-overlap,start+1)
 return chunks
