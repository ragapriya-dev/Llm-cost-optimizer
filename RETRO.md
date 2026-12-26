# Retrospective — Meterline LLM Cost Optimizer

Honest answers to the five retrospective questions based strictly on actual engineering work reflected in Git history (`2026-12-23`, `2026-12-24`, and `2026-12-26`; no work recorded on `2026-12-25`).

## 1. What went well?
- **Exact deterministic arithmetic first:** Building the cost engine around Python `Decimal` (and mirroring the exact sequential rules in `frontend/src/utils/costEngine.ts`) prevented floating-point drift and eliminated any risk of LLM hallucinated pricing or double-counted savings.
- **Explicit non-double-counting & provider quirks:** Modeling real rules—OpenAI `>272K` long-context multipliers, Anthropic `1.25×` cache writes + stacking Batch, DeepSeek conservative Peak rates with no Batch API, and Groq's non-stacking Batch-vs-Cache constraint—made the calculator meaningfully more trustworthy than a generic percentage slider.
- **Security & abuse guardrails from the start:** Atomic pre-call reservation (`reserve_llm_spend` with Postgres `FOR UPDATE` row locks + local `threading.Lock`), strict report-ID regex validation, `256 KB` body limit, RLS deny-all policies on all tables, and PII-free public snapshots gave clean separation between private lead data and public reports.
- **Automated test coverage:** Reached **55 passing automated tests** (37 Pytest + 18 Vitest/RTL), covering edge cases like 50-thread concurrent cap enforcement, OpenAI `max_completion_tokens` payload compatibility, safe secret-free HTTP error logging, malformed AI JSON, timeouts, share-URL normalization, calculator reset state, and missing pricing (`deepseek-reasoner` → `None`, never `$0`).

## 2. What was harder than expected or went wrong?
- **Stale Tailwind v3 PostCSS config in Vite dev server:** Updating `tailwind.config.js` while Vite was already running caused `border-navy-border` errors in the dev server even though fresh `npm run build` passed. Restarting Vite resolved it immediately, and the audit also caught a non-standard `sm:py-22` spacing class.
- **Node 26 `localStorage` test quirk:** Node `v26.15.0` emits an experimental `localStorage` warning that leaves `localStorage` undefined inside Vitest/jsdom unless polyfilled. Adding a clean in-memory shim in `frontend/src/__tests__/setup.ts` fixed it deterministically.
- **Starlette vs. FastAPI `HTTPException` handler:** Registering an exception handler for `fastapi.HTTPException` missed unmatched `404` router errors raised as `starlette.exceptions.HTTPException`. Switching to Starlette's base class produced consistent JSON error envelopes everywhere.
- **Email normalization placement:** Lowercasing email only inside `SupabaseRepository.save_lead` meant tests overriding the repo saw mixed-case email. Moving normalization into `api.py` kept behavior consistent across all repository implementations.

## 3. What would you do differently with another week?
- **Add Playwright E2E + automated Lighthouse CI** in GitHub Actions so real-browser navigation, console cleanliness, and mobile Lighthouse thresholds (`≥85 / ≥90 / ≥90`) run automatically on every PR. *(ESLint, Ruff, and TypeScript typechecking were added to `.github/workflows/ci.yml` in `4f706ad` and cleaned up in `232448e`.)*
- **Deduplicate the pricing catalog:** Right now `backend/app/data/catalog.py` and `frontend/src/data/verifiedCatalog.ts` mirror each other so offline mode works cleanly. Generating the TypeScript snapshot directly from Python (or a shared `catalog.json` checked into the repo) would eliminate drift risk when updating model prices.
- **Split `frontend` tests and recharts warning cleanup:** Add a deterministic container size wrapper in test setup to silence Recharts' `width(0)/height(0)` jsdom stderr messages.
- **Spread development across genuine calendar days** and pair the build with live customer discovery interviews before finalizing GTM assumptions.

## 4. Which technical decisions carry the highest risk right now?
- **Live email delivery & DB lead write confirmation:** Based on the live Render `/api/health` snapshot checked on `2026-12-27`, `environment` is `"production"` and all three integrations report configured (`supabase_configured: true` with `supabase_rpc`, `ai_intake_configured: true`, and `email_configured: true`). Live `POST /api/intake` was verified succeeding (`b1c2fe2`), while actual Resend inbox delivery (`email_status: "sent"`) and a live `public.leads` write remain to be confirmed with a real inbox submission.
- **Catalog freshness:** LLM pricing changes frequently; the current catalog reflects rates checked on `2026-12-23`. Stale prices could mislead users without an automated check or recurring verification cadence.
- **Single-process rate limiting:** `rate_limiter.py` uses an in-memory sliding window. In multi-replica deployments, limits are per-instance unless moved to Redis or Postgres.

## 5. What did you learn?
- Financial and optimization software builds trust through **what it refuses to do**—refusing to treat unavailable pricing as `$0`, refusing to calculate silently before review, refusing to invent savings when a stack is already lean, and refusing to stack incompatible provider discounts.
- Concurrency controls (like spending caps) must be designed as atomic **reserve → reconcile/release** protocols rather than naive read-then-write counters.
