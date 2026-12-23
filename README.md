# Meterline — LLM Cost Optimizer

A production-quality SaaS web application built with React, TypeScript, Tailwind CSS, FastAPI, Pydantic, and Supabase PostgreSQL. Meterline audits multi-workload LLM spend across **six providers** using **verified December 2026 official pricing** and **exact deterministic `Decimal` arithmetic** (zero LLM arithmetic, zero double-counting).

## Key Features

- **Landing Page (`/`)**: Explains the value proposition, six-provider coverage, and non-double-counted optimization sequence with a transparent illustrative formula card.
- **Workload Input Builder (`/calculator`)**: Multi-line editor supporting **OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (hosted open-weight)** with flagship, mid-tier, and smallest models. Persists drafts automatically in `localStorage`.
- **Plain-English AI Intake (`/intake`)**: Server-side structured JSON extraction validated with Pydantic. Marks every inferred field visibly, never calculates costs before review, enforces input length limits, IP rate limiting, and a concurrency-safe hard **$5.00/day** spending cap. Gracefully falls back to manual mode when unconfigured, rate-limited, timed out, or invalid.
- **Editable Workload Review (`/review`)**: Highlights AI-inferred fields with amber `Inferred` badges and notes; lets users edit every parameter before explicitly confirming calculation.
- **Results Dashboard (`/results`)**: Headline metrics, non-double-counted Recharts bar charts, per-workload top 3 defensible model comparisons, documented optimization sequence, high-savings (>$1,000/mo) **Meterline Committed Capacity** callout (disclosing the flat 20% assumption), and honest low-savings (<$50/mo) **Price-Drop Alert** signup.
- **Public Shareable Report (`/report/:reportId`)**: Unique non-guessable IDs (`rpt_<128-bit>`), strictly PII-free (never exposes email, company, role, or spend band), plus dynamic 1200×630 PNG **Open Graph images** (`/api/reports/:id/og.png`) and crawler HTML meta tags (`/share/:id`).
- **Lead Capture & Email (`/save` & integrated on `/results`)**: Securely stores leads in Supabase PostgreSQL (RLS enabled), associates leads with reports, includes honeypot spam protection & rate limiting, and sends report links via Resend.
- **Price-Drop Alerts (`/alerts` & integrated on `/results`)**: Provider-level subscription persisted in Supabase PostgreSQL.

## External Credential Status (Honest Disclosure)

This repository implements full real integrations, **never fakes live external services without credentials**:

| Integration | Env Vars Required | Behavior When Unconfigured |
| --- | --- | --- |
| **Plain-English AI Intake** | `AI_API_KEY` (+ optional `AI_PROVIDER`, `AI_BASE_URL`, `AI_MODEL`) | Returns `fallback_to_manual: true` with `error_code: "ai_not_configured"`. Manual calculator works 100% without any key. |
| **Supabase PostgreSQL** | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `/api/reports`, `/api/leads`, and `/api/alerts` return HTTP `503` with clear setup instructions. `/api/catalog` and `/api/optimize` work 100% statelessly. |
| **Transactional Email (Resend)** | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Lead save explicitly returns `email_sent: false, email_status: "not_configured"` and shows the shareable link directly. |

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── data/catalog.py        # Single source of truth: 6 providers, 21 models, verified 2026-12-23
│   │   ├── schemas/workload.py    # Strict Pydantic schemas
│   │   ├── services/
│   │   │   ├── cost_engine.py     # Pure Decimal deterministic optimization engine
│   │   │   ├── ai_intake.py       # Guarded server-side LLM structured extraction
│   │   │   ├── spend_guard.py     # Concurrency-safe $5/day hard cap (lock + Supabase RPC)
│   │   │   ├── rate_limiter.py    # Sliding-window per-IP rate limiter
│   │   │   ├── storage.py         # Supabase REST repository (PII-isolated)
│   │   │   ├── email_service.py   # Resend transactional email
│   │   │   └── og_image.py        # Dynamic 1200x630 Pillow PNG Open Graph generator
│   │   ├── routers/api.py         # FastAPI endpoints + crawler /share/{id} HTML meta page
│   │   ├── config.py              # Pydantic Settings
│   │   └── main.py                # App entrypoint, CORS, security headers
│   ├── migrations/001_initial_schema.sql
│   ├── tests/                     # 21 Pytest tests
│   ├── render.yaml
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/            # Layout, WorkloadEditorCard, SavingsCharts, Forms, Badges
│   │   ├── context/AppContext.tsx # Catalog loader + localStorage draft state
│   │   ├── lib/                   # API client, constants, storage helpers
│   │   ├── pages/                 # Landing, Calculator, Intake, Review, Results, Report, Save, Alerts
│   │   └── __tests__/             # Vitest + React Testing Library tests
│   ├── vercel.json
│   └── .env.example
├── ARCHITECTURE.md
├── MODEL_TIERS.md
├── PRICING_SOURCES.md
├── PROMPTS.md
├── TESTS.md
├── BUILD_LOG.md
└── REQUIREMENTS_CHECKLIST.md
```

## Quick Start (Local Development)

### 1. Backend (FastAPI + Python 3.13)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Optional: fill AI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY
uvicorn app.main:app --reload --port 8000
```

Health check: `http://localhost:8000/api/health`

### 2. Database Setup (Supabase)

1. Create a Supabase project.
2. Open **SQL Editor** and execute [001_initial_schema.sql](backend/migrations/001_initial_schema.sql).
3. Copy your project URL and **service_role** key into `backend/.env` (never expose the service role key in the frontend!).

### 3. Frontend (React + TypeScript + Vite)

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/share` directly to `http://localhost:8000`.

## Running Tests

```powershell
# Backend (21 tests)
cd backend
.\.venv\Scripts\pytest.exe -v

# Frontend (Vitest + RTL)
cd frontend
npm test
npm run build
```

See [TESTS.md](TESTS.md) for the complete test matrix.

## Deployment

- **Database (Supabase)**: Run `backend/migrations/001_initial_schema.sql`.
- **Backend (Render)**: Connect repo using `backend/render.yaml`. Configure secrets (`AI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `FRONTEND_URL`, `PUBLIC_API_URL`, `CORS_ORIGINS`). Set `TRUST_PROXY=true`.
- **Frontend (Vercel)**: Import `frontend/` as the root directory. `vercel.json` handles SPA rewrites and security headers. Set `VITE_API_BASE_URL` to your Render API URL and `VITE_PUBLIC_SITE_URL` to your Vercel URL.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — Stack rationale, optimization sequence, spend cap concurrency, PII isolation, and OG previews
- [MODEL_TIERS.md](MODEL_TIERS.md) — Task-type quality tiers with public benchmark/doc evidence URLs
- [PRICING_SOURCES.md](PRICING_SOURCES.md) — Official pricing URLs, verified December 23, 2026 rates, and caching/batch rules
- [PROMPTS.md](PROMPTS.md) — Full verbatim system and user prompts for AI intake
- [TESTS.md](TESTS.md) — Automated test filenames, coverage, and run commands
- [REQUIREMENTS_CHECKLIST.md](REQUIREMENTS_CHECKLIST.md) — Requirement-by-requirement verification
- [BUILD_LOG.md](BUILD_LOG.md) — Honest log of actual work completed
