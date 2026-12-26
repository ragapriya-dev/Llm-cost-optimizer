"""Phase 3 security, lead capture, Resend email, spend guard, and shareable report tests."""

from datetime import datetime, timezone
import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.routers.api import get_repo
from app.schemas.workload import PublicReportResponse, WorkloadLine
from app.services.cost_engine import optimize_workloads
from app.services.email_service import send_report_email
from app.services.rate_limiter import rate_limiter
from app.services.storage import (
    StorageRequestError,
    build_public_report_snapshot,
)


class _FakeRepo:
    """In-memory test double for SupabaseRepository (never fakes prod behavior)."""

    def __init__(self, fail_with: Exception | None = None) -> None:
        self.reports: dict[str, PublicReportResponse] = {}
        self.leads: list[dict] = []
        self.fail_with = fail_with

    async def save_report(self, optimization) -> PublicReportResponse:
        if self.fail_with:
            raise self.fail_with
        rid = "rpt_ABCDEF1234567890abcd"
        snap = build_public_report_snapshot(
            report_id=rid,
            created_at=datetime.now(timezone.utc).isoformat(),
            optimization=optimization,
            public_api_url="http://localhost:8000",
        )
        self.reports[rid] = snap
        return snap

    async def get_public_report(self, report_id: str) -> PublicReportResponse | None:
        if self.fail_with:
            raise self.fail_with
        return self.reports.get(report_id)

    async def save_lead(self, **kwargs) -> str:
        if self.fail_with:
            raise self.fail_with
        self.leads.append(kwargs)
        return "lead_test_12345"

    async def save_price_alert(self, **kwargs) -> str:
        if self.fail_with:
            raise self.fail_with
        return "alrt_test_12345"


def _sample_workload_dict() -> dict:
    return {
        "id": "w1",
        "label": "Support Bot",
        "provider": "openai",
        "model": "gpt-6.3-astra",
        "monthly_requests": 40_000,
        "avg_input_tokens": 2_000,
        "avg_output_tokens": 400,
        "task_type": "chat",
        "quality_requirement": "good_enough",
        "repeated_prefix_pct": 60,
        "batch_eligible_pct": 0,
    }


def test_malformed_report_ids_rejected_with_404():
    rate_limiter.reset()
    client = TestClient(app)
    for bad_id in ("bad", "rpt_short", "rpt_bad*filter!chars", "rpt_..%2fetc"):
        assert client.get(f"/api/reports/{bad_id}").status_code == 404
        assert client.get(f"/api/reports/{bad_id}/og.png").status_code == 404
        assert client.get(f"/share/{bad_id}").status_code == 404


def test_oversized_request_body_rejected_with_413():
    client = TestClient(app)
    res = client.post(
        "/api/optimize",
        content="{}",
        headers={"Content-Type": "application/json", "Content-Length": "300000"},
    )
    assert res.status_code == 413
    assert res.json()["error"] == "payload_too_large"


def test_lead_capture_recomputes_server_side_and_strips_pii_from_public_report():
    rate_limiter.reset()
    fake = _FakeRepo()
    app.dependency_overrides[get_repo] = lambda: fake
    try:
        client = TestClient(app)
        # Attempt to spoof savings/cost inside request payload; server ignores extra fields & recomputes.
        res = client.post(
            "/api/leads",
            json={
                "email": "Owner@Acme.example",
                "company_name": "Acme Secret Corp",
                "role": "CTO",
                "monthly_spend_band": "10000_to_50000",
                "monthly_savings_usd": 99999999.99,
                "workloads": [_sample_workload_dict()],
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["email_status"] == "not_configured"
        assert body["email_sent"] is False
        assert body["report_id"].startswith("rpt_")

        # Public report endpoint must NEVER contain email, company, role, or spend band.
        pub = client.get(f"/api/reports/{body['report_id']}")
        assert pub.status_code == 200
        pub_text = pub.text.lower()
        assert "owner@acme.example" not in pub_text
        assert "acme secret corp" not in pub_text
        assert "99999999" not in pub_text

        # Crawler preview /share/{id} returns dynamic Open Graph & Twitter/X tags.
        share = client.get(f"/share/{body['report_id']}")
        assert share.status_code == 200
        assert 'property="og:image"' in share.text
        assert 'name="twitter:card"' in share.text
        assert "acme secret corp" not in share.text.lower()

        # Dynamic OG PNG image renders valid PNG bytes.
        og = client.get(f"/api/reports/{body['report_id']}/og.png")
        assert og.status_code == 200
        assert og.headers["content-type"] == "image/png"
        assert og.content.startswith(b"\x89PNG\r\n\x1a\n")

        # Lead record stored email lowercased privately
        assert fake.leads[0]["email"] == "owner@acme.example"
        assert fake.leads[0]["company_name"] == "Acme Secret Corp"
    finally:
        app.dependency_overrides.clear()


def test_honeypot_blocks_spam_on_leads_and_alerts():
    rate_limiter.reset()
    client = TestClient(app)
    lead = client.post(
        "/api/leads",
        json={
            "email": "bot@spam.example",
            "website": "http://spam.invalid",
            "workloads": [_sample_workload_dict()],
        },
    )
    assert lead.status_code == 400

    alert = client.post(
        "/api/alerts",
        json={
            "email": "bot@spam.example",
            "website": "http://spam.invalid",
            "watched_providers": ["openai"],
        },
    )
    assert alert.status_code == 400


def test_database_failure_returns_honest_502_envelope():
    rate_limiter.reset()
    fake = _FakeRepo(fail_with=StorageRequestError("Supabase unavailable"))
    app.dependency_overrides[get_repo] = lambda: fake
    try:
        client = TestClient(app)
        res = client.post("/api/reports", json={"workloads": [_sample_workload_dict()]})
        assert res.status_code == 502
        body = res.json()
        assert body["error"] == "http_error"
        assert body["status_code"] == 502
    finally:
        app.dependency_overrides.clear()


def test_missing_report_returns_404():
    rate_limiter.reset()
    fake = _FakeRepo()
    app.dependency_overrides[get_repo] = lambda: fake
    try:
        client = TestClient(app)
        res = client.get("/api/reports/rpt_ZZZZZZZZZZZZZZZZZZZZ")
        assert res.status_code == 404
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_resend_email_service_handles_unconfigured_sent_and_failure():
    # 1. Missing API key -> not_configured
    unconfigured = Settings(resend_api_key="")
    status = await send_report_email(
        settings=unconfigured,
        to_email="user@example.com",
        share_url="https://meterline.example/report/rpt_123",
        monthly_savings_usd=500.0,
        annual_savings_usd=6000.0,
        savings_pct=50.0,
    )
    assert status == "not_configured"

    # 2. Successful mocked Resend delivery -> sent (and escapes HTML quotes)
    captured_html = {}

    async def ok_handler(request: httpx.Request) -> httpx.Response:
        import json as _json
        captured_html["body"] = _json.loads(request.content.decode())["html"]
        return httpx.Response(200, json={"id": "email_123"})

    configured = Settings(
        resend_api_key="re_test_fake",
        resend_from_email="Meterline <reports@meterline.example>",
    )
    async with httpx.AsyncClient(transport=httpx.MockTransport(ok_handler)) as client:
        ok_status = await send_report_email(
            settings=configured,
            to_email="user@example.com",
            share_url='https://meterline.example/report/rpt_123?x="1"',
            monthly_savings_usd=500.0,
            annual_savings_usd=6000.0,
            savings_pct=50.0,
            http_client=client,
        )
    assert ok_status == "sent"
    assert "&quot;" in captured_html["body"]

    # 3. Upstream failure / timeout -> failed (never raises unhandled exception)
    async def fail_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timeout", request=request)

    async with httpx.AsyncClient(transport=httpx.MockTransport(fail_handler)) as client:
        fail_status = await send_report_email(
            settings=configured,
            to_email="user@example.com",
            share_url="https://meterline.example/report/rpt_123",
            monthly_savings_usd=500.0,
            annual_savings_usd=6000.0,
            savings_pct=50.0,
            http_client=client,
        )
    assert fail_status == "failed"


def test_invalid_email_rejected_by_server():
    rate_limiter.reset()
    client = TestClient(app)
    res = client.post(
        "/api/leads",
        json={
            "email": "not-an-email",
            "workloads": [_sample_workload_dict()],
        },
    )
    assert res.status_code == 422
    assert res.json()["error"] == "validation_error"


def test_share_url_uses_stable_production_domain():
    from app.config import PRODUCTION_FRONTEND_URL, get_settings

    # Even if Render has ENVIRONMENT=development (default when not set in dashboard)
    # AND FRONTEND_URL is an old Vercel preview URL, canonical_share_base_url still
    # resolves to the stable production domain.
    render_default_env_settings = Settings(
        environment="development",
        frontend_url="https://llm-cost-optimizer-mz9s6cs4d-campus-swap3.vercel.app/",
    )
    assert render_default_env_settings.canonical_share_base_url == PRODUCTION_FRONTEND_URL

    # Even if Render has ENVIRONMENT=production and preview URL, resolves to production.
    preview_settings = Settings(
        environment="production",
        frontend_url="https://llm-cost-optimizer-mz9s6cs4d-campus-swap3.vercel.app/",
    )
    assert preview_settings.canonical_share_base_url == PRODUCTION_FRONTEND_URL

    # Local dev continues to work when explicitly set in development mode.
    dev_settings = Settings(
        environment="development",
        frontend_url="http://localhost:5173/",
    )
    assert dev_settings.canonical_share_base_url == "http://localhost:5173"

    # End-to-end check on POST /api/reports, POST /api/leads, and GET /share/{id}
    rate_limiter.reset()
    fake = _FakeRepo()
    app.dependency_overrides[get_repo] = lambda: fake
    app.dependency_overrides[get_settings] = lambda: preview_settings
    try:
        client = TestClient(app)
        created = client.post("/api/reports", json={"workloads": [_sample_workload_dict()]})
        assert created.status_code == 200
        body = created.json()
        expected_url = f"{PRODUCTION_FRONTEND_URL}/report/{body['report_id']}"
        assert body["share_url"] == expected_url

        share = client.get(f"/share/{body['report_id']}")
        assert share.status_code == 200
        assert f'property="og:url" content="{expected_url}"' in share.text
        assert f'url={expected_url}' in share.text

        lead = client.post(
            "/api/leads",
            json={
                "email": "test@example.com",
                "report_id": body["report_id"],
                "workloads": [_sample_workload_dict()],
            },
        )
        assert lead.status_code == 200
        assert lead.json()["share_url"] == expected_url
    finally:
        app.dependency_overrides.clear()
