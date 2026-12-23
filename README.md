# Meterline — LLM Cost Optimizer

A production-quality SaaS web application built with React, TypeScript, Vite, Tailwind CSS, FastAPI, Pydantic, and Supabase PostgreSQL. Meterline audits multi-workload LLM spend across **six providers** using **official provider pricing verified December 23, 2026** and **exact deterministic `Decimal` arithmetic** (zero LLM arithmetic, zero double-counting).

## Folder Structure

```text
.
├── frontend/
│   └── src/
│       ├── assets/          # Brand SVG mark (meterline-mark.svg)
│       ├── components/      # Navbar, Footer, Button, Container, SectionHeading, FeatureCard, StatsCard, ErrorBoundary, Charts, Forms
│       ├── context/         # AppContext (catalog loader + localStorage draft persistence)
│       ├── hooks/           # useDocumentTitle
│       ├── layouts/         # MainLayout (skip link, Navbar, Footer)
│       ├── lib/             # API client, constants, storage helpers
│       ├── pages/           # Landing, Analyze, Calculator, Intake, Review, Results, PublicReport, SaveReport, Alerts
│       ├── services/        # Canonical API service re-exports
│       ├── types/           # Strict TypeScript API & domain types
│       ├── utils/           # Formatting utilities
│       └── __tests__/       # Vitest + React Testing Library tests
├── backend/
│   ├── app/
│   │   ├── api/             # Dedicated route modules (health.py)
│   │   ├── core/            # Standardized JSON error handlers (errors.py)
│   │   ├── data/            # Official pricing & task-tier catalog (catalog.py)
│   │   ├── models/          # Domain dataclasses exports
│   │   ├── routers/         # FastAPI endpoints (catalog, optimize, intake, reports, leads, alerts, OG PNG, /share/{id})
│   │   ├── schemas/         # Strict Pydantic schemas
│   │   ├── services/        # Deterministic cost engine, AI intake, spend guard, rate limiter, Supabase repo, Resend email, OG image renderer
│   │   └── tests/           # Phase 1 foundation tests (test_health.py)
│   ├── migrations/          # Supabase SQL schema, RLS policies & atomic RPCs
│   ├── tests/               # Cost engine, AI JSON validation, concurrency cap & API tests
│   ├── render.yaml
│   └── .env.example
├── docs/                    # Documentation index & Phase 1 summary
├── .github/workflows/       # GitHub Actions CI (ci.yml)
├── ARCHITECTURE.md
├── MODEL_TIERS.md
├── PRICING_SOURCES.md
├── PROMPTS.md
├── TESTS.md
├── BUILD_LOG.md
└── REQUIREMENTS_CHECKLIST.md
```

## Technology Stack

- **Frontend:** React 18, TypeScript (strict mode), Vite, Tailwind CSS, React Router v7, Recharts, Lucide React, Vitest, React Testing Library
- **Backend:** Python 3.13, FastAPI, Pydantic v2, `httpx`, Pillow, Pytest
- **Database:** Supabase PostgreSQL (RLS enabled + atomic `FOR UPDATE` spend-cap RPCs)
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)

## Routes

- `/` — Premium SaaS Landing Page (clearly labeled illustrative dashboard preview; zero fabricated logos or customer claims)
- `/analyze` — Analysis entry hub (Manual Builder & Plain-English AI Intake)
- `/calculator` — Multi-line manual workload builder (`localStorage` persisted)
- `/intake` — Plain-English AI intake with structured Pydantic validation and manual fallback
- `/review` — Editable review screen highlighting AI-inferred fields before calculation
- `/results` and `/results/:reportId` — Results dashboard (or saved report when `:reportId` is specified)
- `/report/:reportId` — Public PII-free shareable report page
- `/save` — Email capture & report link saver
- `/alerts` — Provider price-drop alert signup

## Installation & Local Development

### 1. Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Verify health check: `http://localhost:8000/api/health`

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/share` to `http://localhost:8000`.

### 3. Optional External Services

Manual calculation and the deterministic cost engine work **without any external API keys**. Add these variables to `backend/.env` only when enabling optional live services:

| Variable | Purpose |
| --- | --- |
| `AI_API_KEY`, `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`, `AI_DAILY_SPEND_CAP_USD` | Server-side plain-English AI intake (hard $5/day cap) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Saving shareable reports, leads, price alerts, and distributed spend tracking |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Sending transactional emails with report links |

See [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example) for the complete list.

## Running Automated Tests

```powershell
# Backend (tests + app/tests)
cd backend
.\.venv\Scripts\pytest.exe tests app/tests -v

# Frontend (Vitest + TypeScript + Vite build)
cd frontend
npm test
npm run build
```

See [TESTS.md](TESTS.md) for full test coverage details.

## Screenshots & Demo Video

- **Screenshots (minimum 3 genuine):** `[PENDING USER ACTION]` — capture screenshots of `/`, `/calculator`, and `/results` after opening locally or deploying.
- **Demo Video Link:** `[PENDING USER ACTION]` — record a walkthrough and paste URL here.
- **Live Deployment URLs:** `[PENDING USER ACTION]` — not yet deployed to Vercel/Render/Supabase.

## 5 Key Architectural Trade-offs

1. **Deterministic `Decimal` math over LLM estimation:** Eliminates hallucinated pricing and floating-point drift, at the trade-off of maintaining a curated pricing catalog instead of auto-guessing unlisted models.
2. **Duplicated verified catalog for offline resilience:** `frontend/src/data/verifiedCatalog.ts` mirrors `backend/app/data/catalog.py` so the Phase 2 calculator remains functional without a live backend, at the trade-off of needing to sync both files when rates update.
3. **Conservative pricing & non-stacking defaults:** DeepSeek uses Peak rates (not Off-Peak), unverified rates (`deepseek-reasoner`) return `None` instead of `$0`, and Groq picks only one lever between Batch and Caching. This occasionally understates best-case savings in exchange for financial credibility.
4. **In-memory sliding-window rate limiter:** Zero extra infrastructure (no Redis required) for initial deployment, at the trade-off of per-replica counters if the backend scales horizontally across multiple instances.
5. **Fail-closed atomic `$5/day` AI cap:** Pre-call reservations (`reserve_llm_spend` with `FOR UPDATE` row locks) guarantee concurrent requests cannot blow past the cap, at the trade-off of blocking AI intake cleanly during database outages (manual mode stays 100% available).

## Documentation (All 13 Root Files)

- [README.md](README.md) — Overview, setup, deployment, env vars, trade-offs
- [ARCHITECTURE.md](ARCHITECTURE.md) — Stack rationale, optimization sequence, spend-cap concurrency, PII isolation
- [BUILD_LOG.md](BUILD_LOG.md) — Honest build log aligned to actual Git history
- [RETRO.md](RETRO.md) — Retrospective answering all 5 questions
- [TESTS.md](TESTS.md) — Complete 51-test inventory & commands
- [PRICING_SOURCES.md](PRICING_SOURCES.md) — Official pricing URLs & verified date (`2026-12-23`)
- [MODEL_TIERS.md](MODEL_TIERS.md) — Task-type quality tiers with public evidence URLs
- [PROMPTS.md](PROMPTS.md) — Verbatim AI intake system and user prompts
- [GTM.md](GTM.md) — Go-to-market strategy (hypotheses only)
- [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) — Illustrative unit economics & sensitivity model
- [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) — Discovery script & 3 pending interview slots
- [LANDING_COPY.md](LANDING_COPY.md) — Exact landing page copy
- [METRICS.md](METRICS.md) — Measurement plan & performance targets
- [docs/DEPLOYMENT_AND_SETUP.md](docs/DEPLOYMENT_AND_SETUP.md) — Supabase SQL setup, RLS, Resend email, Render & Vercel deployment
- [docs/PHASE1_SUMMARY.md](docs/PHASE1_SUMMARY.md) — Phase 1 foundation index
- [REQUIREMENTS_CHECKLIST.md](REQUIREMENTS_CHECKLIST.md) — Earlier tracked checklist
