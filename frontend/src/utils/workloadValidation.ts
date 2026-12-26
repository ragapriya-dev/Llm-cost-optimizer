import type { ModelSpec, WorkloadLine } from "../types/api";

export const MAX_MONTHLY_REQUESTS = 500_000_000;
export const MAX_AVG_INPUT_TOKENS = 2_000_000;
export const MAX_AVG_OUTPUT_TOKENS = 200_000;

export function validateWorkloads(
  workloads: WorkloadLine[],
  models: ModelSpec[] = []
): Record<string, Record<string, string>> {
  const errors: Record<string, Record<string, string>> = {};
  for (const w of workloads) {
    const e: Record<string, string> = {};
    if (!w.label || w.label.trim().length === 0) {
      e.label = "Enter a short name for this workload.";
    }
    if (!w.model || w.model.trim().length === 0) {
      e.model = "Select a model.";
    }
    if (!Number.isFinite(w.monthly_requests) || w.monthly_requests < 0) {
      e.monthly_requests = "Must be 0 or greater.";
    } else if (!Number.isInteger(w.monthly_requests)) {
      e.monthly_requests = "Enter a whole number.";
    } else if (w.monthly_requests > MAX_MONTHLY_REQUESTS) {
      e.monthly_requests = "Exceeds max 500,000,000 req/mo.";
    }
    if (!Number.isFinite(w.avg_input_tokens) || w.avg_input_tokens < 0) {
      e.avg_input_tokens = "Must be 0 or greater.";
    } else if (!Number.isInteger(w.avg_input_tokens)) {
      e.avg_input_tokens = "Enter a whole number.";
    } else if (w.avg_input_tokens > MAX_AVG_INPUT_TOKENS) {
      e.avg_input_tokens = "Exceeds max 2,000,000 tokens.";
    } else {
      const modelSpec = models.find((m) => m.id === w.model);
      if (modelSpec && w.avg_input_tokens > modelSpec.context_window_tokens) {
        e.avg_input_tokens = `Exceeds ${modelSpec.display_name} context window (${modelSpec.context_window_tokens.toLocaleString()}).`;
      }
    }
    if (!Number.isFinite(w.avg_output_tokens) || w.avg_output_tokens < 0) {
      e.avg_output_tokens = "Must be 0 or greater.";
    } else if (!Number.isInteger(w.avg_output_tokens)) {
      e.avg_output_tokens = "Enter a whole number.";
    } else if (w.avg_output_tokens > MAX_AVG_OUTPUT_TOKENS) {
      e.avg_output_tokens = "Exceeds max 200,000 tokens.";
    }
    if (!Number.isFinite(w.repeated_prefix_pct) || w.repeated_prefix_pct < 0 || w.repeated_prefix_pct > 100) {
      e.repeated_prefix_pct = "Enter 0 to 100.";
    }
    if (!Number.isFinite(w.batch_eligible_pct) || w.batch_eligible_pct < 0 || w.batch_eligible_pct > 100) {
      e.batch_eligible_pct = "Enter 0 to 100.";
    }
    if (Object.keys(e).length > 0) {
      errors[w.id] = e;
    }
  }
  return errors;
}
