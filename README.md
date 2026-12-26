# Meterline — LLM Cost Optimizer

A production-quality SaaS web application built with React, TypeScript, Vite, Tailwind CSS, FastAPI, Pydantic, and Supabase PostgreSQL. Meterline audits multi-workload LLM spend across **six providers** using **official provider pricing verified December 23, 2026** and **exact deterministic `Decimal` arithmetic** (zero LLM arithmetic, zero double-counting).

## Live Deployment

- **Frontend (Vercel):** https://llm-cost-optimizer-navy.vercel.app
- **Backend (Render):** https://llm-cost-optimizer-api-kagk.onrender.com
- **Health endpoint:** https://llm-cost-optimizer-api-kagk.onrender.com/api/health

> **Note:** External service status (Supabase persistence, Resend email delivery, and optional server-side AI intake) depends on configured runtime credentials and is not asserted here. Check `/api/health` for live configuration flags.

## Screenshots & Demo Video

- **Screenshots (minimum 3 genuine):** `[PENDING USER ACTION]` — capture screenshots of `/`, `/calculator`, and `/results` and add them here.
- **Demo Video Link:** `[PENDING USER ACTION]` — record a walkthrough and paste the real URL here.

## Folder Structure

```text
.
├── frontend/
│   ├── eslint.config.js     # ESLint flat config (React, TypeScript, Hooks, Fast Refresh)
│   ├── vercel.json          # Vercel SPA rewrite, /api/:path* proxy to Render, security headers
│   ├── .env.example         # Frontend-public env template (no secrets)
│   └── src/
│       ├── assets/          # Brand SVG mark (meterline-mark.svg)
│       ├── components/      # Navbar, Footer, Button, Container, SectionHeading, FeatureCard, StatsCard, ErrorBoundary, Charts, Forms
│       ├── context/         # AppContext.tsx (AppProvider) & useApp.ts (context + hook)
│       ├── data/            # verifiedCatalog.ts (offline-capable snapshot mirroring backend catalog)
│       ├── hooks/           # useDocumentTitle
│       ├── layouts/         # MainLayout (skip link, Navbar, Footer)
│       ├── lib/             # api.ts, constants.ts, storage.ts
│       ├── pages/           # Landing, Analyze, Calculator, Intake, Review, Results, PublicReport, SaveReport, Alerts
│       ├── services/        # Canonical API service re-exports
│       ├── types/           # Strict TypeScript API & domain types
│       ├── utils/           # costEngine.ts, format.ts, workloadValidation.ts
│       └── __tests__/       # Vitest + React Testing Library tests (18 tests)
├── backend/
│   ├── .python-version      # Pins Python 3.12.8 (used by GitHub Actions CI)
│   ├── pyproject.toml       # Ruff lint configuration
│   ├── requirements.txt     # Python dependencies (including ruff & pytest)
│   ├── render.yaml          # Render web service blueprint
│   ├── .env.example         # Backend env template (never commit real secrets)
│   ├── app/
│   │   ├── api/             # Dedicated route modules (health.py)
│   │   ├── core/            # Standardized JSON error handlers (errors.py)
│   │   ├── data/            # Official pricing & task-tier catalog (catalog.py)
│   │   ├── models/          # Domain dataclass exports
│   │   ├── routers/         # FastAPI endpoints (catalog, optimize, intake, reports, leads, alerts, OG PNG, /share/{id})
│   │   ├── schemas/         # Strict Pydantic schemas
│   │   ├── services/        # Deterministic cost engine, AI intake, spend guard, rate limiter, Supabase repo, Resend email, OG image renderer
│   │   └── tests/           # Foundation tests (test_health.py)
│   ├── migrations/          # Tracked SQL schema, RLS policies & atomic RPCs (001_initial_schema.sql)
│   └── tests/               # Cost engine, AI JSON validation, concurrency cap & security tests
├── docs/                    # DEPLOYMENT_AND_SETUP.md, PHASE1_SUMMARY.md
├── .github/workflows/       # GitHub Actions CI (ci.yml)
├── ARCHITECTURE.md
├── MODEL_TIERS.md
├── PRICING_SOURCES.md
├── PROMPTS.md
├── TESTS.md
├── BUILD_LOG.md
├── RETRO.md
├── GTM.md
├── UNIT_ECONOMICS.md
├── CUSTOMER_CONVERSATIONS.md
├── LANDING_COPY.md
├── METRICS.md
└── REQUIREMENTS_CHECKLIST.md
```

## Technology Stack

- **Frontend:** React 18, TypeScript (strict mode), Vite, Tailwind CSS, React Router v7, Recharts, Lucide React, ESLint, Vitest, React Testing Library
- **Backend:** Python `3.12.8` (CI & Render), FastAPI, Pydantic v2, `httpx`, Pillow, Ruff, Pytest
- **Database:** Supabase PostgreSQL (RLS enabled + atomic `FOR UPDATE` spend-cap RPCs)
- **CI:** GitHub Actions (`.github/workflows/ci.yml` — runs Ruff, Pytest, ESLint, TypeScript `tsc --noEmit`, Vitest, and Vite production build)

> **Python version:** CI (`.github/workflows/ci.yml` via `backend/.python-version` on `ubuntu-24.04`) and Render (`backend/render.yaml`) are both configured for **Python `3.12.8`**. (Note: local development `.venv` may differ; live Render runtime should be confirmed in Render logs.)

## Routes

- `/` — Landing page (clearly labeled illustrative dashboard preview; zero fabricated logos or customer claims)
- `/analyze` — Analysis entry hub (Manual Builder & Plain-English AI Intake)
- `/calculator` — Multi-line manual workload builder (`localStorage` persisted)
- `/intake` — Plain-English AI intake with structured Pydantic validation and manual fallback
- `/review` — Editable review screen highlighting AI-inferred fields before calculation
- `/results` and `/results/:reportId` — Results dashboard (or saved report when `:reportId` is specified)
- `/report/:reportId` — Public PII-free shareable report page
- `/save` — Email capture & report link saver
- `/alerts` — Provider price-drop alert signup

## Quick Start (Local Development)

Manual calculation and the deterministic cost engine work **without any external API keys**.

### 1. Backend (FastAPI)

**Windows (PowerShell):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

**macOS / Linux (bash/zsh):**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Verify health check: `http://localhost:8000/api/health`

### 2. Frontend (React + Vite)

**Windows (PowerShell):**
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

**macOS / Linux (bash/zsh):**
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/share` to `http://localhost:8000`.

## Linting, Type Checking, Tests & Build

Current confirmed test suite count: **53 tests** (**35 backend** pytest tests across `backend/tests/` and `backend/app/tests/`, **18 frontend** Vitest tests across `frontend/src/__tests__/`).

**Windows (PowerShell):**
```powershell
# Backend
cd backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\pytest.exe tests app/tests -v

# Frontend
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```

**macOS / Linux (bash/zsh):**
```bash
# Backend
cd backend
ruff check app tests
pytest tests app/tests -v

# Frontend
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```

See [TESTS.md](TESTS.md) for the test inventory and details.

## Deployment

See [docs/DEPLOYMENT_AND_SETUP.md](docs/DEPLOYMENT_AND_SETUP.md) for the full step-by-step setup guide. Summary:

1. **Supabase PostgreSQL:** Create a project, run `backend/migrations/001_initial_schema.sql` in the SQL Editor (creates `reports`, `leads`, `price_alerts`, `llm_daily_spend`, RLS deny-all policies, and atomic `reserve_llm_spend` / `reconcile_llm_spend` RPCs), and copy `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` into the backend environment only.
2. **Render (Backend):** Connect this repository to Render using `backend/render.yaml` (`rootDir: backend`, `healthCheckPath: /api/health`). Populate all `sync: false` environment variables in Render and keep `TRUST_PROXY=true`.
3. **Vercel (Frontend):** Import this repository with **Root Directory** set to `frontend`. `frontend/vercel.json` configures security headers, SPA fallback routing, and an external rewrite forwarding `/api/:path*` to `https://llm-cost-optimizer-api-kagk.onrender.com/api/:path*`.

## Environment Variables

Templates are committed at [frontend/.env.example](frontend/.env.example) and [backend/.env.example](backend/.env.example). Never commit real `.env` files or secret keys.

### Frontend-Public (Exposed in Browser Bundle — Never Put Secrets Here)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000` *(dev)* / empty *(prod rewrite)* | Base URL of the FastAPI backend. Leave empty/unset when relying on the Vite dev proxy or the Vercel `/api/:path*` rewrite. |
| `VITE_PUBLIC_SITE_URL` | `http://localhost:5173` *(dev)* | Public canonical frontend origin used when copying shareable report links. |

### Backend-Secret (Server-Side Only — Never Expose in `frontend/`)

| Variable | Purpose |
| --- | --- |
| `AI_API_KEY` | API key for optional server-side plain-English AI intake (`/intake`). Manual calculator works without it. |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged Supabase service-role key for server-side persistence and atomic spend-cap RPCs. |
| `RESEND_API_KEY` | API key for optional Resend transactional email delivery of saved report links. |

### Backend Configuration (Non-Secret, Server-Side)

| Variable | Default (from `config.py` / `.env.example`) | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `development` (`production` in `render.yaml`) | Runtime environment (`development`, `staging`, `production`, `test`). |
| `FRONTEND_URL` | `https://llm-cost-optimizer-navy.vercel.app` (`http://localhost:5173` in `.env.example`) | Frontend origin used as base for shareable report links (preview `*.vercel.app` URLs are normalized to production). |
| `PUBLIC_API_URL` | `http://localhost:8000` | Public API origin for Open Graph image URLs (`og:image`); falls back to the Render URL when running in production/Render. |
| `CORS_ORIGINS` | Localhost + Vercel origins | Comma-separated list of allowed CORS origins. |
| `AI_PROVIDER` | `openai_compatible` | Server-side AI provider mode (`openai_compatible` or `anthropic`). |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Base URL for the configured server-side LLM API. |
| `AI_MODEL` | `gpt-6-luna` | Model identifier used for plain-English AI intake. |
| `AI_TIMEOUT_SECONDS` | `20` | Request timeout for server-side LLM calls (`> 0`, `<= 60`). |
| `AI_MAX_INPUT_CHARS` | `2000` | Maximum allowed character length for plain-English intake prompts (`100`–`10000`). |
| `AI_DAILY_SPEND_CAP_USD` | `5.00` | Hard daily spending cap enforced across concurrent AI intake requests. |
| `AI_ESTIMATED_MAX_REQUEST_COST_USD` | `0.10` | Conservative pre-call reservation amount deducted before actual usage is reconciled. |
| `SUPABASE_URL` | *(empty)* | Supabase project URL for REST API access. |
| `RESEND_FROM_EMAIL` | `Meterline Reports <reports@meterline.example>` | Verified sender identity used for Resend emails. |
| `RATE_LIMIT_AI_PER_MINUTE` | `10` | Per-IP AI intake requests per minute. |
| `RATE_LIMIT_AI_PER_DAY` | `40` | Per-IP AI intake requests per day. |
| `RATE_LIMIT_LEADS_PER_MINUTE` | `5` | Per-IP lead capture requests per minute. |
| `RATE_LIMIT_REPORTS_PER_MINUTE` | `15` | Per-IP report creation requests per minute. |
| `RATE_LIMIT_ALERTS_PER_MINUTE` | `5` | Per-IP price-alert requests per minute. |
| `TRUST_PROXY` | `false` (`true` in `render.yaml`) | When `true`, client IP resolution uses `X-Forwarded-For` behind Render/reverse proxy. |

## Decisions

1. **Deterministic `Decimal` math over LLM estimation:** Eliminates hallucinated pricing and floating-point drift, at the trade-off of maintaining a curated pricing catalog instead of auto-guessing unlisted models.
2. **Duplicated verified catalog for offline resilience:** `frontend/src/data/verifiedCatalog.ts` mirrors `backend/app/data/catalog.py` so the Phase 2 calculator remains functional without a live backend, at the trade-off of needing to sync both files when rates update.
3. **Conservative pricing & non-stacking defaults:** DeepSeek uses Peak rates (not Off-Peak), unverified rates (`deepseek-reasoner`) return `None` instead of `$0`, and Groq picks only one lever between Batch and Caching. This occasionally understates best-case savings in exchange for financial credibility.
4. **In-memory sliding-window rate limiter:** Zero extra infrastructure (no Redis required) for initial deployment, at the trade-off of per-replica counters if the backend scales horizontally across multiple instances.
5. **Fail-closed atomic `$5/day` AI cap:** Pre-call reservations (`reserve_llm_spend` with `FOR UPDATE` row locks) guarantee concurrent requests cannot blow past the cap, at the trade-off of blocking AI intake cleanly during database outages (manual mode stays 100% available).

## Documentation (All 13 Root Files)

- [README.md](README.md) — Overview, live URLs, quick start, deployment, env vars, decisions
- [ARCHITECTURE.md](ARCHITECTURE.md) — Stack rationale, optimization sequence, spend-cap concurrency, PII isolation
- [BUILD_LOG.md](BUILD_LOG.md) — Honest build log aligned to actual Git history
- [RETRO.md](RETRO.md) — Retrospective answering all 5 questions
- [TESTS.md](TESTS.md) — Test inventory & commands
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
