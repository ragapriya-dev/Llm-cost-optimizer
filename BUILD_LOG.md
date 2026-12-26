# Build Log — Meterline LLM Cost Optimizer

This log records **actual work performed only**, aligned with the repository's real Git commit history and user-confirmed hours. No dates, hours, commits, interviews, screenshots, or completed work have been fabricated or backdated.

- **Confirmed total hours recorded (Days 1–4):** `13.5 hours` (`2 + 2.5 + 0 + 9`)
- **Distinct Git commit dates recorded so far:** `3` (`2026-12-23`, `2026-12-24`, `2026-12-26`) — *below the assignment's 5-distinct-day commit target until additional days are completed.*
- **Untracked file note:** `backend/migrations/supabase_setup.sql` remains untracked and is excluded from shipped Git history.

## Day 1 — 2026-12-23

**Hours worked:** 2 hours

**Shipped today:**
- **`225d164`** — Initialized Git, `.gitignore`, env templates, `render.yaml`, `backend/app/data/catalog.py` (6 providers, 21 models verified `2026-12-23`), deterministic `Decimal` cost engine, guarded AI intake, concurrency-safe `$5/day` spend guard, rate limiter, Supabase REST repo, SQL migration with RLS & atomic RPCs, Resend email service, Pillow OG PNG renderer, FastAPI routes, and 21 pytest tests.
- **`78ce81a`** — Built React 18 + TypeScript + Vite + Tailwind + React Router + Recharts frontend pages (`/`, `/calculator`, `/intake`, `/review`, `/results`, `/report/:reportId`, `/save`, `/alerts`), `localStorage` draft persistence, 5 Vitest/RTL tests, and core root docs (`ARCHITECTURE.md`, `MODEL_TIERS.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `TESTS.md`, `README.md`, `BUILD_LOG.md`, `REQUIREMENTS_CHECKLIST.md`).
- **`6bc269c`** — Aligned Phase 1 folder structure (`frontend/src/{assets,components,hooks,layouts,pages,services,types,utils}`, `backend/app/{api,core,models,schemas,services,tests}`, `docs/`, `.github/workflows/ci.yml`), added reusable UI kit (`Navbar`, `Footer`, `Button`, `Container`, `SectionHeading`, `FeatureCard`, `StatsCard`, `ErrorBoundary`), `/analyze` page, `GET /api/health` router, standardized JSON error handlers, 5 health/CORS/error tests, and 2 landing tests.
- **`9ab9794`** — Redesigned all routes in deep navy (`#080D1B`), secondary navy (`#10182B`), card navy (`#151F35`), border (`#26334D`), electric violet (`#8B5CF6`), cyan (`#22D3EE`), and emerald (`#34D399`).
- **`c1d0bf4`** — Replaced non-standard `sm:py-22` with `sm:py-20` on `LandingPage` hero and verified Vite CSS compilation.
- **`a8fbacc`** — Phase 2 core calculator hardening: added `frontend/src/data/verifiedCatalog.ts`, pure deterministic `frontend/src/utils/costEngine.ts` (offline snapshot fallback), stricter validation (empty labels, non-integers, very large caps, context-window overflow), `"Draft saved locally"` badge, always-visible 20% Meterline committed-capacity disclosure row, and 10 Vitest unit tests.
- **`306d335`** — Phase 3 security & reliability hardening: strict `rpt_` regex validation, `256 KB` payload cap (`413`), email HTML escaping, email lowercasing in router, deny-all RLS policy on `public.reports`, `docs/DEPLOYMENT_AND_SETUP.md`, and 8 pytest security/email/reliability tests.
- **`8c4de3a`** — Phase 4 documentation pass: completed all 13 root docs, honest audit updates, and 51-test inventory.

**Learned:** Deterministic `Decimal` arithmetic helps avoid floating-point errors in financial calculations. Strict input validation and server-side security boundaries (`rpt_` format checks, body size caps, RLS, and HTML escaping) are essential before exposing persistence and shareable report endpoints.

**Stuck on:** Non-standard Tailwind utility `sm:py-22` caused a CSS issue on `LandingPage` (fixed in `c1d0bf4`). Additional personal blockers: Not recorded.

**Tomorrow:** Prepare backend runtime pinning for Render deployment and continue environment/deployment setup.

## Day 2 — 2026-12-24

**Hours worked:** 2.5 hours

**Shipped today:**
- **`ee74ea7`** — Added `backend/.python-version` pinning Python to `3.12.8` for Render deployment consistency.

**Learned:** Python and runtime versions directly affect reliable cloud deployments; explicitly pinning the version removes ambiguity between local development and hosted build environments.

**Stuck on:** Not recorded.

**Tomorrow:** Verify live frontend-to-backend connectivity, Supabase persistence, and production API routing once deployed.

## Day 3 — 2026-12-25

**Hours worked:** 0 hours — no work

**Shipped today:** None (no work or commits recorded on `2026-12-25`).

**Learned:** Not recorded.

**Stuck on:** Not recorded.

**Tomorrow:** Resume deployment verification, production API routing fixes, shareable report URL hardening, and CI checks.

## Day 4 — 2026-12-26

**Hours worked:** 9 hours

**Shipped today:**
- **`4416b3d`** — Fixed production API base URL fallback to Render (`https://llm-cost-optimizer-api-kagk.onrender.com`) in `frontend/src/lib/api.ts` and added the Vercel preview origin (`https://llm-cost-optimizer-mz9s6cs4d-campus-swap3.vercel.app`) to default `cors_origins` in `backend/app/config.py`.
- **`f226a6b`** — Fixed Vercel-to-Render API routing with an external rewrite (`/api/:path*` → Render backend).
- **`d32acfb`** — Updated public shareable report URL generation to use the stable production domain (`https://llm-cost-optimizer-navy.vercel.app`).
- **`5a35875`** — Normalized Vercel preview share URLs regardless of `ENVIRONMENT` so generated share links do not point to preview deployments.
- **`7572c0b`** — Reset calculator state cleanly (inputs, AI notes, results, validation errors) when clicking "Run Your Own Audit" on a public report.
- **`4f706ad`** — Added ESLint (frontend) and Ruff (backend) linting checks to `.github/workflows/ci.yml`, added `backend/pyproject.toml` and `frontend/eslint.config.js`, switched CI to `python-version-file: "backend/.python-version"`, split TypeScript typechecking into a dedicated CI step, and fixed all lint errors.
- **`232448e`** — Pinned the CI backend runner to `ubuntu-24.04` (keeping Python `3.12.8`), upgraded GitHub Actions (`checkout`, `setup-python`, `setup-node`) to Node 24-compatible `@v6`, and eliminated both React Fast Refresh warnings by moving shared exports to `useApp.ts` and `workloadValidation.ts`.
- Verified local backend checks (Ruff + 35 pytest tests passed), frontend checks (ESLint 0 errors/0 warnings, TypeScript `tsc --noEmit`, 18 Vitest tests, Vite production build), and tested deployed application features (user-confirmed).
- **`d5f4c9a`** — Finalized assignment documentation (`ARCHITECTURE.md`, `BUILD_LOG.md`, `README.md`, `RETRO.md`, `TESTS.md`) and aligned `backend/render.yaml` `PYTHON_VERSION` to `3.12.8` to match `backend/.python-version` and CI.
- **`ed31c28`** — Added 3 genuine production screenshots (`docs/screenshots/landing.png`, `docs/screenshots/calculator.png` with non-zero sample inputs, `docs/screenshots/results.png`) and embedded them in `README.md`.
- **`674743b`** — Added the YouTube demo video link (`https://youtu.be/5X6pchs-RIw`) to `README.md`.
- **`57ee2f5`** — Optimized Google Fonts (`Inter` and `JetBrains Mono`) in `frontend/index.html` to load asynchronously via `rel="preload" as="style"` + `onload` with a `<noscript>` fallback.
- **`4b1c409`** — Added the verified mobile Lighthouse audit screenshot (`docs/screenshots/lighthouse-mobile.png`: Performance `95`, Accessibility `100`, Best Practices `100`, SEO `92`).
- Confirmed live `Meterline CI` green (`completed` / `success`) via GitHub Actions API on `4b1c409` ([Run #51980832534](https://github.com/ragapriya-dev/Llm-cost-optimizer/actions/runs/51980832534)) and the 4 preceding commits.
- **`0ce1011`** — `docs: update final build log and Lighthouse metrics` (updated `BUILD_LOG.md` with Day 4 commits and updated `METRICS.md` with verified mobile Lighthouse scores).
- **`014de25`** — `docs: document three customer interviews` (recorded 3 genuine human interviews in `CUSTOMER_CONVERSATIONS.md` with verbatim quotes, free-tier vs. paid API experience, and explicit `Not recorded`/`Unverified` metadata limitations; AI feedback excluded).
- **`b1c2fe2`** — `fix(ai-intake): use max_completion_tokens and log upstream HTTP status safely` (replaced `max_tokens: 1200` with `max_completion_tokens: 1200`, omitted `temperature: 0` for `gpt-6-luna` compatibility, added secret-free `HTTPStatusError` logging, and added 2 pytest tests → **37 backend / 55 total tests**).
- Verified live production state (`2026-12-27 00:14 +0530`): frontend HTTP `200`, Render `/api/health` reports `environment: "production"`, `supabase_configured: true` (`supabase_rpc`), `ai_intake_configured: true`, `email_configured: true`, live `POST /api/intake` returned `success: true` on `gpt-6-luna` (with all 8 inferred fields flagged), and `Meterline CI` passed on `b1c2fe2` ([Run #51989377101](https://github.com/ragapriya-dev/Llm-cost-optimizer/actions/runs/51989377101)) as well as `014de25` and `0ce1011`.

**Learned:**
- Frontend and backend production deployments need correct API base URLs and proxy/routing configuration so requests reach the backend instead of hitting the frontend host.
- Public share URLs must use stable production domains and handle preview environments consistently.
- CI runner OS images and Python version pinning affect build reliability (`ubuntu-24.04` for Python `3.12.8`).
- Automated linting (ESLint/Ruff), TypeScript type checking, and unit/integration tests help catch regressions early.
- Loading external Google Fonts asynchronously via `rel="preload" as="style"` removes a render-blocking stylesheet from the critical rendering path while preserving typography and fallbacks.

**Stuck on:**
- Production API routing and environment configuration causing frontend requests to misroute before the Vercel external rewrite fix (`4416b3d`, `f226a6b`).
- Public share URL normalization: `d32acfb` gated normalization behind `ENVIRONMENT == "production"`, allowing preview URLs to leak in `development`; `5a35875` fixed normalization regardless of `ENVIRONMENT`.
- Calculator state reset leaving previous report inputs populated before `7572c0b`.
- GitHub Actions CI runner compatibility with Python `3.12.8` and Node 20 deprecation warnings (`232448e`).
- Automated browser screenshot capture was blocked because Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable; screenshots were captured manually and renamed from timestamp / double-extension (`calculator.png.png`) filenames before committing.

**Tomorrow:** Pending — remaining open items are confirming live Resend inbox delivery (`email_status: "sent"`) and `public.leads` insertion end-to-end, unverified interview metadata (`CUSTOMER_CONVERSATIONS.md`), and genuine commit activity on additional days toward the 5-day goal.

## Day 5 — Pending (date not yet confirmed)

**Hours worked:** Pending

**Shipped today:** Pending — no committed work recorded yet.

**Learned:** Not recorded.

**Stuck on:** Not recorded.

**Tomorrow:** Pending.

## Day 6 — Pending (date not yet confirmed)

**Hours worked:** Pending

**Shipped today:** Pending — no committed work recorded yet.

**Learned:** Not recorded.

**Stuck on:** Not recorded.

**Tomorrow:** Pending.
