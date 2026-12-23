# Automated Tests — Meterline LLM Cost Optimizer

Meterline includes **51 automated tests** (**34 backend Pytest** + **17 frontend Vitest/React Testing Library**), exceeding the required minimum of 8 (including 23 cost-engine tests and 4+ AI validation/fallback tests).

## How to Run

### Backend (`pytest`)
```powershell
cd backend
.\.venv\Scripts\pytest.exe tests app/tests -v
```

### Frontend (`vitest` + React Testing Library)
```powershell
cd frontend
npm test
npm run build
```

---

## Backend Test Inventory (34 tests)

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

### [`backend/tests/test_ai_and_api.py`](backend/tests/test_ai_and_api.py) (8 tests)
- `test_7_valid_ai_structured_json_acceptance`
- `test_8_invalid_ai_structured_json_rejection`
- `test_ai_intake_timeout_graceful_fallback`
- `test_ai_intake_without_key_falls_back_gracefully`
- `test_concurrent_daily_spend_cap_cannot_be_bypassed` (50 concurrent threads vs `$1.00` cap)
- `test_public_report_strips_pii_and_renders_valid_og_png`
- `test_api_endpoints_health_catalog_optimize_and_unconfigured_supabase`
- `test_rate_limiter_blocks_excess_requests`

### [`backend/tests/test_phase3_security.py`](backend/tests/test_phase3_security.py) (8 tests)
- `test_malformed_report_ids_rejected_with_404`
- `test_oversized_request_body_rejected_with_413`
- `test_lead_capture_recomputes_server_side_and_strips_pii_from_public_report`
- `test_honeypot_blocks_spam_on_leads_and_alerts`
- `test_database_failure_returns_honest_502_envelope`
- `test_missing_report_returns_404`
- `test_resend_email_service_handles_unconfigured_sent_and_failure`
- `test_invalid_email_rejected_by_server`

### [`backend/app/tests/test_health.py`](backend/app/tests/test_health.py) (5 tests)
- `test_health_endpoint_returns_ok_and_metadata`
- `test_standardized_404_error_envelope`
- `test_standardized_422_validation_error_envelope`
- `test_security_headers_present`
- `test_cors_allows_configured_local_origin`

---

## Frontend Test Inventory (17 tests)

### [`frontend/src/__tests__/costEngine.test.ts`](frontend/src/__tests__/costEngine.test.ts) (10 tests)
- Exact baseline calculation, model downgrade + top-3 sorting, caching prefix minimums, partial batch + DeepSeek unavailable, routing vs. frontier code gen, non-double-counting + separate 20% Meterline committed capacity, Groq non-stacking, long-context multiplier + unavailable `null` pricing, empty/zero workloads, and strict validation (empty label, negative, fractional, very large caps, context overflow).

### [`frontend/src/__tests__/landing.test.tsx`](frontend/src/__tests__/landing.test.tsx) (2 tests)
- Hero headline, illustrative preview labeling, 4 core benefit headings, and CTA navigation to `/analyze`.

### [`frontend/src/__tests__/meterline.test.tsx`](frontend/src/__tests__/meterline.test.tsx) (5 tests)
- Numeric validation, add/remove + `localStorage` persistence, AI inferred badges on `/review`, high-savings (`>$1,000/mo`) vs. low-savings (`<$50/mo`) Results states, and PII-free `/report/:reportId` rendering.
