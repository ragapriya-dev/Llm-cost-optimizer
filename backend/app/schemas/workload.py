"""Pydantic schemas for workloads, AI intake, optimization results, leads, reports, and alerts."""

from typing import Literal

from pydantic import BaseModel, EmailStr, Field, field_validator

ProviderId = Literal["openai", "anthropic", "google", "mistral", "deepseek", "groq"]
TaskType = Literal[
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic_multistep",
]
QualityRequirement = Literal["must_stay_frontier", "good_enough", "cheapest_that_works"]
SpendBand = Literal[
    "under_500",
    "500_to_2000",
    "2000_to_10000",
    "10000_to_50000",
    "over_50000",
]


class WorkloadLine(BaseModel):
    """Single LLM workload entered manually or confirmed after AI extraction."""

    id: str = Field(..., min_length=1, max_length=64)
    label: str = Field(default="Workload", min_length=1, max_length=120)
    provider: ProviderId
    model: str = Field(..., min_length=1, max_length=100)
    monthly_requests: int = Field(..., ge=0, le=500_000_000)
    avg_input_tokens: int = Field(..., ge=0, le=2_000_000)
    avg_output_tokens: int = Field(..., ge=0, le=200_000)
    task_type: TaskType
    quality_requirement: QualityRequirement
    repeated_prefix_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    batch_eligible_pct: float = Field(default=0.0, ge=0.0, le=100.0)

    @field_validator("label")
    @classmethod
    def clean_label(cls, value: str) -> str:
        stripped = value.strip()
        return stripped if stripped else "Workload"

    @field_validator("model")
    @classmethod
    def clean_model(cls, value: str) -> str:
        return value.strip()


class OptimizeRequest(BaseModel):
    workloads: list[WorkloadLine] = Field(..., min_length=1, max_length=25)


class ModelOptionComparison(BaseModel):
    provider: ProviderId
    provider_name: str
    model: str
    display_name: str
    monthly_cost_usd: float
    savings_vs_current_usd: float
    quality_tier: str
    tradeoff: str
    official_source_url: str
    quality_evidence_url: str
    date_verified: str


class LeverBreakdown(BaseModel):
    model_downgrade_usd: float
    routing_usd: float
    prompt_caching_usd: float
    batch_processing_usd: float
    meterline_committed_usd: float


class RoutingDetail(BaseModel):
    applied: bool
    primary_model: str
    primary_share_pct: float
    routed_model: str | None = None
    routed_share_pct: float = 0.0
    reasoning: str = ""


class WorkloadOptimizationResult(BaseModel):
    id: str
    label: str
    task_type: TaskType
    quality_requirement: QualityRequirement
    monthly_requests: int
    avg_input_tokens: int
    avg_output_tokens: int
    repeated_prefix_pct: float
    batch_eligible_pct: float
    pricing_available: bool
    unavailable_reason: str | None = None
    current_provider: ProviderId
    current_provider_name: str
    current_model: str
    current_model_display: str
    current_monthly_cost_usd: float | None
    recommended_provider: ProviderId | None
    recommended_provider_name: str | None
    recommended_model: str | None
    recommended_model_display: str | None
    optimized_monthly_cost_usd: float | None
    meterline_monthly_cost_usd: float | None
    monthly_savings_usd: float | None
    annual_savings_usd: float | None
    savings_pct: float | None
    levers: LeverBreakdown
    routing: RoutingDetail | None = None
    caching_note: str = ""
    batch_note: str = ""
    stacking_note: str = ""
    recommendation_explanation: str
    top_options: list[ModelOptionComparison] = Field(default_factory=list)
    source_url: str
    date_verified: str


class OptimizationResponse(BaseModel):
    current_monthly_spend_usd: float
    optimized_monthly_spend_usd: float
    meterline_monthly_spend_usd: float
    monthly_savings_usd: float
    annual_savings_usd: float
    savings_pct: float
    meterline_additional_savings_usd: float
    total_with_meterline_monthly_savings_usd: float
    meterline_discount_disclosure: str
    optimization_sequence: list[str]
    levers: LeverBreakdown
    show_meterline_cta: bool
    show_low_savings_alert_cta: bool
    has_unavailable_pricing: bool
    workloads: list[WorkloadOptimizationResult]
    catalog_verification_date: str


# ---------------- AI Intake Schemas ----------------


class ExtractedWorkloadDraft(BaseModel):
    """Structured workload extracted by the server-side LLM.

    Every field inferred rather than explicitly stated by the user MUST be listed
    in `inferred_fields` so the review UI highlights it visibly.
    """

    label: str = Field(..., min_length=1, max_length=120)
    provider: ProviderId
    model: str = Field(..., min_length=1, max_length=100)
    monthly_requests: int = Field(..., ge=0, le=500_000_000)
    avg_input_tokens: int = Field(..., ge=1, le=2_000_000)
    avg_output_tokens: int = Field(..., ge=1, le=200_000)
    task_type: TaskType
    quality_requirement: QualityRequirement
    repeated_prefix_pct: float = Field(..., ge=0.0, le=100.0)
    batch_eligible_pct: float = Field(..., ge=0.0, le=100.0)
    inferred_fields: list[str] = Field(default_factory=list)
    inference_notes: str = Field(default="", max_length=600)


class AIIntakePayload(BaseModel):
    """Strict JSON payload expected back from the LLM."""

    workloads: list[ExtractedWorkloadDraft] = Field(..., min_length=1, max_length=10)
    assumptions_summary: str = Field(default="", max_length=800)


class AIIntakeRequest(BaseModel):
    description: str = Field(..., min_length=10, max_length=2000)


class AIIntakeResponse(BaseModel):
    success: bool
    workloads: list[WorkloadLine] = Field(default_factory=list)
    inferred_map: dict[str, list[str]] = Field(default_factory=dict)
    inference_notes_map: dict[str, str] = Field(default_factory=dict)
    assumptions_summary: str = ""
    fallback_to_manual: bool = False
    error_code: str | None = None
    error_message: str | None = None
    provider_used: str | None = None
    model_used: str | None = None


# ---------------- Reports, Leads, Alerts ----------------


class CreateReportRequest(BaseModel):
    workloads: list[WorkloadLine] = Field(..., min_length=1, max_length=25)


class PublicReportWorkload(BaseModel):
    label: str
    task_type: TaskType
    quality_requirement: QualityRequirement
    monthly_requests: int
    avg_input_tokens: int
    avg_output_tokens: int
    current_provider: str
    current_model: str
    current_model_display: str
    current_monthly_cost_usd: float | None
    recommended_provider: str | None
    recommended_model: str | None
    recommended_model_display: str | None
    optimized_monthly_cost_usd: float | None
    monthly_savings_usd: float | None
    recommendation_explanation: str


class PublicReportResponse(BaseModel):
    """STRICTLY PII-FREE public report payload.

    Never includes email, company name, role, or spend band.
    """

    report_id: str
    created_at: str
    current_monthly_spend_usd: float
    optimized_monthly_spend_usd: float
    meterline_monthly_spend_usd: float
    monthly_savings_usd: float
    annual_savings_usd: float
    savings_pct: float
    levers: LeverBreakdown
    show_meterline_cta: bool
    show_low_savings_alert_cta: bool
    meterline_discount_disclosure: str
    optimization_sequence: list[str]
    workloads: list[PublicReportWorkload]
    og_image_url: str
    catalog_verification_date: str


class CreateReportResponse(BaseModel):
    report_id: str
    share_url: str
    og_image_url: str
    created_at: str
    report: PublicReportResponse


class LeadCaptureRequest(BaseModel):
    email: EmailStr
    company_name: str | None = Field(default=None, max_length=120)
    role: str | None = Field(default=None, max_length=100)
    monthly_spend_band: SpendBand | None = None
    workloads: list[WorkloadLine] = Field(..., min_length=1, max_length=25)
    report_id: str | None = Field(default=None, max_length=64)
    # Honeypot field for basic spam bot protection
    website: str | None = Field(default=None, max_length=200)


class LeadCaptureResponse(BaseModel):
    lead_id: str
    report_id: str
    share_url: str
    email_sent: bool
    email_status: Literal["sent", "not_configured", "failed"]
    message: str


class PriceAlertRequest(BaseModel):
    email: EmailStr
    watched_providers: list[ProviderId] = Field(default_factory=list, max_length=6)
    current_monthly_spend_usd: float | None = Field(default=None, ge=0)
    website: str | None = Field(default=None, max_length=200)


class PriceAlertResponse(BaseModel):
    alert_id: str
    status: Literal["subscribed"]
    message: str
