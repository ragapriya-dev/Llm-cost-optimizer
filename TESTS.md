# Automated Tests — Meterline LLM Cost Optimizer

Meterline includes **55 automated tests** (**37 backend Pytest** + **18 frontend Vitest/React Testing Library**), exceeding the required minimum of 8 (including 13 backend + 9 frontend cost-engine tests covering non-double-counting, 1 frontend workload-validation test, and 6 AI-intake validation/payload/fallback tests).

## How to Run

### Backend (`pytest` + `ruff`)

**Windows (PowerShell):**
```powershell
cd backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\pytest.exe tests app/tests -v
```

**macOS / Linux (bash/zsh):**
```bash
cd backend
ruff check app tests
pytest tests app/tests -v
```

### Frontend (`eslint` + `tsc` + `vitest` + `vite build`)

**Windows (PowerShell) and macOS / Linux (bash/zsh):**
```bash
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```

All commands above match `.github/workflows/ci.yml`.

---

## Backend Test Inventory (37 tests)

### [`backend/tests/test_cost_engine.py`](backend/tests/test_cost_engine.py) (13 tests)
- `test_1_current_cost_calculation_exact_decimal`
- `test_2_model_downgrade_savings`
- `test_3_prompt_caching_savings_with_prefix_minimum`
- `test_4_batch_savings_applies_only_to_eligible_share`
- `test_5_routing_savings_disclosed_and_disabled_for_frontier_code`
- `test_6_no_double_counting_across_levers`
- `test_groq_non_stacking_batch_and_cache`
- `test_edge_case_zero_requests`
- `test_edge_case_negative_tokens_rejected`
- `test_edge_case_missing_model_pricing_never_zero`
- `test_long_context_multiplier_applied`
- `test_multiple_workloads_and_meterline_cta_threshold`
- `test_low_savings_honest_alert_cta`

### [`backend/tests/test_ai_and_api.py`](backend/tests/test_ai_and_api.py) (10 tests)
- `test_7_valid_ai_structured_json_acceptance`
- `test_8_invalid_ai_structured_json_rejection`
- `test_ai_intake_timeout_graceful_fallback`
- `test_ai_intake_without_key_falls_back_gracefully`
- `test_concurrent_daily_spend_cap_cannot_be_bypassed` (50 concurrent threads vs `$1.00` cap)
- `test_public_report_strips_pii_and_renders_valid_og_png`
- `test_api_endpoints_health_catalog_optimize_and_unconfigured_supabase`
- `test_rate_limiter_blocks_excess_requests`
- `test_ai_intake_openai_payload_uses_max_completion_tokens`
- `test_ai_intake_http_status_error_logs_safely_without_secrets`

### [`backend/tests/test_phase3_security.py`](backend/tests/test_phase3_security.py) (9 tests)
- `test_malformed_report_ids_rejected_with_404`
- `test_oversized_request_body_rejected_with_413`
- `test_lead_capture_recomputes_server_side_and_strips_pii_from_public_report`
- `test_honeypot_blocks_spam_on_leads_and_alerts`
- `test_database_failure_returns_honest_502_envelope`
- `test_missing_report_returns_404`
- `test_resend_email_service_handles_unconfigured_sent_and_failure`
- `test_invalid_email_rejected_by_server`
- `test_share_url_uses_stable_production_domain`

### [`backend/app/tests/test_health.py`](backend/app/tests/test_health.py) (5 tests)
- `test_health_endpoint_returns_ok_and_metadata`
- `test_standardized_404_error_envelope`
- `test_standardized_422_validation_error_envelope`
- `test_security_headers_present`
- `test_cors_allows_configured_local_origin`

---

## Frontend Test Inventory (18 tests)

### [`frontend/src/__tests__/costEngine.test.ts`](frontend/src/__tests__/costEngine.test.ts) (10 tests)
- `calculates exact current monthly cost from official rates`
- `calculates model downgrade savings respecting quality tier`
- `applies prompt caching only when prefix clears provider minimum tokens`
- `applies batch discounts strictly to eligible share and returns $0 when unavailable`
- `applies conservative routing for chat and disables it for frontier code generation`
- `never double-counts optimization levers and keeps Meterline 20% separate`
- `selects only ONE lever on non-stacking Groq models`
- `applies long-context multipliers and handles unavailable pricing as null`
- `handles empty workload list and zero usage safely`
- `validates empty labels, negative/fractional/huge inputs, and context overflow`

### [`frontend/src/__tests__/landing.test.tsx`](frontend/src/__tests__/landing.test.tsx) (2 tests)
- `renders hero headline, illustrative preview label, and core sections`
- `navigates from landing page CTA to /analyze`

### [`frontend/src/__tests__/meterline.test.tsx`](frontend/src/__tests__/meterline.test.tsx) (6 tests)
- `validates negative tokens and out-of-range percentages`
- `adds/removes workloads and persists draft across remount via localStorage`
- `displays AI inferred badges on Review page before calculation`
- `shows Meterline CTA when savings exceed $1,000/mo and price alert when under $50/mo`
- `renders public shareable report without any private lead fields`
- `clears previous draft, AI notes, and results when clicking Run Your Own Audit`
