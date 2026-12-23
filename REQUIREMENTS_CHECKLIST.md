# Assignment Requirements Checklist — Meterline

Status legend: `[x]` implemented & tested locally · `[~]` implemented in code, requires external credentials to test live · `[ ]` not done / bonus deferred.

## 1. Core Architecture & Stack
- [x] React + TypeScript + Vite + Tailwind CSS + React Router + Recharts + Lucide
- [x] Python + FastAPI + Pydantic validation + modular service architecture
- [~] Supabase PostgreSQL schema, RLS, atomic RPCs, and REST repository (`001_initial_schema.sql`; needs live `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`)
- [~] Server-side configurable LLM integration (`ai_intake.py`; needs live `AI_API_KEY` for end-to-end call)
- [x] Vitest + React Testing Library + Pytest
- [x] Vercel (`frontend/vercel.json`) + Render (`backend/render.yaml`) deployment configs
- [x] Stack selection explained in `ARCHITECTURE.md`

## 2. Pages & UI Requirements
- [x] Landing page (`/`) explaining product, value proposition, and how it works
- [x] Workload input page (`/calculator`)
- [x] AI intake page (`/intake`)
- [x] Editable workload review page (`/review`)
- [x] Results dashboard (`/results`)
- [x] Public shareable report page (`/report/:reportId`)
- [x] Email capture interface (`/save` & integrated on `/results`)
- [x] Price alert signup interface (`/alerts` & integrated on `/results`)
- [x] Responsive mobile-first layout, loading/error/empty/success states, accessible labels & focus rings, tabular numerals

## 3. MVP Feature 1 — Workload Input
- [x] 6 providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, Groq (hosted open-weight)
- [x] Flagship, mid-tier, and smallest models per provider (21 models total)
- [x] Official verified pricing (`2026-12-23`) in `PRICING_SOURCES.md`
- [x] All required fields: provider, model, monthly requests, avg input tokens, avg output tokens, task type (6 enums), quality requirement (3 enums), repeated prefix %, 24h batch %
- [x] Multi-line add/remove, numeric validation, helpful descriptions
- [x] `localStorage` draft persistence across reloads and navigation

## 4. MVP Feature 2 — Plain-English AI Intake
- [x] Natural-language textarea with examples and 2,000-char limit
- [x] Structured JSON output + Pydantic validation + catalog verification
- [x] Rejects malformed, incomplete, or hallucinated model IDs safely
- [x] Visibly marks inferred fields (`Inferred` badge + notes)
- [x] Editable review before cost calculation (never calculates silently first)
- [x] Timeout/failure/missing-key fallback to manual builder
- [x] Manual mode works 100% without LLM API key
- [x] IP rate limiting + concurrency-safe hard **$5.00/day** spending cap (verified with 50-thread test)
- [x] Verbatim prompts documented in `PROMPTS.md`
- [x] Zero LLM arithmetic

## 5. MVP Feature 3 — Deterministic Cost Engine
- [x] Separate testable `cost_engine.py` using Python `Decimal`
- [x] Every model has source URL, verification date, caching/batch rules, and task-type quality evidence
- [x] Calculates baseline, downgrade, caching, batch, routing, and disclosed 20% Meterline committed-capacity savings
- [x] Unavailable pricing treated as `None` (never `$0`) — demonstrated by `deepseek-reasoner`
- [x] Honors provider prefix minimums, write multipliers, non-stacking rules (Groq), and long-context multipliers
- [x] Exact non-double-counting sequence verified mathematically
- [x] `MODEL_TIERS.md` organized by all 6 task types with public evidence URLs
- [x] `PRICING_SOURCES.md` with official URLs and verification date

## 6. MVP Feature 4 — Results Dashboard
- [x] Headline metrics: current, optimized, monthly savings, annual savings, savings %
- [x] Per-workload breakdown with one-sentence explanation
- [x] Top 3 defensible model options per workload comparing price, quality tier, and trade-off
- [x] Recharts charts for lever savings and current vs optimized spend (no double-counting)
- [x] Prominent Meterline CTA when savings `> $1,000/mo`
- [x] Honest low-savings assessment + price-drop alert signup when savings `< $50/mo`

## 7. MVP Feature 5 — Lead Capture & Backend
- [x] Email required; company, role, spend band optional
- [~] Saves securely in Supabase & associates with report (requires live Supabase creds)
- [~] Resend transactional email integration sending report link (requires live `RESEND_API_KEY`; reports `email_status: "not_configured"` honestly until then)
- [x] Server-side email validation, per-IP rate limiting, honeypot spam protection, safe errors, SQL migration with RLS

## 8. MVP Feature 6 — Shareable Report URL
- [x] Non-guessable IDs (`rpt_` + 128-bit `secrets.token_urlsafe(16)`)
- [x] Displays workload models, volumes, and savings only
- [x] Never exposes email, company name, role, or spend band (verified by automated test)
- [x] Dynamic 1200×630 PNG Open Graph image (`/api/reports/:id/og.png`)
- [x] Twitter/X & Open Graph metadata endpoint (`/share/:id`)

## 9. Automated Tests
- [x] 21 Pytest backend tests + 5 Vitest frontend tests = **26 total** (minimum 8 required)
- [x] `TESTS.md` documenting every file, test, and command

## 10. Bonus Features (Intentionally Deferred Behind MVP)
- [ ] Live model comparison
- [ ] OpenAI / Anthropic CSV import
- [ ] Automated price-change alert emailer worker
- [ ] Embeddable widget
- [ ] Product launch post

## 11. Process Rules — Honest Disclosure
- [x] No invented pricing, interviews, benchmarks, or feedback
- [x] No secrets or `.env` files committed
- [ ] Commits across 5 distinct calendar days (cannot be genuinely completed in a single-day session; timestamps were NOT backdated)
