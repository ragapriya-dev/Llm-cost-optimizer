"""Health-check endpoint module."""

from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.data.catalog import VERIFICATION_DATE
from app.services.spend_guard import DailySpendGuard
from app.routers.api import get_spend_guard

health_router = APIRouter(tags=["health"])


@health_router.get("/api/health")
def health_check(
    settings: Settings = Depends(get_settings),
    spend_guard: DailySpendGuard = Depends(get_spend_guard),
) -> dict:
    """Return service health and non-secret integration readiness."""
    return {
        "status": "ok",
        "service": "meterline-api",
        "version": "1.0.0",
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
