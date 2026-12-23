# Automated Tests — Meterline LLM Cost Optimizer

Meterline includes **26 automated tests** (21 backend Pytest + 5 frontend Vitest/React Testing Library tests), exceeding the required minimum of 8.

## How to Run

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend (`vitest` + React Testing Library)
```powershell
cd frontend
npm test
```

---

## Test Inventory

### [`backend/tests/test_cost_engine.py`](backend/tests/test_cost_engine.py) (13 tests)

| Test Name | What It Covers |
| --- | --- |
| `test_1_current_cost_calculation_exact_decimal` | Exact baseline `Decimal` math against official GPT-6.3 Astra list rates ($8/$40 per 1M). |
| `test_2_model_downgrade_savings` | Selects lowest-cost model satisfying task-type quality bar and records exact downgrade saving. |
| `test_3_prompt_caching_savings_with_prefix_minimum` | Applies caching above 1,024-token prefix minimum with write multiplier; blocks discount below minimum. |
| `test_4_batch_savings_applies_only_to_eligible_share` | Verifies 50% batch discount applies strictly to eligible fraction; verifies DeepSeek returns `$0` (no Batch API). |
| `test_5_routing_savings_disclosed_and_disabled_for_frontier_code` | Verifies 30% conservative routing on frontier chat and disabled routing on frontier code generation. |
| `test_6_no_double_counting_across_levers` | Proves `sum(levers) == current - optimized` and verifies caching is NOT computed on replaced frontier model. |
| `test_groq_non_stacking_batch_and_cache` | Proves Groq picks strictly ONE lever (never both) when Batch and Caching cannot stack. |
| `test_edge_case_zero_requests` | Zero monthly requests return exact `$0.00` cost and `0%` savings. |
| `test_edge_case_negative_tokens_rejected` | Rejects negative input tokens, output tokens, and request volumes via Pydantic. |
| `test_edge_case_missing_model_pricing_never_zero` | `deepseek-reasoner` (unavailable pricing) returns `None`, never `$0`, and disables low-savings CTA. |
| `test_long_context_multiplier_applied` | Applies OpenAI `>272K` input token multiplier (`2x` input, `1.5x` output). |
| `test_multiple_workloads_and_meterline_cta_threshold` | Aggregates multi-workload portfolio and triggers `show_meterline_cta` above `$1,000/mo`. |
| `test_low_savings_honest_alert_cta` | Already-efficient workload shows `<$50/mo` savings honestly and triggers `show_low_savings_alert_cta`. |

### [`backend/tests/test_ai_and_api.py`](backend/tests/test_ai_and_api.py) (8 tests)

| Test Name | What It Covers |
| --- | --- |
| `test_7_valid_ai_structured_json_acceptance` | Accepts valid raw and markdown-fenced structured JSON preserving `inferred_fields`. |
| `test_8_invalid_ai_structured_json_rejection` | Rejects malformed JSON, missing fields, hallucinated model IDs (`gpt-99-imaginary`), and empty output. |
| `test_ai_intake_timeout_graceful_fallback` | Simulated `httpx.ReadTimeout` returns `fallback_to_manual: True` and releases spend reservation. |
| `test_ai_intake_without_key_falls_back_gracefully` | Missing `AI_API_KEY` fails safely to manual mode without crashing. |
| `test_concurrent_daily_spend_cap_cannot_be_bypassed` | Fires 50 concurrent threads (`ThreadPoolExecutor`) against a `$1.00` cap (`$0.10`/req) — proves **exactly 10** succeed and 40 are blocked. |
| `test_public_report_strips_pii_and_renders_valid_og_png` | Asserts zero PII keys (`email`, `company_name`, `role`, `monthly_spend_band`) and verifies valid PNG magic bytes from Pillow OG renderer. |
| `test_api_endpoints_health_catalog_optimize_and_unconfigured_supabase` | Exercises `/api/health`, `/api/catalog` (all 6 providers), `/api/optimize`, `422` validation, and honest `503` when Supabase is unconfigured. |
| `test_rate_limiter_blocks_excess_requests` | Verifies sliding-window per-IP rate limiting blocks excess requests without affecting other IPs. |

### [`frontend/src/__tests__/meterline.test.tsx`](frontend/src/__tests__/meterline.test.tsx) (5 tests)

| Test Name | What It Covers |
| --- | --- |
| `validates negative tokens and out-of-range percentages` | Verifies client-side form validation catches negative requests/tokens and >100% / <0% fields. |
| `adds/removes workloads and persists draft across remount via localStorage` | Verifies adding a workload persists immediately to `localStorage`. |
| `displays AI inferred badges on Review page before calculation` | Verifies amber `Inferred` count banner and extraction note appear before user confirms calculation. |
| `shows Meterline CTA when savings exceed $1,000/mo and price alert when under $50/mo` | Verifies conditional Results Dashboard states for high-savings vs already-lean stacks. |
| `renders public shareable report without any private lead fields` | Verifies `/report/:id` renders savings/models cleanly without exposing PII. |
