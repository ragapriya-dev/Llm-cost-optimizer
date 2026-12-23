# Unit Economics Model — Meterline

> **Important Disclosure:** Every conversion rate, traffic figure, CAC, and margin figure below is an **illustrative planning assumption** used to reason about business viability. Meterline has **zero live customers or revenue** at this stage; no actual financial results are claimed.

## 1. Free Self-Serve Acquisition Tool Cost Structure

Running the Meterline web optimizer for free visitors is designed to be **near-zero marginal cost**:

| Cost Component | Illustrative Monthly Fixed | Marginal Cost per Audit | Notes |
| --- | ---: | ---: | --- |
| Frontend hosting (Vercel) | \$0–\$20 | ~\$0 | Static SPA bundle (`~124 kB` main JS) |
| Backend hosting (Render) | \$7–\$25 | ~\$0 | Stateless FastAPI `/api/optimize` (CPU-trivial) |
| Database (Supabase Postgres) | \$0–\$25 | <\$0.001 | Compact JSONB reports + leads |
| Transactional email (Resend) | \$0–\$20 | ~\$0.001 | Sent only when user saves a report |
| AI Intake LLM key | \$0 base | Hard-capped at **\$5.00/day** (max **\$150/mo**) | Concurrency-safe atomic cap; manual mode costs \$0 |

**Worst-case AI abuse ceiling:** Because `spend_guard.py` enforces a hard atomic cap of `\$5.00/day` (`reserve_llm_spend`), monthly LLM API exposure **cannot exceed \$150/month**, even under viral traffic or bot bursts.

## 2. Target Funnel Assumptions (Illustrative per 1,000 Unique Visitors)

| Stage | Assumed Conversion | Count | Formula / Basis |
| --- | ---: | ---: | --- |
| Unique landing visitors | 100% | 1,000 | Baseline cohort |
| Start workload analysis (`/analyze` → `/calculator` or `/intake`) | 25% | 250 | No login wall |
| Complete calculation (`/results`) | 55% of starters | 138 | Draft persistence reduces drop-off |
| Qualify for Meterline CTA (`>\$1,000/mo` savings) | 30% of completed | 41 | Mid-spend SaaS teams |
| Submit lead email (save/share report) | 22% of qualified + 10% others | ~19 | 9 high-savings + ~10 mid/alert leads |
| Close to Meterline committed-capacity contract | 8% of high-savings leads | ~0.7 | ~0.07% visitor-to-customer |

At an illustrative **\$150/mo** worst-case AI intake spend plus **\$70/mo** infra (**\$220/mo total operating cost**), **1,000 visitors/month** costs roughly **\$11.50 per lead** or **\$315 per closed account** (excluding founder time and paid acquisition).

## 3. Illustrative Customer Unit Economics (Per Signed Account)

Assume a signed Series A SaaS customer with **\$10,000/month** in *optimized* list-price LLM spend:

- **Customer bill with Meterline (flat 20% off list):** \$8,000/month (**\$96,000/year** revenue to customer savings = \$24,000/yr saved)
- **Illustrative wholesale/committed cost basis (hypothesis: 30% discount from provider volume commitments):** \$7,000/month
- **Gross profit per customer:** \$8,000 − \$7,000 = **\$1,000/month** (**12.5% gross margin** on pass-through bill; **\$12,000/year** gross profit)
- **Note on margin sensitivity:** If wholesale discount is only 25% instead of 30%, gross margin compresses to **6.25%** (\$500/mo). If Meterline cannot beat 20% wholesale at early scale, the committed-capacity model loses money—meaning Meterline would need to pivot to a pure SaaS FinOps subscription (e.g., \$299–\$999/mo platform fee at ~85% software gross margin) or charge a % of verified savings.

## 4. LTV & Payback (Illustrative Sensitivity)

Using the **12.5% pass-through margin** scenario (\$1,000/mo gross profit) and **3% monthly logo churn** (~33-month average lifetime):
- **Illustrative LTV (gross profit):** `\$1,000 × 33 = \$33,000`
- **Target CAC ceiling (3:1 LTV:CAC):** `< \$11,000`
- **Blended payback at \$315 organic/PLG CAC:** `< 1 month` (or `~4–6 months` if paid outbound pushes CAC to \$4,000–\$6,000)

## 5. Bottom Line

The free calculator has extraordinarily asymmetric downside (hard-capped at \$150/mo AI exposure). The **real business viability gate** is proving via customer conversations and provider negotiations that Meterline can consistently procure **≥25–30%** wholesale margin or capture value via software/FinOps subscriptions.
