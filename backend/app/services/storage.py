"""Supabase PostgreSQL persistence repository with strict PII isolation.

- Uses non-guessable URL-safe report identifiers (secrets.token_urlsafe(16) = 128 bits of entropy).
- Never fakes persistence when Supabase credentials are missing: raises `StorageNotConfiguredError`
  so callers return an honest HTTP 503 with setup guidance.
- Public report reads select strictly from the PII-free `public_snapshot` JSONB column and
  never query the `leads` table.
"""

import secrets
from datetime import datetime, timezone

import httpx

from app.config import Settings
from app.schemas.workload import (
    OptimizationResponse,
    PublicReportResponse,
    PublicReportWorkload,
)


class StorageNotConfiguredError(Exception):
    """Raised when persistence is requested without Supabase credentials."""


class StorageRequestError(Exception):
    """Raised when Supabase returns an unexpected error."""


def generate_report_id() -> str:
    """Return a non-guessable 22-char URL-safe identifier (~128 bits entropy)."""
    return f"rpt_{secrets.token_urlsafe(16)}"


def build_public_report_snapshot(
    report_id: str,
    created_at: str,
    optimization: OptimizationResponse,
    public_api_url: str,
) -> PublicReportResponse:
    """Build strictly PII-free public report representation."""
    public_workloads = [
        PublicReportWorkload(
            label=w.label,
            task_type=w.task_type,
            quality_requirement=w.quality_requirement,
            monthly_requests=w.monthly_requests,
            avg_input_tokens=w.avg_input_tokens,
            avg_output_tokens=w.avg_output_tokens,
            current_provider=w.current_provider_name,
            current_model=w.current_model,
            current_model_display=w.current_model_display,
            current_monthly_cost_usd=w.current_monthly_cost_usd,
            recommended_provider=w.recommended_provider_name,
            recommended_model=w.recommended_model,
            recommended_model_display=w.recommended_model_display,
            optimized_monthly_cost_usd=w.optimized_monthly_cost_usd,
            monthly_savings_usd=w.monthly_savings_usd,
            recommendation_explanation=w.recommendation_explanation,
        )
        for w in optimization.workloads
    ]

    og_url = f"{public_api_url.rstrip('/')}/api/reports/{report_id}/og.png"
    return PublicReportResponse(
        report_id=report_id,
        created_at=created_at,
        current_monthly_spend_usd=optimization.current_monthly_spend_usd,
        optimized_monthly_spend_usd=optimization.optimized_monthly_spend_usd,
        meterline_monthly_spend_usd=optimization.meterline_monthly_spend_usd,
        monthly_savings_usd=optimization.monthly_savings_usd,
        annual_savings_usd=optimization.annual_savings_usd,
        savings_pct=optimization.savings_pct,
        levers=optimization.levers,
        show_meterline_cta=optimization.show_meterline_cta,
        show_low_savings_alert_cta=optimization.show_low_savings_alert_cta,
        meterline_discount_disclosure=optimization.meterline_discount_disclosure,
        optimization_sequence=optimization.optimization_sequence,
        workloads=public_workloads,
        og_image_url=og_url,
        catalog_verification_date=optimization.catalog_verification_date,
    )


class SupabaseRepository:
    """Thin async REST client for Supabase PostgreSQL using the server-side service role key."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.base_url = settings.supabase_url.rstrip("/")
        self.service_key = settings.supabase_service_role_key

    def _require_configured(self) -> None:
        if not self.settings.supabase_configured:
            raise StorageNotConfiguredError(
                "Supabase persistence is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY "
                "on the backend and apply backend/migrations/001_initial_schema.sql."
            )

    def _headers(self, prefer: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.service_key,
            "Authorization": f"Bearer {self.service_key}",
            "Content-Type": "application/json",
        }
        if prefer:
            headers["Prefer"] = prefer
        return headers

    async def save_report(self, optimization: OptimizationResponse) -> PublicReportResponse:
        self._require_configured()
        report_id = generate_report_id()
        created_at = datetime.now(timezone.utc).isoformat()
        snapshot = build_public_report_snapshot(
            report_id=report_id,
            created_at=created_at,
            optimization=optimization,
            public_api_url=self.settings.public_api_url,
        )

        row = {
            "id": report_id,
            "created_at": created_at,
            "current_monthly_spend_usd": snapshot.current_monthly_spend_usd,
            "optimized_monthly_spend_usd": snapshot.optimized_monthly_spend_usd,
            "monthly_savings_usd": snapshot.monthly_savings_usd,
            "annual_savings_usd": snapshot.annual_savings_usd,
            "savings_pct": snapshot.savings_pct,
            "public_snapshot": snapshot.model_dump(),
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{self.base_url}/rest/v1/reports",
                    headers=self._headers(prefer="return=minimal"),
                    json=row,
                )
                resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise StorageRequestError("Failed to save report to Supabase.") from exc

        return snapshot

    async def get_public_report(self, report_id: str) -> PublicReportResponse | None:
        self._require_configured()
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(
                    f"{self.base_url}/rest/v1/reports",
                    headers=self._headers(),
                    params={
                        "id": f"eq.{report_id}",
                        "select": "public_snapshot",
                        "limit": "1",
                    },
                )
                resp.raise_for_status()
                rows = resp.json()
        except httpx.HTTPError as exc:
            raise StorageRequestError("Failed to fetch report from Supabase.") from exc

        if not rows:
            return None
        return PublicReportResponse.model_validate(rows[0]["public_snapshot"])

    async def save_lead(
        self,
        *,
        report_id: str,
        email: str,
        company_name: str | None,
        role: str | None,
        monthly_spend_band: str | None,
        email_status: str,
    ) -> str:
        self._require_configured()
        lead_id = f"lead_{secrets.token_urlsafe(12)}"
        row = {
            "id": lead_id,
            "report_id": report_id,
            "email": email.strip().lower(),
            "company_name": company_name.strip() if company_name else None,
            "role": role.strip() if role else None,
            "monthly_spend_band": monthly_spend_band,
            "email_status": email_status,
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{self.base_url}/rest/v1/leads",
                    headers=self._headers(prefer="return=minimal"),
                    json=row,
                )
                resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise StorageRequestError("Failed to save lead to Supabase.") from exc
        return lead_id

    async def save_price_alert(
        self,
        *,
        email: str,
        watched_providers: list[str],
        current_monthly_spend_usd: float | None,
    ) -> str:
        self._require_configured()
        alert_id = f"alrt_{secrets.token_urlsafe(12)}"
        row = {
            "id": alert_id,
            "email": email.strip().lower(),
            "watched_providers": watched_providers,
            "current_monthly_spend_usd": current_monthly_spend_usd,
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{self.base_url}/rest/v1/price_alerts",
                    headers=self._headers(prefer="return=minimal"),
                    json=row,
                )
                resp.raise_for_status()
        except httpx.HTTPError as exc:
            raise StorageRequestError("Failed to save price alert to Supabase.") from exc
        return alert_id
