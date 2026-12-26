# Architecture — Meterline LLM Cost Optimizer

## 1. Stack Selection & Rationale

| Layer | Technology | Rationale |
| --- | --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router v7, Recharts, Lucide | Fast HMR and lean production bundles (`manualChunks` for charts/router + route-level `React.lazy`), strict compile-time safety matching backend Pydantic contracts, accessible component styling without heavy UI kit bloat. |
| **Backend** | Python 3.12.8 (CI & Render), FastAPI, Pydantic v2, `httpx`, Pillow | Native `Decimal` arithmetic for exact financial calculations, strict request/response schema validation, async upstream calls for AI/Supabase/Resend, server-side PNG generation for dynamic Open Graph images, and clean OpenAPI generation in non-production environments. |
| **Database** | Supabase PostgreSQL | Managed Postgres with Row Level Security (RLS) deny-all public policies on `reports`, `leads`, `price_alerts`, and `llm_daily_spend`, plus PL/pgSQL RPC functions (`FOR UPDATE` row locks) for atomic distributed spending cap enforcement. |
| **AI Intake** | Configurable server-side LLM (`openai_compatible` or `anthropic`) | Keeps API keys strictly server-side, allows swapping provider/model via environment variables without code changes, enforces structured JSON validation, and isolates AI strictly to *extraction* (never arithmetic). |
| **Testing & CI** | Pytest, Vitest, React Testing Library, Ruff, ESLint | Fast, deterministic unit/integration coverage (53 tests: 35 backend, 18 frontend) plus Ruff, ESLint, and TypeScript `tsc --noEmit` in GitHub Actions (`.github/workflows/ci.yml`). |
| **Deployment** | Vercel (frontend), Render (backend), Supabase (DB) | Zero-ops separation matching static SPA delivery (with Vercel `/api/:path*` external rewrite to Render), Python ASGI API hosting, and managed Postgres. |

## 2. Deterministic Optimization Sequence (Zero Double-Counting)

All cost math lives in [`backend/app/services/cost_engine.py`](backend/app/services/cost_engine.py) using Python `Decimal` rounded with `ROUND_HALF_UP`.

For each workload line, levers execute in a strict **sequential waterfall** so savings never overlap:

1. **Pricing Availability Gate**: Looks up the model in `catalog.py`. Unavailable pricing returns `None` (never `$0.00`) and is excluded from portfolio totals with a warning banner.
2. **Baseline Current Cost ($C_0$)**: Exact standard list pricing applied to full monthly volume, including long-context multipliers (e.g., OpenAI >272K input tokens: 2× input / 1.5× output; Claude Haiku 5.5 >100K input tokens: 5×).
3. **Model Downgrade ($C_1$)**: Filters priced models that satisfy `context_window_tokens >= avg_input_tokens` and `task_tier >= required_tier` for the **specific task type**. Selects the lowest-cost eligible model.
   - `downgrade_saving = max(0, C_0 - C_1)`
   - **Critical rule**: Caching and batch are *never* computed on the replaced model.
4. **Conservative Task Routing Split ($C_2$)**:
   - `must_stay_frontier` + (`chat`, `rag_qa`, `summarisation`, `classification_extraction`) on a frontier model → conservative **30%** split to cheapest verified `mid`-or-above model (70% remains frontier).
   - `good_enough` + those same low/medium-risk tasks on `mid`+ model → conservative **40%** split to cheapest verified `budget` model (60% remains primary).
   - `code_generation` with `must_stay_frontier` → **routing disabled** to protect code quality.
   - `routing_saving = max(0, C_1 - C_2)`
5. **Prompt Caching ($C_3$) & Batch Processing ($C_4$)**:
   - Caching requires `cached_input_price_per_million != None` and `prefix_tokens >= cache_min_prefix_tokens`. Models a conservative **90% hit / 10% write** ratio on the repeated prefix, including write multipliers (e.g., 1.25× on OpenAI/Anthropic). Clamped so caching never increases cost.
   - Batch applies `batch_discount_fraction` strictly to the `batch_eligible_pct` fraction of requests.
   - **Stacking-aware providers** (OpenAI, Anthropic, Gemini 4, Mistral): caching runs first on the active model(s), then batch applies strictly to the *post-cache* cost.
   - **Non-stacking providers** (Groq, DeepSeek, Flash-Lite): both levers are evaluated independently and **only the single higher-saving lever** is applied; the other is recorded as `$0.00` with an explanatory `stacking_note`.
6. **Meterline Committed-Capacity Discount**: Illustrative flat **20%** off `optimized_monthly_spend_usd`, displayed separately from list-price levers with an explicit disclosure.

Invariant verified by automated tests:
`current_monthly_cost_usd - optimized_monthly_cost_usd == model_downgrade_usd + routing_usd + prompt_caching_usd + batch_processing_usd` (within rounding cent tolerance).

## 3. Concurrency-Safe Hard $5.00/Day AI Spend Cap

Implemented in [`backend/app/services/spend_guard.py`](backend/app/services/spend_guard.py) and backed by `backend/migrations/001_initial_schema.sql`:

1. **Reserve-Before-Call**: Every `/api/intake` call reserves a conservative ceiling (`AI_ESTIMATED_MAX_REQUEST_COST_USD`, default `$0.10`) **before** contacting the upstream LLM.
2. **Serialization**:
   - Single-process/local mode uses a `threading.Lock`.
   - Production Supabase mode invokes the atomic PL/pgSQL RPC `reserve_llm_spend(p_day, p_amount, p_cap)`, which acquires a row-level `FOR UPDATE` lock on `llm_daily_spend` for the current UTC date.
3. **Fail-Closed**: If the budget database check fails, the request is rejected (`daily_spend_cap_reached`) rather than risking unbounded spend.
4. **Reconcile / Release**: After the call completes, actual token usage converts the reservation into real spend via `reconcile_llm_spend`. On timeout or upstream connection error, the reservation is released.

Verified by `test_concurrent_daily_spend_cap_cannot_be_bypassed`: 50 simultaneous threads against a `$1.00` cap with `$0.10` reservations allow **exactly 10** and reject 40.

## 4. Security, Privacy & Public Shareable Reports

- **Zero secrets in frontend**: All LLM, Supabase `service_role`, and Resend keys live strictly in the FastAPI backend.
- **PII isolation**:
  - `reports.public_snapshot` stores *only* workload definitions, models, volumes, and savings numbers—never `email`, `company_name`, `role`, or `monthly_spend_band`.
  - `reports`, `leads`, `price_alerts`, and `llm_daily_spend` all have RLS enabled with explicit deny-all public policies.
  - Report IDs use `secrets.token_urlsafe(16)` (128 bits of entropy).
- **Abuse controls**: Sliding-window per-IP rate limiting on AI intake (per-minute and per-day), lead capture, reports, and alerts; `256 KB` request body limit (`413`); 2,000-character AI input limit; strict `rpt_` report ID regex validation; honeypot field on lead/alert forms; strict Pydantic validation; safe global exception handler (no stack trace leaks); security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`).
- **Dynamic Social Previews**:
  - `/api/reports/{report_id}/og.png` generates a 1200×630 PNG card via Pillow displaying savings and workload count only.
  - `/share/{report_id}` serves crawler-friendly HTML containing `og:*` and `twitter:*` meta tags pointing to the dynamic PNG and redirects browsers straight to `/report/{report_id}`.
