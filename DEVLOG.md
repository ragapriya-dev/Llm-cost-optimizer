# Developer Log (DEVLOG) — Meterline LLM Cost Optimizer

This engineering journal records **verified development milestones, technical issues diagnosed, fixes shipped, and live verifications** strictly from repository Git history, [`BUILD_LOG.md`](BUILD_LOG.md), [`RETRO.md`](RETRO.md), CLI test output, and live deployment checks. No dates, hours, commits, quotes, or outcomes have been fabricated.

- **Current HEAD:** `4663659` (`main` → `origin/main`)
- **Total commits on `main`:** `25`
- **Distinct Git commit calendar days:** `4` (`2026-12-23`, `2026-12-24`, `2026-12-26`, `2026-12-27`) — *no commits or work recorded on `2026-12-25`.*
- **Confirmed working hours (from `BUILD_LOG.md`):** `13.5 hours` across `2026-12-23` (`2h`), `2026-12-24` (`2.5h`), `2026-12-25` (`0h`), and `2026-12-26` (`9h`). Hours on `2026-12-27` (`4663659`) are not separately recorded.
- **Companion daily summary:** See [`BUILD_LOG.md`](BUILD_LOG.md) for the structured Day 1–6 assignment format.

---

## 2026-12-23 — Foundation, Deterministic Engine, UI Redesign & Security Hardening (`8` commits)

### Key Milestones Shipped
- **`225d164`** — Backend scaffold: verified 6-provider / 21-model catalog (`backend/app/data/catalog.py`, `VERIFICATION_DATE = "2026-12-23"`), deterministic `Decimal` cost engine (`backend/app/services/cost_engine.py`), guarded AI intake (`backend/app/services/ai_intake.py`), concurrency-safe `$5/day` spend guard (`backend/app/services/spend_guard.py`), sliding-window rate limiter, Supabase REST repository, SQL migration (`backend/migrations/001_initial_schema.sql`), Resend email service, Pillow `1200×630` OG PNG renderer, FastAPI routes, `backend/render.yaml`, and 21 pytest tests.
- **`78ce81a`** — Frontend SaaS application (React 18, TypeScript, Vite, Tailwind CSS, React Router v7, Recharts) with routes `/`, `/calculator`, `/intake`, `/review`, `/results`, `/report/:reportId`, `/save`, `/alerts`, `localStorage` draft persistence, 5 Vitest/RTL tests, and core root documentation.
- **`6bc269c`** — Aligned Phase 1 directory layout, added reusable UI components (`Navbar`, `Footer`, `Button`, `Container`, `SectionHeading`, `FeatureCard`, `StatsCard`, `ErrorBoundary`), `/analyze` hub, `GET /api/health` module, standardized JSON error envelopes, `.github/workflows/ci.yml`, 5 health/CORS/error tests, and 2 landing tests.
- **`9ab9794`** — Redesigned all routes in deep navy (`#080D1B`), surface navy (`#10182B`), card navy (`#151F35`), border (`#26334D`), electric violet (`#8B5CF6`), cyan (`#22D3EE`), and emerald (`#34D399`).
- **`c1d0bf4`** — Replaced non-standard Tailwind class `sm:py-22` with `sm:py-20` on the landing hero.
- **`a8fbacc`** — Added offline-capable mirrored catalog (`frontend/src/data/verifiedCatalog.ts`) and pure deterministic frontend engine (`frontend/src/utils/costEngine.ts`), stricter validation (empty labels, non-integers, large caps, context overflow), draft persistence badge, 20% Meterline committed-capacity disclosure, and 10 Vitest unit tests.
- **`306d335`** — Hardened security and reliability: strict `rpt_` regex validation, `256 KB` payload cap (`413`), email HTML escaping, email lowercasing in router, deny-all RLS policy on `public.reports`, `docs/DEPLOYMENT_AND_SETUP.md`, and 8 pytest security tests.
- **`8c4de3a`** — Completed all 13 initial root docs and 51-test inventory (`TESTS.md`).

### Technical Issues Resolved (Recorded in `RETRO.md` / Git)
- Restarting Vite resolved a stale Tailwind v3 PostCSS cache causing `border-navy-border` errors in dev mode.
- Added an in-memory `localStorage` polyfill in `frontend/src/__tests__/setup.ts` to handle Node 26's experimental `localStorage` warning in Vitest/jsdom.
- Switched FastAPI exception handling to `starlette.exceptions.HTTPException` so unmatched `404` responses use the consistent JSON error envelope.
- Moved email lowercasing into `api.py` so normalization applies consistently regardless of repository implementation.

---

## 2026-12-24 — Render Python Runtime Pinning (`1` commit)

- **`ee74ea7`** — Added `backend/.python-version` specifying `3.12.8` to pin Python for Render deployments.

---

## 2026-12-25 — No Activity

- No commits and `0 hours` worked (confirmed in `BUILD_LOG.md`).

---

## 2026-12-26 — Production Routing, Share URLs, CI/Linting, Docs, Performance & Live AI Fix (`15` commits)

### Production Connectivity & Bug Fixes
- **`4416b3d`** — Added Render backend fallback URL (`https://llm-cost-optimizer-api-kagk.onrender.com`) in `frontend/src/lib/api.ts` and added the Vercel preview origin (`https://llm-cost-optimizer-mz9s6cs4d-campus-swap3.vercel.app`) to default `cors_origins` in `backend/app/config.py`.
- **`f226a6b`** — Resolved production `POST /api/optimize` HTTP `405` routing by adding a Vercel external rewrite (`/api/:path*` → Render backend) in `frontend/vercel.json`.
- **`d32acfb`** — Updated shareable report URLs to use the canonical production domain (`https://llm-cost-optimizer-navy.vercel.app`) rather than deployment-protected preview URLs.
- **`5a35875`** — Fixed a bug introduced in `d32acfb` where normalization only ran when `ENVIRONMENT == "production"`, normalizing Vercel preview URLs regardless of `ENVIRONMENT`.
- **`7572c0b`** — Reset calculator inputs, AI notes, results, and validation errors cleanly when clicking **Run Your Own Audit** from a shared report.

### Linting, CI & Runtime Alignment
- **`4f706ad`** — Added ESLint (`frontend/eslint.config.js`, `npm run lint`), Ruff (`backend/pyproject.toml`, `ruff==0.17.8`), `python-version-file: "backend/.python-version"`, and a separate `npm run typecheck` step in `.github/workflows/ci.yml`; fixed all Ruff (19) and ESLint (6) errors.
- **`232448e`** — Fixed CI runner compatibility by pinning the backend job to `ubuntu-24.04` (for Python `3.12.8`), upgraded GitHub Actions (`checkout`, `setup-python`, `setup-node`) to Node 24-compatible `@v6`, and resolved both React Fast Refresh warnings by moving shared exports to `frontend/src/context/useApp.ts` and `frontend/src/utils/workloadValidation.ts`.
- **`d5f4c9a`** — Aligned `backend/render.yaml` `PYTHON_VERSION` from `"3.13.3"` to `"3.12.8"` to match `backend/.python-version` and CI, and updated `ARCHITECTURE.md`, `BUILD_LOG.md`, `README.md`, `RETRO.md`, and `TESTS.md`.

### Media, Performance & Customer Research
- **`ed31c28`** — Added 3 genuine live production screenshots (`docs/screenshots/landing.png`, `docs/screenshots/calculator.png` with non-zero sample inputs matching the `$1,520.00` baseline, `docs/screenshots/results.png`) and embedded them in `README.md`.
- **`674743b`** — Added the YouTube demo video link (`https://youtu.be/5X6pchs-RIw`) to `README.md`.
- **`57ee2f5`** — Optimized Google Fonts (`Inter` and `JetBrains Mono`) in `frontend/index.html` to load asynchronously using a single `rel="preload" as="style"` element with `onload` and a `<noscript>` fallback.
- **`4b1c409`** — Added the verified mobile Lighthouse audit screenshot (`docs/screenshots/lighthouse-mobile.png`) on `https://llm-cost-optimizer-navy.vercel.app/`: **Performance `95`**, **Accessibility `100`**, **Best Practices `100`**, **SEO `92`**.
- **`0ce1011`** — Recorded the Day 4 commits in `BUILD_LOG.md` and replaced unmeasured Lighthouse targets in `METRICS.md` with the verified live scores.
- **`014de25`** — Documented 3 genuine human interviews in `CUSTOMER_CONVERSATIONS.md` (verbatim quotes, free-tier vs. paid API experience, AI feedback excluded, missing metadata explicitly marked `Not recorded` / `Unverified`).

### Live AI Intake Diagnosis & Fix
- **Symptom:** Live `POST /api/intake` returned `error_code: "ai_upstream_error"` after `AI_API_KEY` was configured on Render (`ai_intake_configured: true`, `ai_model: "gpt-6-luna"`), while `except httpx.HTTPError:` hid the upstream HTTP status code without logging it.
- **`b1c2fe2`** — Replaced `max_tokens: 1200` with `max_completion_tokens: 1200`, omitted `temperature: 0` for `gpt-6-luna` compatibility, added secret-free `httpx.HTTPStatusError` logging (`provider`, `model`, `status_code` only), and added 2 unit tests (`test_ai_intake_openai_payload_uses_max_completion_tokens`, `test_ai_intake_http_status_error_logs_safely_without_secrets`) bringing the suite to **55 tests** (**37 backend** + **18 frontend**).

### Process Note
- Automated browser screenshot capture via Chrome DevTools MCP was blocked (`DevToolsActivePort` missing), so screenshots were captured manually and renamed before committing (`calculator.png.png` → `calculator.png`).

---

## 2026-12-27 — Live Verification & Final Documentation Sync (`1` commit)

### Live Checks Verified (`2026-12-27 00:14 +0530`)
- **Frontend (`https://llm-cost-optimizer-navy.vercel.app/`):** HTTP `200`.
- **Backend (`/api/health`):** `status: "ok"`, `environment: "production"`, `supabase_configured: true` (`backing_store: "supabase_rpc"`), `ai_intake_configured: true` (`openai_compatible` / `gpt-6-luna`), `email_configured: true`, `ai_spend_guard.cap_usd: "5.00"`.
- **Live `POST /api/intake`:** Returned `success: true`, `fallback_to_manual: false`, extracting `Customer support bot` (`openai/gpt-6.3-astra`, `40000` reqs, `1000` in / `300` out, `chat`, `must_stay_frontier`) with all 8 inferred fields flagged.

### Documentation Sync
- **`4663659`** — Updated test counts to **55** (`37` backend + `18` frontend) across `ARCHITECTURE.md`, `README.md`, `RETRO.md`, and `TESTS.md`; updated `RETRO.md` with live `ai_intake_configured: true` / `email_configured: true`; logged `0ce1011`, `014de25`, and `b1c2fe2` in `BUILD_LOG.md`; updated `METRICS.md` and `CUSTOMER_CONVERSATIONS.md` summaries in `README.md`.
- **CI verified:** `Meterline CI` completed with **`success`** on `4663659` ([Run #51992800330](https://github.com/ragapriya-dev/Llm-cost-optimizer/actions/runs/51992800330)).

---

## Known Open Items
- **Distinct commit calendar days:** `4` (`2026-12-23`, `2026-12-24`, `2026-12-26`, `2026-12-27`) vs. the 5-day target.
- **Live Resend inbox & `public.leads` write confirmation:** `email_configured: true` and `supabase_configured: true` are confirmed on `/api/health`, while actual inbox delivery (`email_status: "sent"`) has not been verified in this log.
- **Live Render Python runtime:** Configured as `3.12.8` in `backend/.python-version` and `backend/render.yaml`, though `/api/health` does not expose `sys.version`.
- **Interview metadata limitations:** Names/initials and consent status are `Not recorded` / `Unverified` for all 3 interviews, and Interview 1 date/duration are `Unverified` (documented honestly in `CUSTOMER_CONVERSATIONS.md`).
- **Untracked local file:** `backend/migrations/supabase_setup.sql` remains untracked locally (not committed).
