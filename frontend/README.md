# ERCIP Advanced Frontend

Advanced React + TypeScript + Vite frontend for the Enterprise Risk & Compliance Intelligence Platform.

## Requirements

- Node.js 20+
- npm 10+

## Run

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## Build

```bash
npm run build
npm run preview
```

## Screens included

- Executive dashboard with risk trend, compliance posture and framework progress
- Risk register with search, severity/status filters, create risk modal, details drawer-style modal, status updates and local delete
- Compliance framework overview and priority gap filtering
- Document hub with file picker UI
- AI assistant demo chat with prompt suggestions
- Fraud and anomaly monitoring
- Reports & insights
- Audit Management
- People & access
- Workspace settings

## Architecture

- `components/`: shared layout, UI primitives and charts
- `pages/`: route-level screens
- `store/`: Redux Toolkit state slices
- `services/`: typed Axios API clients for Node backend
- `hooks/`: reusable hooks
- `data/`: clearly identified demo fixtures
- `types/`: shared TypeScript contracts

## Backend integration

Set `VITE_API_URL` in `.env` to your Node.js API, e.g. `http://localhost:5000/api/v1`.
Typed API clients are included for risks, compliance and AI. The UI currently uses seeded demo fixtures for most pages; connect the endpoints before using it with production data.

## Important production work

This is a frontend starter, not a deployed/production-secured system. Implement server-side authentication, authorization, tenant isolation, upload validation, audit event integrity, CSRF strategy, rate limits and evidence-based compliance decisions in the backend. Never put private API keys in Vite environment variables.

## Extended architecture

The package now includes additional reusable components for risk scoring, filtering, compliance framework cards, document upload, chat messages, loading/error/empty states and confirmation dialogs. Dedicated screens cover vendor risk, incident management, policy governance, remediation tasks and advanced analytics. Typed API clients cover authentication, documents, vendors and reports. Shared contracts, risk utilities, formatting helpers and role-permission constants are included.

Some new screens are integration-ready placeholders. Connect and secure the corresponding Node.js endpoints before production use. Demo authentication must not be treated as real access control.

## ERCIP AI & Geospatial modules (v3)

- `/map`: Leaflet/OpenStreetMap risk map with severity filters and event popups.
- `/ai-studio`: LLM copilot UI with RAG-oriented chat and source display.
- `/nlp-workbench`: NLP analysis UI for NER, classification, sentiment, keywords and summary.
- `/knowledge-base`: document upload and RAG query interface.
- API clients: `src/services/aiService.ts` and `src/services/knowledgeService.ts`.

### Expected API contracts

- `POST /api/v1/ai/chat` `{ message, conversationId?, mode: "rag" }` → `{ answer, sources: [{title, ...}] }`
- `POST /api/v1/nlp/analyze` `{ text, tasks }` → `{ entities, classification, sentiment, severity, summary, keywords }`
- `POST /api/v1/knowledge/ingest` multipart `file`
- `POST /api/v1/knowledge/query` `{ question, topK, includeSources }` → `{ answer, sources }`
- `GET /api/v1/knowledge/documents`

The UI includes demo fallback states. Real LLM, NLP, OCR, embeddings, vector search and risk scoring require the Node/Python backend, a configured model provider, and a vector database. Do not treat demo data as live enterprise intelligence.
