export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multistep";

export type QualityRequirement = "must_stay_frontier" | "good_enough" | "cheapest_that_works";

export type SpendBand =
  | "under_500"
  | "500_to_2000"
  | "2000_to_10000"
  | "10000_to_50000"
  | "over_50000";

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  pricing_url: string;
  is_open_weight_host: boolean;
  notes: string;
}

export interface ModelSpec {
  id: string;
  provider: ProviderId;
  provider_name: string;
  display_name: string;
  size_tier: "flagship" | "mid" | "small";
  context_window_tokens: number;
  input_price_per_million: number | null;
  output_price_per_million: number | null;
  cached_input_price_per_million: number | null;
  cache_write_multiplier: number | null;
  cache_min_prefix_tokens: number | null;
  cache_ttl_note: string;
  batch_discount_fraction: number | null;
  stacks_cache_and_batch: boolean;
  long_context_threshold_tokens: number | null;
  task_tiers: Record<TaskType, "frontier" | "mid" | "budget">;
  quality_evidence_url: string;
  quality_evidence_note: string;
  official_source_url: string;
  date_verified: string;
  pricing_notes: string;
  is_available_for_pricing: boolean;
}

export interface CatalogResponse {
  verification_date: string;
  providers: ProviderInfo[];
  models: ModelSpec[];
}

export interface WorkloadLine {
  id: string;
  label: string;
  provider: ProviderId;
  model: string;
  monthly_requests: number;
  avg_input_tokens: number;
  avg_output_tokens: number;
  task_type: TaskType;
  quality_requirement: QualityRequirement;
  repeated_prefix_pct: number;
  batch_eligible_pct: number;
}

export interface DraftState {
  workloads: WorkloadLine[];
  inferredMap: Record<string, string[]>;
  inferenceNotesMap: Record<string, string>;
  assumptionsSummary: string;
  source: "manual" | "ai";
  reviewedConfirmed: boolean;
}

export interface LeverBreakdown {
  model_downgrade_usd: number;
  routing_usd: number;
  prompt_caching_usd: number;
  batch_processing_usd: number;
  meterline_committed_usd: number;
}

export interface RoutingDetail {
  applied: boolean;
  primary_model: string;
  primary_share_pct: number;
  routed_model: string | null;
  routed_share_pct: number;
  reasoning: string;
}

export interface ModelOptionComparison {
  provider: ProviderId;
  provider_name: string;
  model: string;
  display_name: string;
  monthly_cost_usd: number;
  savings_vs_current_usd: number;
  quality_tier: string;
  tradeoff: string;
  official_source_url: string;
  quality_evidence_url: string;
  date_verified: string;
}

export interface WorkloadOptimizationResult {
  id: string;
  label: string;
  task_type: TaskType;
  quality_requirement: QualityRequirement;
  monthly_requests: number;
  avg_input_tokens: number;
  avg_output_tokens: number;
  repeated_prefix_pct: number;
  batch_eligible_pct: number;
  pricing_available: boolean;
  unavailable_reason: string | null;
  current_provider: ProviderId;
  current_provider_name: string;
  current_model: string;
  current_model_display: string;
  current_monthly_cost_usd: number | null;
  recommended_provider: ProviderId | null;
  recommended_provider_name: string | null;
  recommended_model: string | null;
  recommended_model_display: string | null;
  optimized_monthly_cost_usd: number | null;
  meterline_monthly_cost_usd: number | null;
  monthly_savings_usd: number | null;
  annual_savings_usd: number | null;
  savings_pct: number | null;
  levers: LeverBreakdown;
  routing: RoutingDetail | null;
  caching_note: string;
  batch_note: string;
  stacking_note: string;
  recommendation_explanation: string;
  top_options: ModelOptionComparison[];
  source_url: string;
  date_verified: string;
}

export interface OptimizationResponse {
  current_monthly_spend_usd: number;
  optimized_monthly_spend_usd: number;
  meterline_monthly_spend_usd: number;
  monthly_savings_usd: number;
  annual_savings_usd: number;
  savings_pct: number;
  meterline_additional_savings_usd: number;
  total_with_meterline_monthly_savings_usd: number;
  meterline_discount_disclosure: string;
  optimization_sequence: string[];
  levers: LeverBreakdown;
  show_meterline_cta: boolean;
  show_low_savings_alert_cta: boolean;
  has_unavailable_pricing: boolean;
  workloads: WorkloadOptimizationResult[];
  catalog_verification_date: string;
}

export interface AIIntakeResponse {
  success: boolean;
  workloads: WorkloadLine[];
  inferred_map: Record<string, string[]>;
  inference_notes_map: Record<string, string>;
  assumptions_summary: string;
  fallback_to_manual: boolean;
  error_code: string | null;
  error_message: string | null;
  provider_used: string | null;
  model_used: string | null;
}

export interface PublicReportWorkload {
  label: string;
  task_type: TaskType;
  quality_requirement: QualityRequirement;
  monthly_requests: number;
  avg_input_tokens: number;
  avg_output_tokens: number;
  current_provider: string;
  current_model: string;
  current_model_display: string;
  current_monthly_cost_usd: number | null;
  recommended_provider: string | null;
  recommended_model: string | null;
  recommended_model_display: string | null;
  optimized_monthly_cost_usd: number | null;
  monthly_savings_usd: number | null;
  recommendation_explanation: string;
}

export interface PublicReportResponse {
  report_id: string;
  created_at: string;
  current_monthly_spend_usd: number;
  optimized_monthly_spend_usd: number;
  meterline_monthly_spend_usd: number;
  monthly_savings_usd: number;
  annual_savings_usd: number;
  savings_pct: number;
  levers: LeverBreakdown;
  show_meterline_cta: boolean;
  show_low_savings_alert_cta: boolean;
  meterline_discount_disclosure: string;
  optimization_sequence: string[];
  workloads: PublicReportWorkload[];
  og_image_url: string;
  catalog_verification_date: string;
}

export interface CreateReportResponse {
  report_id: string;
  share_url: string;
  og_image_url: string;
  created_at: string;
  report: PublicReportResponse;
}

export interface LeadCaptureResponse {
  lead_id: string;
  report_id: string;
  share_url: string;
  email_sent: boolean;
  email_status: "sent" | "not_configured" | "failed";
  message: string;
}

export interface PriceAlertResponse {
  alert_id: string;
  status: "subscribed";
  message: string;
}

export interface HealthResponse {
  status: string;
  catalog_verification_date: string;
  integrations: {
    ai_intake_configured: boolean;
    ai_provider: string;
    ai_model: string;
    supabase_configured: boolean;
    email_configured: boolean;
  };
}
