# ERCIP frontend integration guide

## Start

```bash
npm install
cp .env.example .env
npm run dev
```

## Frontend modules

- `/map` — Leaflet geospatial risk visualization.
- `/ai-studio` — LLM copilot UI; calls `POST /api/v1/ai/chat`.
- `/nlp-workbench` — NLP workbench; calls `POST /api/v1/nlp/analyze`.
- `/knowledge-base` — RAG document ingestion and query UI; calls `/api/v1/knowledge/*`.
- Existing risk, compliance, vendor, incident, policy, task and analytics modules remain in the application.

## Backend services expected

Node/Express API:

- Authentication, tenant access, risk register, vendors, incidents, compliance, audit and report endpoints.
- Proxy/authenticated routes for AI and knowledge operations.

Python/FastAPI AI service:

- NLP: NER, text classification, sentiment, keyword extraction and summarization.
- RAG ingestion: file parsing/OCR, chunking, metadata, embeddings and vector indexing.
- RAG query: hybrid retrieval, reranking, prompt assembly, LLM generation and source citations.
- Risk intelligence: model inference and explainable risk scoring.

Suggested AI infrastructure:

- LLM provider: configurable hosted API or self-hosted model.
- Embeddings: sentence-transformers or provider embeddings.
- Vector store: Qdrant, Chroma or pgvector.
- File/object storage: S3-compatible storage or local development storage.
- Background jobs: Celery/RQ or a queue for OCR and ingestion.

## Important

This repository is the frontend. Demo records and fallback responses are included to make screens explorable before backend connection. Real model inference, retrieval, OCR, geocoding, authentication and persistent uploads are not implemented by frontend code alone. Secure API keys on the server; never put provider secrets in VITE_ environment variables.
