"""Application configuration loaded safely from environment variables."""

from decimal import Decimal
from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


PRODUCTION_FRONTEND_URL = "https://llm-cost-optimizer-navy.vercel.app"
PRODUCTION_API_URL = "https://llm-cost-optimizer-api-kagk.onrender.com"


class Settings(BaseSettings):
    """Runtime settings for the Meterline FastAPI service."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    environment: Literal["development", "staging", "production", "test"] = "development"
    frontend_url: str = PRODUCTION_FRONTEND_URL
    public_api_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,https://llm-cost-optimizer-mz9s6cs4d-campus-swap3.vercel.app,https://llm-cost-optimizer-navy.vercel.app"

    @property
    def canonical_share_base_url(self) -> str:
        """Return the stable public frontend origin for shareable report links.

        Always normalizes deployment-specific *.vercel.app preview URLs to the
        stable production domain regardless of ENVIRONMENT, while preserving
        explicit localhost origins for local development.
        """
        raw = self.frontend_url.strip().rstrip("/")
        if raw.endswith(".vercel.app") and raw != PRODUCTION_FRONTEND_URL:
            return PRODUCTION_FRONTEND_URL
        if self.environment == "production" and (not raw or "localhost" in raw or "127.0.0.1" in raw):
            return PRODUCTION_FRONTEND_URL
        return raw or PRODUCTION_FRONTEND_URL

    @property
    def canonical_public_api_url(self) -> str:
        """Return public API origin, falling back to Render URL on production or Render hosts."""
        import os

        raw = self.public_api_url.strip().rstrip("/")
        on_render = os.environ.get("RENDER", "").lower() == "true"
        if (on_render or self.environment == "production") and (
            not raw or "localhost" in raw or "127.0.0.1" in raw
        ):
            return PRODUCTION_API_URL
        return raw or PRODUCTION_API_URL

    # Server-side AI intake configuration
    ai_provider: Literal["openai_compatible", "anthropic"] = "openai_compatible"
    ai_base_url: str = "https://api.openai.com/v1"
    ai_model: str = "gpt-6-luna"
    ai_api_key: str = ""
    ai_timeout_seconds: float = Field(default=20.0, gt=0, le=60)
    ai_max_input_chars: int = Field(default=2000, ge=100, le=10000)
    ai_daily_spend_cap_usd: Decimal = Field(default=Decimal("5.00"), gt=Decimal("0"))
    ai_estimated_max_request_cost_usd: Decimal = Field(default=Decimal("0.10"), gt=Decimal("0"))

    # Supabase PostgreSQL persistence
    supabase_url: str = ""
    supabase_service_role_key: str = ""

    # Resend transactional email
    resend_api_key: str = ""
    resend_from_email: str = "Meterline Reports <reports@meterline.example>"

    # Per-IP rate limits
    rate_limit_ai_per_minute: int = Field(default=10, ge=1)
    rate_limit_ai_per_day: int = Field(default=40, ge=1)
    rate_limit_leads_per_minute: int = Field(default=5, ge=1)
    rate_limit_reports_per_minute: int = Field(default=15, ge=1)
    rate_limit_alerts_per_minute: int = Field(default=5, ge=1)

    trust_proxy: bool = False

    @field_validator("cors_origins")
    @classmethod
    def strip_origins(cls, value: str) -> str:
        return value.strip()

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def ai_configured(self) -> bool:
        return bool(self.ai_api_key.strip())

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url.strip() and self.supabase_service_role_key.strip())

    @property
    def email_configured(self) -> bool:
        return bool(self.resend_api_key.strip() and self.resend_from_email.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()
