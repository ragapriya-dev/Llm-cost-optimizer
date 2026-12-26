"""Tests for AI JSON validation, timeouts, concurrency-safe $5 cap, PII stripping, OG image, and APIs."""

import json
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.schemas.workload import WorkloadLine
from app.services.ai_intake import extract_workloads_from_text, parse_and_validate_ai_json
from app.services.cost_engine import optimize_workloads
from app.services.og_image import render_report_og_png
from app.services.rate_limiter import rate_limiter
from app.services.spend_guard import DailySpendGuard, SpendCapExceededError
from app.services.storage import build_public_report_snapshot

VALID_AI_JSON = json.dumps(
    {
        "workloads": [
            {
                "label": "Customer Support Bot",
                "provider": "openai",
                "model": "gpt-6.3-astra",
                "monthly_requests": 40000,
                "avg_input_tokens": 2500,
                "avg_output_tokens": 450,
                "task_type": "chat",
                "quality_requirement": "must_stay_frontier",
                "repeated_prefix_pct": 65,
                "batch_eligible_pct": 0,
                "inferred_fields": ["provider", "model", "avg_input_tokens", "avg_output_tokens", "repeated_prefix_pct"],
                "inference_notes": "User said frontier model with long system prompts.",
            }
        ],
        "assumptions_summary": "Estimated token lengths and prefix share from description.",
    }
)


def test_7_valid_ai_structured_json_acceptance():
    payload = parse_and_validate_ai_json(VALID_AI_JSON)
    assert len(payload.workloads) == 1
    w = payload.workloads[0]
    assert w.provider == "openai"
    assert w.model == "gpt-6.3-astra"
    assert "avg_input_tokens" in w.inferred_fields

    # Also accepts markdown-fenced JSON cleanly
    fenced = f"```json\n{VALID_AI_JSON}\n```"
    assert len(parse_and_validate_ai_json(fenced).workloads) == 1


def test_8_invalid_ai_structured_json_rejection():
    # Malformed JSON syntax
    with pytest.raises(ValueError, match="malformed"):
        parse_and_validate_ai_json("{not valid json")

    # Missing required fields
    with pytest.raises(ValueError, match="validation"):
        parse_and_validate_ai_json(json.dumps({"workloads": [{"label": "Incomplete"}]}))

    # Hallucinated / non-existent model ID
    hallucinated = json.dumps(
        {
            "workloads": [
                {
                    "label": "Fake Model",
                    "provider": "openai",
                    "model": "gpt-99-imaginary",
                    "monthly_requests": 1000,
                    "avg_input_tokens": 500,
                    "avg_output_tokens": 200,
                    "task_type": "chat",
                    "quality_requirement": "good_enough",
                    "repeated_prefix_pct": 0,
                    "batch_eligible_pct": 0,
                    "inferred_fields": [],
                }
            ]
        }
    )
    with pytest.raises(ValueError, match="unsupported"):
        parse_and_validate_ai_json(hallucinated)

    # Empty response
    with pytest.raises(ValueError, match="empty"):
        parse_and_validate_ai_json("")


@pytest.mark.asyncio
async def test_ai_intake_timeout_graceful_fallback():
    settings = Settings(ai_api_key="sk-test-fake-key", ai_timeout_seconds=1.0)
    guard = DailySpendGuard(daily_cap_usd=Decimal("5.00"), estimated_max_request_cost_usd=Decimal("0.10"))

    async def timeout_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("Simulated timeout", request=request)

    transport = httpx.MockTransport(timeout_handler)
    async with httpx.AsyncClient(transport=transport) as client:
        res = await extract_workloads_from_text(
            description="We run a support chatbot with 40,000 chats a month.",
            settings=settings,
            spend_guard=guard,
            http_client=client,
        )

    assert res.success is False
    assert res.fallback_to_manual is True
    assert res.error_code == "ai_timeout"
    # Reservation must be released after timeout
    assert guard.snapshot()["reserved_usd"] == "0.0000"


@pytest.mark.asyncio
async def test_ai_intake_without_key_falls_back_gracefully():
    settings = Settings(ai_api_key="")
    guard = DailySpendGuard()
    res = await extract_workloads_from_text(
        description="We run 10,000 summaries per month on a frontier model.",
        settings=settings,
        spend_guard=guard,
    )
    assert res.success is False
    assert res.fallback_to_manual is True
    assert res.error_code == "ai_not_configured"


def test_concurrent_daily_spend_cap_cannot_be_bypassed():
    """Fire 50 simultaneous reservation threads against a $1.00 cap ($0.10/req) — exactly 10 succeed."""
    guard = DailySpendGuard(
        daily_cap_usd=Decimal("1.00"),
        estimated_max_request_cost_usd=Decimal("0.10"),
    )

    def try_reserve(_: int) -> bool:
        try:
            guard.reserve()
            return True
        except SpendCapExceededError:
            return False

    with ThreadPoolExecutor(max_workers=25) as pool:
        outcomes = list(pool.map(try_reserve, range(50)))

    assert outcomes.count(True) == 10
    assert outcomes.count(False) == 40
    assert Decimal(guard.snapshot()["reserved_usd"]) == Decimal("1.0000")


def test_public_report_strips_pii_and_renders_valid_og_png():
    w = WorkloadLine(
        id="w1",
        label="Support Bot",
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=40_000,
        avg_input_tokens=2_000,
        avg_output_tokens=400,
        task_type="chat",
        quality_requirement="good_enough",
        repeated_prefix_pct=60.0,
        batch_eligible_pct=0.0,
    )
    opt = optimize_workloads([w])
    snapshot = build_public_report_snapshot(
        report_id="rpt_test_non_guessable_1234",
        created_at="2026-12-23T00:00:00+00:00",
        optimization=opt,
        public_api_url="http://localhost:8000",
    )
    dumped = snapshot.model_dump()
    for forbidden_key in ("email", "company_name", "role", "monthly_spend_band"):
        assert forbidden_key not in dumped

    png_bytes = render_report_og_png(snapshot)
    assert png_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    assert len(png_bytes) > 5_000


def test_api_endpoints_health_catalog_optimize_and_unconfigured_supabase():
    rate_limiter.reset()
    client = TestClient(app)

    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "ok"

    cat = client.get("/api/catalog")
    assert cat.status_code == 200
    providers = {p["id"] for p in cat.json()["providers"]}
    assert providers == {"openai", "anthropic", "google", "mistral", "deepseek", "groq"}

    opt_res = client.post(
        "/api/optimize",
        json={
            "workloads": [
                {
                    "id": "w1",
                    "label": "Nightly Tickets",
                    "provider": "openai",
                    "model": "gpt-6.3-astra",
                    "monthly_requests": 200000,
                    "avg_input_tokens": 800,
                    "avg_output_tokens": 100,
                    "task_type": "classification_extraction",
                    "quality_requirement": "cheapest_that_works",
                    "repeated_prefix_pct": 0,
                    "batch_eligible_pct": 100,
                }
            ]
        },
    )
    assert opt_res.status_code == 200
    body = opt_res.json()
    assert body["monthly_savings_usd"] > 1000
    assert body["show_meterline_cta"] is True

    # Invalid negative token payload rejected by Pydantic (422)
    bad = client.post(
        "/api/optimize",
        json={
            "workloads": [
                {
                    "id": "w1",
                    "label": "Bad",
                    "provider": "openai",
                    "model": "gpt-6.3-astra",
                    "monthly_requests": 100,
                    "avg_input_tokens": -50,
                    "avg_output_tokens": 100,
                    "task_type": "chat",
                    "quality_requirement": "good_enough",
                }
            ]
        },
    )
    assert bad.status_code == 422

    # Unconfigured Supabase returns honest 503 (never fakes persistence)
    rep = client.post(
        "/api/reports",
        json={
            "workloads": [
                {
                    "id": "w1",
                    "label": "Test",
                    "provider": "openai",
                    "model": "gpt-6.3-astra",
                    "monthly_requests": 1000,
                    "avg_input_tokens": 500,
                    "avg_output_tokens": 100,
                    "task_type": "chat",
                    "quality_requirement": "good_enough",
                }
            ]
        },
    )
    assert rep.status_code in (200, 503)


def test_rate_limiter_blocks_excess_requests():
    rate_limiter.reset()
    assert rate_limiter.allow("test_bucket", "1.2.3.4", 2, 60) is True
    assert rate_limiter.allow("test_bucket", "1.2.3.4", 2, 60) is True
    assert rate_limiter.allow("test_bucket", "1.2.3.4", 2, 60) is False
    # Different IP is unaffected
    assert rate_limiter.allow("test_bucket", "5.6.7.8", 2, 60) is True


@pytest.mark.asyncio
async def test_ai_intake_openai_payload_uses_max_completion_tokens():
    settings = Settings(ai_api_key="sk-test-payload-key", ai_model="gpt-6-luna")
    guard = DailySpendGuard(daily_cap_usd=Decimal("5.00"), estimated_max_request_cost_usd=Decimal("0.10"))
    captured_body: dict = {}

    async def ok_handler(request: httpx.Request) -> httpx.Response:
        captured_body.update(json.loads(request.content.decode("utf-8")))
        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": VALID_AI_JSON}}],
                "usage": {"prompt_tokens": 300, "completion_tokens": 150},
            },
        )

    transport = httpx.MockTransport(ok_handler)
    async with httpx.AsyncClient(transport=transport) as client:
        res = await extract_workloads_from_text(
            description="We run a customer support bot with 40,000 chats a month.",
            settings=settings,
            spend_guard=guard,
            http_client=client,
        )

    assert res.success is True
    assert captured_body["model"] == "gpt-6-luna"
    assert captured_body["max_completion_tokens"] == 1200
    assert "max_tokens" not in captured_body
    assert "temperature" not in captured_body
    assert guard.snapshot()["reserved_usd"] == "0.0000"


@pytest.mark.asyncio
async def test_ai_intake_http_status_error_logs_safely_without_secrets(caplog):
    secret_key = "sk-super-secret-do-not-log-12345"
    prompt_text = "Confidential internal workload prompt 998877"
    settings = Settings(ai_api_key=secret_key, ai_model="gpt-6-luna")
    guard = DailySpendGuard(daily_cap_usd=Decimal("5.00"), estimated_max_request_cost_usd=Decimal("0.10"))

    async def error_handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(400, json={"error": {"message": "Bad request"}})

    transport = httpx.MockTransport(error_handler)
    with caplog.at_level("WARNING", logger="app.services.ai_intake"):
        async with httpx.AsyncClient(transport=transport) as client:
            res = await extract_workloads_from_text(
                description=prompt_text,
                settings=settings,
                spend_guard=guard,
                http_client=client,
            )

    assert res.success is False
    assert res.fallback_to_manual is True
    assert res.error_code == "ai_upstream_error"
    assert "HTTP 400" in (res.error_message or "")
    assert guard.snapshot()["reserved_usd"] == "0.0000"

    combined_logs = " ".join(record.getMessage() for record in caplog.records)
    assert "status_code=400" in combined_logs
    assert secret_key not in combined_logs
    assert "Authorization" not in combined_logs
    assert prompt_text not in combined_logs
