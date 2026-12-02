# ERCIP AI Intelligence Service

Advanced Python AI backend for ERCIP: NLP, ML risk scoring, anomaly detection, LLM chat and RAG knowledge retrieval.

## Run (Python 3.11 recommended)
```bash
cd ercip2-ai-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```
Docs: http://localhost:8001/docs

## Train starter models
```bash
python scripts/train_text_classifier.py
python scripts/train_risk_model.py
```
Starter datasets are synthetic. Replace them with reviewed, representative and permitted company data before production.

## Endpoints
- GET `/api/v1/health`
- POST `/api/v1/nlp/analyze`
- POST `/api/v1/ai/chat`
- POST `/api/v1/knowledge/ingest` multipart `file`
- POST `/api/v1/knowledge/query`
- GET `/api/v1/knowledge/documents`
- POST `/api/v1/risk/score`, `/batch-score`, `/anomalies`

## RAG architecture
Upload → parse → chunk → embeddings → persistent Chroma vector store → similarity retrieval → evidence prompt → LLM answer + citations.

Configure an OpenAI-compatible chat endpoint using `LLM_BASE_URL`, `LLM_MODEL`, and `LLM_API_KEY` in `.env`. Keep keys server-side. Without an LLM configured, the service returns a retrieval-based extractive fallback.

## Frontend
Set the React frontend's `VITE_AI_API_URL=http://localhost:8001/api/v1`. Prefer routing calls through the authenticated Node.js gateway in production.

## Production checklist
Add authentication, tenant isolation, access-controlled retrieval, malware scanning, upload limits, rate limits, audit logging, PII policy, prompt-injection tests, model evaluation/calibration, human review and monitoring. AI outputs are decision support, not legal determinations.
