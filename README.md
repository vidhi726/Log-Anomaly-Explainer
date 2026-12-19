<div align="center">

# Log File Anomaly Explainer

### AI-Powered Observability & Causal Root Cause Analysis Platform

**Detect • Trace • Explain • Remediate**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

</div>

---

## Overview

**Log File Anomaly Explainer** is a full-stack TypeScript monorepo that turns raw application logs into structured incident investigations. It combines real-time log streaming (Server-Sent Events), log upload & template normalization, anomaly scoring, interactive causal dependency graphs, and **Google Gemini** (`@google/genai`) root-cause synthesis with actionable remediation steps.

Designed for **DevOps**, **Site Reliability Engineering (SRE)**, and **Cloud Infrastructure** teams.

- **Live Deployment:** https://log-anomaly-explainer-app.vercel.app

---

## Features

| Feature | Description |
| --- | --- |
| **Overview Dashboard** | System health score, severity breakdown, and anomaly time-series charts (Recharts) |
| **Live Log Stream** | Real-time log tailing over SSE (`/api/logs/stream`) with service, level, search, and anomaly filters |
| **Log File Upload & Parsing** | Upload raw logs to normalize templates (`<IP>`, `<UUID>`, `<INT>`), score anomalies, and auto-create incidents |
| **Incident Explorer** | Filter and inspect incidents by status, severity (`P1-CRITICAL` to `P4-LOW`), and service |
| **AI Root Cause Analysis** | Generates structured root cause explanations, evidence, and `kubectl`/CLI remediation steps via Google Gemini (with a deterministic fallback when `GEMINI_API_KEY` is not set) |
| **Causal Dependency Graph** | Interactive microservice topology and bottleneck visualization powered by `@xyflow/react` |
| **Historical Knowledge Base** | Search past incidents and runbooks (`/api/historical`) to ground explanations |
| **Engineer Feedback Loop** | Authenticated feedback submission (`correct`, `incorrect`, `needs_improvement`) that tracks detection accuracy |
| **Admin Threshold Config** | Dynamically tune anomaly detection and RAG confidence thresholds |
| **JWT Authentication** | Register, login, and protected endpoints using Bearer tokens |
| **PDF Incident Reports** | Export incident summaries client-side using `jsPDF` |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 4, Zustand, TanStack React Query, Axios, Framer Motion (`motion`) |
| **Visualization & Reports** | `@xyflow/react` (causal graphs), Recharts (analytics charts), `lucide-react`, `jsPDF` |
| **Backend** | Node.js, Express 4, TypeScript (`tsx` in dev, `tsc` for production builds) |
| **AI / RAG** | Google Gemini via `@google/genai` (structured JSON output + fallback analyzer) |
| **Database** | PostgreSQL (`pg`, auto-initialized schema for Neon PostgreSQL) with in-memory fallback |
| **Auth** | JSON Web Tokens (`jsonwebtoken`) |

---

## Project Structure

This repository is structured as an **npm workspaces** monorepo:

```text
Log-Anomaly-Explainer/
├── backend/
│   ├── app/
│   │   ├── database/db.ts        # PostgreSQL pool, schema init, in-memory state & mock log generator
│   │   ├── middleware/auth.ts    # JWT Bearer authentication middleware
│   │   ├── models/index.ts       # Shared backend TypeScript interfaces
│   │   ├── rag/geminiRAG.ts      # Gemini root-cause generator & rule-based fallback
│   │   ├── routes/
│   │   │   ├── adminRoutes.ts    # /api/dashboard/stats, /api/admin/metrics, /api/admin/thresholds
│   │   │   ├── authRoutes.ts     # /api/auth/login, /api/auth/register, /api/auth/me
│   │   │   ├── incidentRoutes.ts # /api/incidents/* (list, detail, explain, feedback)
│   │   │   ├── knowledgeRoutes.ts# /api/historical
│   │   │   └── logRoutes.ts      # /api/logs, /api/logs/stream (SSE), /api/logs/upload
│   │   └── main.ts               # Express server entrypoint
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── components/           # admin, auth, common, dashboard, feedback, graph, home, incidents, knowledge, layout, logs, modals
│   │   ├── contexts/             # AuthContext
│   │   ├── lib/                  # pdfReportGenerator, utils
│   │   ├── services/api.ts       # Axios client with Bearer token interceptor
│   │   ├── store/uiStore.ts      # Zustand UI state
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docs/
│   ├── api.md
│   ├── architecture.md
│   ├── deployment.md
│   └── workspace.md
├── .env.example
├── docker-compose.yml
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (LTS recommended)
- **npm** 10+
- *(Optional)* A **PostgreSQL** database URL (e.g., Neon or Railway Postgres) — the backend falls back to in-memory storage if unreachable
- *(Optional)* A **Google Gemini API key** — without it, `/api/incidents/:id/explain` uses the built-in fallback explanation

### 1. Clone & Install

```bash
git clone https://github.com/vidhi726/Log-Anomaly-Explainer.git
cd Log-Anomaly-Explainer
npm install
```

### 2. Configure Environment Variables

Create environment files based on the examples:

**Backend (`backend/.env`):**

```env
PORT=3000
DATABASE_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require
JWT_SECRET=<your_secure_jwt_secret>
GEMINI_API_KEY=<your_gemini_api_key>
NODE_ENV=development
```

**Frontend (`frontend/.env`):**

```env
VITE_API_URL=http://localhost:3000/api
```

> During local development, Vite also proxies `/api` requests to `http://localhost:3000` (see `frontend/vite.config.ts`).

### 3. Run Locally

Start both backend and frontend concurrently from the repository root:

```bash
npm run dev
```

Or run them separately:

```bash
# Backend (http://localhost:3000)
npm run dev:backend

# Frontend (http://localhost:5173)
npm run dev:frontend
```

Health check:

```bash
curl http://localhost:3000/api/health
```

### 4. Production Build

```bash
npm run build --workspace=backend
npm run build --workspace=frontend
```

Start the compiled backend:

```bash
npm run start --workspace=backend
```

---

## API Overview

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/register` | Public | Register a user account and return a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate and return a JWT |
| `GET` | `/api/auth/me` | Bearer | Fetch current authenticated user |
| `GET` | `/api/logs` | Public | Query logs (`service`, `level`, `search`, `anomaliesOnly`, `limit`) |
| `GET` | `/api/logs/stream` | Public | Real-time Server-Sent Events (SSE) log stream |
| `POST` | `/api/logs/upload` | Public | Parse uploaded log text, score anomalies, create incident if needed |
| `GET` | `/api/incidents` | Public | List incidents (`status`, `severity`, `service`) |
| `GET` | `/api/incidents/:id` | Public | Get incident details by ID |
| `POST` | `/api/incidents/:id/explain` | Public | Generate AI root cause explanation (Gemini or fallback) |
| `POST` | `/api/incidents/:id/feedback` | Bearer | Submit engineer feedback on an incident |
| `GET` | `/api/historical` | Public | Search historical incident knowledge (`?q=...`) |
| `GET` | `/api/dashboard/stats` | Public | Overview metrics, severity distribution, and time-series data |
| `GET` | `/api/admin/metrics` | Public | Detection thresholds, system metrics, and feedback count |
| `PATCH` | `/api/admin/thresholds` | Public | Update anomaly detection thresholds |

---

## Deployment

The frontend and backend deploy independently:

- **Frontend:** Deploy `frontend/` as a Vite SPA on **Vercel** with `VITE_API_URL` set to your backend API base URL (e.g. `https://<your-backend-domain>/api`).
- **Backend:** Deploy `backend/` on **Railway** or **Render** (`Build: npm install && npm run build`, `Start: npm run start`).
- **Database:** Managed **PostgreSQL** via Neon or Railway Postgres (`DATABASE_URL`).

See [docs/deployment.md](docs/deployment.md) for full details.

---

## Documentation

- [Architecture Overview](docs/architecture.md)
- [API Reference](docs/api.md)
- [Deployment Guide](docs/deployment.md)
- [Workspace Guide](docs/workspace.md)

---

## Project Notes

- **Author:** Vidhi Doshi (`@vidhi726`)
- **Current implementation:** Template normalization, anomaly scoring, historical search, and incident storage run inside the Express/TypeScript backend with PostgreSQL schema auto-initialization and an in-memory fallback.
- **Planned enhancements:**
  - Persistent PostgreSQL CRUD across all routes (moving beyond in-memory state)
  - Dedicated Python/Drain3 + Isolation Forest anomaly detection microservice
  - External ChromaDB vector store for embedding-based RAG retrieval
  - Kubernetes & Kafka log ingestion pipelines
  - Prometheus/Grafana metrics and Slack/Teams alerting
