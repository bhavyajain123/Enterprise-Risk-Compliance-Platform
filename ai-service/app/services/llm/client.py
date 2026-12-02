import httpx
from app.core.config import settings
from app.services.rag.prompting import SYSTEM_PROMPT
async def generate(prompt):
 if not (settings.LLM_BASE_URL and settings.LLM_MODEL): return ""
 url=settings.LLM_BASE_URL.rstrip("/")
 if not url.endswith("/chat/completions"): url+="/chat/completions"
 headers={"Content-Type":"application/json"}
 if settings.LLM_API_KEY: headers["Authorization"]=f"Bearer {settings.LLM_API_KEY}"
 body={"model":settings.LLM_MODEL,"messages":[{"role":"system","content":SYSTEM_PROMPT},{"role":"user","content":prompt}],"temperature":.15}
 async with httpx.AsyncClient(timeout=settings.LLM_TIMEOUT_SECONDS) as client:
  r=await client.post(url,headers=headers,json=body);r.raise_for_status()
 return r.json()["choices"][0]["message"]["content"].strip()
