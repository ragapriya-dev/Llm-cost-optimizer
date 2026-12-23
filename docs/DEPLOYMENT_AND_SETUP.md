# Deployment & External Services Setup — Meterline

No real credentials, API keys, or environment files are committed to this repository. Follow the steps below to enable live persistence, transactional email, AI intake, and cloud deployment.

---

## 1. Supabase PostgreSQL Setup

1. Create a new project in [Supabase](https://supabase.com/).
2. Navigate to **SQL Editor → New Query**.
3. Paste and run the full contents of [`backend/migrations/001_initial_schema.sql`](../backend/migrations/001_initial_schema.sql).
   - Creates `public.reports`, `public.leads`, `public.price_alerts`, and `public.llm_daily_spend`.
   - Enables **Row Level Security (RLS)** on all 4 tables with explicit deny-all policies for anonymous/authenticated clients (only the server-side `service_role` key can access tables via FastAPI).
   - Creates atomic PL/pgSQL RPC functions `reserve_llm_spend` and `reconcile_llm_spend` using `FOR UPDATE` row locks so concurrent requests cannot bypass the daily **$5.00** LLM spending cap.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` (**backend ONLY — never put this in `frontend/`!**)

---

## 2. Resend Transactional Email Setup

1. Create an account at [Resend](https://resend.com/).
2. Verify your sending domain (e.g. `meterline.yourdomain.com`) with DNS records (SPF/DKIM) in Resend.
3. Generate an API key with sending permissions.
4. Configure in `backend/.env` (or Render environment variables):
   - `RESEND_API_KEY=<your-resend-key>`
   - `RESEND_FROM_EMAIL=Meterline Reports <reports@meterline.yourdomain.com>`

*Behavior when unconfigured:* `POST /api/leads` still saves the report and lead to Supabase (when Supabase is configured) and explicitly returns `email_sent: false, email_status: "not_configured"` so the UI displays the shareable link directly without pretending an email was sent.

---

## 3. Server-Side AI Intake Setup (Optional)

Manual calculation and the deterministic cost engine work **100% without any LLM API key**. To enable `/intake`:

```env
AI_PROVIDER=openai_compatible   # or: anthropic
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-6-luna
AI_API_KEY=<your-server-side-key>
AI_TIMEOUT_SECONDS=20
AI_MAX_INPUT_CHARS=2000
AI_DAILY_SPEND_CAP_USD=5.00
AI_ESTIMATED_MAX_REQUEST_COST_USD=0.10
```

Security & cost controls enforced automatically:
- Strict Pydantic JSON output validation & catalog check (hallucinated models rejected).
- Per-IP sliding-window rate limits (`RATE_LIMIT_AI_PER_MINUTE=10`, `RATE_LIMIT_AI_PER_DAY=40`).
- Atomic daily spending cap reservation (`reserve_llm_spend`) — fails closed on DB error.
- Timeouts/failures fall back gracefully to the manual workload builder.

---

## 4. Deploying Backend to Render

1. Connect this Git repository in [Render](https://render.com/).
2. Render detects [`backend/render.yaml`](../backend/render.yaml) (`rootDir: backend`, `healthCheckPath: /api/health`).
3. Populate every `sync: false` environment variable:
   - `FRONTEND_URL` — your Vercel frontend URL (e.g., `https://your-app.vercel.app`)
   - `PUBLIC_API_URL` — your Render backend URL (e.g., `https://meterline-api.onrender.com`)
   - `CORS_ORIGINS` — comma-separated allowed frontend origin(s)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
   - `AI_API_KEY` (optional)
4. Verify `TRUST_PROXY=true` so per-IP rate limiting reads `X-Forwarded-For` cleanly behind Render's proxy.

---

## 5. Deploying Frontend to Vercel

1. Import the Git repository in [Vercel](https://vercel.com/) with **Root Directory** set to `frontend`.
2. [`frontend/vercel.json`](../frontend/vercel.json) configures SPA rewrites and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
3. Set frontend environment variables (no secrets!):
   - `VITE_API_BASE_URL` — your Render backend URL
   - `VITE_PUBLIC_SITE_URL` — your Vercel frontend URL

---

## 6. Social Preview URLs (Open Graph & Twitter/X Cards)

- Share links sent to social crawlers can point to:
  `{PUBLIC_API_URL}/share/{report_id}`
  which serves SSR HTML with dynamic `og:title`, `og:description`, `og:image`, and `twitter:card=summary_large_image` tags referencing `{PUBLIC_API_URL}/api/reports/{report_id}/og.png` (1200×630 Pillow-rendered PNG, strictly PII-free), then redirects browsers directly to `{FRONTEND_URL}/report/{report_id}`.
