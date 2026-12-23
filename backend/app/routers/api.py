"""FastAPI routes for Meterline LLM Cost Optimizer."""

import html
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import HTMLResponse

from app.config import Settings, get_settings
from app.data.catalog import VERIFICATION_DATE, list_models_for_api, list_providers_for_api
from app.schemas.workload import (
    AIIntakeRequest,
    AIIntakeResponse,
    CreateReportRequest,
    CreateReportResponse,
    LeadCaptureRequest,
    LeadCaptureResponse,
    OptimizationResponse,
    OptimizeRequest,
    PriceAlertRequest,
    PriceAlertResponse,
    PublicReportResponse,
)
from app.services.ai_intake import extract_workloads_from_text
from app.services.cost_engine import optimize_workloads
from app.services.email_service import send_report_email
from app.services.og_image import render_report_og_png
from app.services.rate_limiter import rate_limiter
from app.services.spend_guard import DailySpendGuard
from app.services.storage import (
    StorageNotConfiguredError,
    StorageRequestError,
    SupabaseRepository,
)

router = APIRouter()

_spend_guard_instance: DailySpendGuard | None = None


def get_spend_guard(settings: Settings = Depends(get_settings)) -> DailySpendGuard:
    global _spend_guard_instance
    if _spend_guard_instance is None:
        _spend_guard_instance = DailySpendGuard(
            daily_cap_usd=settings.ai_daily_spend_cap_usd,
            estimated_max_request_cost_usd=settings.ai_estimated_max_request_cost_usd,
            supabase_url=settings.supabase_url,
            supabase_service_role_key=settings.supabase_service_role_key,
        )
    return _spend_guard_instance


def get_repo(settings: Settings = Depends(get_settings)) -> SupabaseRepository:
    return SupabaseRepository(settings)


def _client_ip(request: Request, settings: Settings) -> str:
    if settings.trust_proxy:
        fwd = request.headers.get("x-forwarded-for", "")
        if fwd:
            return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.get("/api/health")
def health_check(
    settings: Settings = Depends(get_settings),
    spend_guard: DailySpendGuard = Depends(get_spend_guard),
) -> dict:
    """Service health and integration readiness (never exposes secret values)."""
    return {
        "status": "ok",
        "service": "meterline-api",
        "environment": settings.environment,
        "catalog_verification_date": VERIFICATION_DATE,
        "integrations": {
            "ai_intake_configured": settings.ai_configured,
            "ai_provider": settings.ai_provider,
            "ai_model": settings.ai_model,
            "supabase_configured": settings.supabase_configured,
            "email_configured": settings.email_configured,
        },
        "ai_spend_guard": spend_guard.snapshot(),
    }


@router.get("/api/catalog")
def get_catalog() -> dict:
    """Return all supported providers, models, pricing, and tier evidence."""
    return {
        "verification_date": VERIFICATION_DATE,
        "providers": list_providers_for_api(),
        "models": list_models_for_api(),
    }


@router.post("/api/optimize", response_model=OptimizationResponse)
def optimize(payload: OptimizeRequest) -> OptimizationResponse:
    """Run deterministic cost optimization across one or more workload lines."""
    return optimize_workloads(payload.workloads)


@router.post("/api/intake", response_model=AIIntakeResponse)
async def ai_intake(
    payload: AIIntakeRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    spend_guard: DailySpendGuard = Depends(get_spend_guard),
) -> AIIntakeResponse:
    """Extract structured workloads from plain-English text via server-side LLM."""
    ip = _client_ip(request, settings)
    if not rate_limiter.allow("ai_min", ip, settings.rate_limit_ai_per_minute, 60):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Please wait a minute or use manual mode.")
    if not rate_limiter.allow("ai_day", ip, settings.rate_limit_ai_per_day, 86400):
        raise HTTPException(
            status_code=429,
            detail="Daily AI intake quota reached for this IP. Please use the manual workload builder.",
        )

    return await extract_workloads_from_text(
        description=payload.description,
        settings=settings,
        spend_guard=spend_guard,
    )


@router.post("/api/reports", response_model=CreateReportResponse)
async def create_report(
    payload: CreateReportRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    repo: SupabaseRepository = Depends(get_repo),
) -> CreateReportResponse:
    """Compute optimization and persist a strictly PII-free public shareable report."""
    ip = _client_ip(request, settings)
    if not rate_limiter.allow("reports", ip, settings.rate_limit_reports_per_minute, 60):
        raise HTTPException(status_code=429, detail="Too many report requests. Please slow down.")

    optimization = optimize_workloads(payload.workloads)
    try:
        saved = await repo.save_report(optimization)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    share_url = f"{settings.frontend_url.rstrip('/')}/report/{saved.report_id}"
    return CreateReportResponse(
        report_id=saved.report_id,
        share_url=share_url,
        og_image_url=saved.og_image_url,
        created_at=saved.created_at,
        report=saved,
    )


@router.get("/api/reports/{report_id}", response_model=PublicReportResponse)
async def get_report(
    report_id: str,
    repo: SupabaseRepository = Depends(get_repo),
) -> PublicReportResponse:
    """Fetch a public shareable report (strictly PII-free)."""
    if not report_id.startswith("rpt_") or len(report_id) < 12:
        raise HTTPException(status_code=404, detail="Report not found.")

    try:
        report = await repo.get_public_report(report_id)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")
    return report


@router.get("/api/reports/{report_id}/og.png")
async def get_report_og_image(
    report_id: str,
    repo: SupabaseRepository = Depends(get_repo),
) -> Response:
    """Generate dynamic 1200x630 Open Graph PNG image showing savings (no PII)."""
    if not report_id.startswith("rpt_") or len(report_id) < 12:
        raise HTTPException(status_code=404, detail="Report not found.")

    try:
        report = await repo.get_public_report(report_id)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")

    png_bytes = render_report_og_png(report)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=3600"},
    )


@router.get("/share/{report_id}", response_class=HTMLResponse)
async def share_preview_html(
    report_id: str,
    settings: Settings = Depends(get_settings),
    repo: SupabaseRepository = Depends(get_repo),
) -> HTMLResponse:
    """Crawler-friendly HTML endpoint with dynamic Open Graph & Twitter/X card meta tags."""
    if not report_id.startswith("rpt_") or len(report_id) < 12:
        raise HTTPException(status_code=404, detail="Report not found.")

    try:
        report = await repo.get_public_report(report_id)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")

    frontend_url = f"{settings.frontend_url.rstrip('/')}/report/{report.report_id}"
    og_image = html.escape(report.og_image_url, quote=True)
    safe_url = html.escape(frontend_url, quote=True)
    title = html.escape(
        f"Meterline Report: ${report.monthly_savings_usd:,.0f}/mo LLM Savings ({report.savings_pct:.1f}%)"
        if report.monthly_savings_usd >= 50
        else "Meterline Report: LLM Cost Benchmark",
        quote=True,
    )
    desc = html.escape(
        f"Current spend ${report.current_monthly_spend_usd:,.2f}/mo vs optimized "
        f"${report.optimized_monthly_spend_usd:,.2f}/mo across {len(report.workloads)} workload line(s). "
        f"No private lead info exposed.",
        quote=True,
    )

    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>{title}</title>
  <meta name="description" content="{desc}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Meterline" />
  <meta property="og:title" content="{title}" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:url" content="{safe_url}" />
  <meta property="og:image" content="{og_image}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title}" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="{og_image}" />
  <meta http-equiv="refresh" content="0; url={safe_url}" />
</head>
<body>
  <p>Redirecting to <a href="{safe_url}">Meterline Optimization Report</a>...</p>
</body>
</html>"""
    return HTMLResponse(content=page)


@router.post("/api/leads", response_model=LeadCaptureResponse)
async def capture_lead(
    payload: LeadCaptureRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    repo: SupabaseRepository = Depends(get_repo),
) -> LeadCaptureResponse:
    """Save a lead securely, ensure a PII-free report exists, and email the report link."""
    ip = _client_ip(request, settings)
    if not rate_limiter.allow("leads", ip, settings.rate_limit_leads_per_minute, 60):
        raise HTTPException(status_code=429, detail="Too many submissions. Please try again in a minute.")

    # Honeypot bot trap
    if payload.website and payload.website.strip():
        raise HTTPException(status_code=400, detail="Submission rejected.")

    optimization = optimize_workloads(payload.workloads)
    try:
        saved_report = None
        if payload.report_id and payload.report_id.startswith("rpt_"):
            saved_report = await repo.get_public_report(payload.report_id)
        if saved_report is None:
            saved_report = await repo.save_report(optimization)
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    share_url = f"{settings.frontend_url.rstrip('/')}/report/{saved_report.report_id}"
    email_status = await send_report_email(
        settings=settings,
        to_email=str(payload.email),
        share_url=share_url,
        monthly_savings_usd=saved_report.monthly_savings_usd,
        annual_savings_usd=saved_report.annual_savings_usd,
        savings_pct=saved_report.savings_pct,
    )

    try:
        lead_id = await repo.save_lead(
            report_id=saved_report.report_id,
            email=str(payload.email),
            company_name=payload.company_name,
            role=payload.role,
            monthly_spend_band=payload.monthly_spend_band,
            email_status=email_status,
        )
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    if email_status == "sent":
        message = "Report saved and emailed! Your public shareable link contains no personal info."
    elif email_status == "not_configured":
        message = (
            "Report saved to Supabase. Transactional email is not configured on this server "
            "(RESEND_API_KEY missing), so copy your shareable link directly below."
        )
    else:
        message = "Report saved, but sending the email failed. You can copy your shareable link directly below."

    return LeadCaptureResponse(
        lead_id=lead_id,
        report_id=saved_report.report_id,
        share_url=share_url,
        email_sent=email_status == "sent",
        email_status=email_status,
        message=message,
    )


@router.post("/api/alerts", response_model=PriceAlertResponse)
async def create_price_alert(
    payload: PriceAlertRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
    repo: SupabaseRepository = Depends(get_repo),
) -> PriceAlertResponse:
    """Subscribe an email address to provider price-drop notifications."""
    ip = _client_ip(request, settings)
    if not rate_limiter.allow("alerts", ip, settings.rate_limit_alerts_per_minute, 60):
        raise HTTPException(status_code=429, detail="Too many requests. Please wait a minute.")

    if payload.website and payload.website.strip():
        raise HTTPException(status_code=400, detail="Submission rejected.")

    try:
        alert_id = await repo.save_price_alert(
            email=str(payload.email),
            watched_providers=list(payload.watched_providers),
            current_monthly_spend_usd=payload.current_monthly_spend_usd,
        )
    except StorageNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except StorageRequestError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return PriceAlertResponse(
        alert_id=alert_id,
        status="subscribed",
        message="You are subscribed to price-drop alerts for your selected providers.",
    )
