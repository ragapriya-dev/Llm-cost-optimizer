# Metrics & Instrumentation Plan — Meterline

> **Status:** Tracking specification only. No production analytics SDK or live user telemetry is currently active; zero live metric values are fabricated here.

## 1. North Star Metric
**Monthly verified optimization reports shared or acted on (`report_shared_or_saved`)** — captures both genuine perceived usefulness (worth sharing with a teammate/CFO) and top-of-funnel acquisition potential.

## 2. Activation & Conversion Funnel
| Event | Definition | Target Hypothesis |
| --- | --- | --- |
| `landing_view` | Unique visit to `/` | Baseline |
| `analysis_started` | User enters `/calculator` or `/intake` | `≥ 25%` of landing visits |
| `intake_extracted` / `intake_fallback` | AI intake success vs. fallback rate | Fallback `< 10%` when key configured |
| `calculation_completed` | User explicitly confirms `/review` and views `/results` | `≥ 55%` of starters |
| `lead_saved` | Successful `POST /api/leads` returning report ID | `≥ 15%` of completed reports |
| `alert_subscribed` | Low-savings (`<\$50/mo`) user signs up on `/alerts` | `≥ 10%` of lean stacks |
| `report_viewed_public` | External click to `/report/:id` or `/share/:id` | Viral multiplier signal |

## 3. Trust & Cost-Engine Quality Metrics
- **Zero-double-count invariant:** `sum(levers) == current - optimized` across 100% of automated test cases.
- **Pricing freshness SLA:** Days since `VERIFICATION_DATE` (`2026-12-23`) — target `≤ 30 days`.
- **Inferred field edit rate:** `%` of AI-extracted fields modified during `/review` (high edit rate flags prompt tuning needs).

## 4. Operational, Security & Cost Guardrails
- **AI daily spend ratio:** `(spent_usd + reserved_usd) / cap_usd` reported via `/api/health` → MUST never exceed `1.0` (`\$5.00/day`).
- **Rate-limit rejection count:** HTTP `429` responses per endpoint (`ai_min`, `ai_day`, `leads`, `reports`, `alerts`).
- **Email delivery status breakdown:** Ratio of `sent` vs `not_configured` vs `failed` stored in `leads.email_status`.
- **Public privacy check:** 0 instances of `email`, `company_name`, `role`, or `monthly_spend_band` in `public_snapshot` or OG PNG bytes.

## 5. Performance Results (Mobile Lighthouse)
Measured on the live production URL (`https://llm-cost-optimizer-navy.vercel.app/`), documented in [`docs/screenshots/lighthouse-mobile.png`](docs/screenshots/lighthouse-mobile.png):

- **Performance:** `95` *(target `≥ 85` — **PASS**)*
- **Accessibility:** `100` *(target `≥ 90` — **PASS**)*
- **Best Practices:** `100` *(target `≥ 90` — **PASS**)*
- **SEO:** `92`
