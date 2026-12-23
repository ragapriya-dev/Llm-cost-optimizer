import React from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ModelSpec, ProviderId, ProviderInfo, QualityRequirement, TaskType, WorkloadLine } from "../types/api";
import { QUALITY_OPTIONS, TASK_TYPE_OPTIONS, formatUsd } from "../lib/constants";
import { InferredBadge } from "./StatusBadges";

interface WorkloadEditorCardProps {
  workload: WorkloadLine;
  index: number;
  providers: ProviderInfo[];
  models: ModelSpec[];
  inferredFields?: string[];
  inferenceNote?: string;
  canRemove: boolean;
  onUpdate: (patch: Partial<WorkloadLine>, clearInferredField?: string) => void;
  onRemove: () => void;
  validationErrors?: Record<string, string>;
}

export const WorkloadEditorCard: React.FC<WorkloadEditorCardProps> = ({
  workload,
  index,
  providers,
  models,
  inferredFields = [],
  inferenceNote,
  canRemove,
  onUpdate,
  onRemove,
  validationErrors = {},
}) => {
  const providerModels = models.filter((m) => m.provider === workload.provider);
  const selectedModel = models.find((m) => m.id === workload.model);
  const isInferred = (field: string) => inferredFields.includes(field);

  const handleProviderChange = (provider: ProviderId) => {
    const firstModel =
      models.find((m) => m.provider === provider && m.is_available_for_pricing) ??
      models.find((m) => m.provider === provider);
    onUpdate({ provider, model: firstModel ? firstModel.id : "" }, "provider");
  };

  const prefix = `wl-${workload.id}`;

  return (
    <section className="surface-card p-5 sm:p-6" aria-labelledby={`${prefix}-heading`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-navy-border pb-4">
        <div className="flex min-w-[220px] flex-1 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-brand-violet/35 bg-brand-violet/15 font-mono text-xs font-semibold text-content-primary">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="flex-1">
            <label htmlFor={`${prefix}-label`} className="sr-only">
              Workload {index + 1} name
            </label>
            <input
              id={`${prefix}-label`}
              type="text"
              value={workload.label}
              onChange={(e) => onUpdate({ label: e.target.value })}
              aria-invalid={Boolean(validationErrors.label)}
              className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-base font-semibold text-content-primary transition-colors hover:border-navy-border focus:border-brand-cyan focus:bg-navy-surface focus:outline-none"
              placeholder="e.g., Customer Support Bot"
            />
            {validationErrors.label && (
              <p className="mt-1 px-1.5 text-[11px] font-medium text-rose-400">{validationErrors.label}</p>
            )}
            <h3 id={`${prefix}-heading`} className="sr-only">
              {workload.label || `Workload ${index + 1}`}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-content-muted transition-colors hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={`Remove ${workload.label || `workload ${index + 1}`}`}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Remove
        </button>
      </div>

      {inferenceNote && (
        <div className="mb-4 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-100">
          <span className="font-semibold text-amber-300">AI extraction note:</span> {inferenceNote}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Provider */}
        <div>
          <label htmlFor={`${prefix}-provider`} className="field-label flex flex-wrap items-center">
            Provider {isInferred("provider") && <InferredBadge />}
          </label>
          <select
            id={`${prefix}-provider`}
            className="input-field"
            value={workload.provider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Model */}
        <div>
          <label htmlFor={`${prefix}-model`} className="field-label flex flex-wrap items-center">
            Model {isInferred("model") && <InferredBadge />}
          </label>
          <select
            id={`${prefix}-model`}
            className="input-field"
            value={workload.model}
            onChange={(e) => onUpdate({ model: e.target.value }, "model")}
          >
            {providerModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.display_name} ({m.size_tier})
                {!m.is_available_for_pricing ? " — pricing unavailable" : ""}
              </option>
            ))}
          </select>
          {selectedModel && (
            <div className="mt-1.5 space-y-0.5 font-mono text-[11px] text-content-muted">
              <p>
                {selectedModel.is_available_for_pricing
                  ? `${formatUsd(selectedModel.input_price_per_million)} in / ${formatUsd(selectedModel.output_price_per_million)} out per 1M`
                  : "Pricing unavailable — excluded from dollar totals"}
              </p>
              {selectedModel.is_available_for_pricing && (
                <p className="font-sans text-[10px] text-content-muted/85">
                  {selectedModel.cached_input_price_per_million !== null
                    ? `Cache >=${selectedModel.cache_min_prefix_tokens} tok`
                    : "No cache rate"}
                  {" • "}
                  {selectedModel.batch_discount_fraction !== null
                    ? `Batch ${Math.round(selectedModel.batch_discount_fraction * 100)}% off${!selectedModel.stacks_cache_and_batch ? " (no stack)" : ""}`
                    : "No Batch API"}
                  {selectedModel.provider === "deepseek" ? " • Peak rates" : ""}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Task type */}
        <div>
          <label htmlFor={`${prefix}-task`} className="field-label flex flex-wrap items-center">
            Task type {isInferred("task_type") && <InferredBadge />}
          </label>
          <select
            id={`${prefix}-task`}
            className="input-field"
            value={workload.task_type}
            onChange={(e) => onUpdate({ task_type: e.target.value as TaskType }, "task_type")}
          >
            {TASK_TYPE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-content-muted">
            {TASK_TYPE_OPTIONS.find((t) => t.value === workload.task_type)?.help}
          </p>
        </div>

        {/* Quality requirement */}
        <div>
          <label htmlFor={`${prefix}-quality`} className="field-label flex flex-wrap items-center">
            Quality bar {isInferred("quality_requirement") && <InferredBadge />}
          </label>
          <select
            id={`${prefix}-quality`}
            className="input-field"
            value={workload.quality_requirement}
            onChange={(e) =>
              onUpdate({ quality_requirement: e.target.value as QualityRequirement }, "quality_requirement")
            }
          >
            {QUALITY_OPTIONS.map((q) => (
              <option key={q.value} value={q.value}>
                {q.label}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-content-muted">
            {QUALITY_OPTIONS.find((q) => q.value === workload.quality_requirement)?.help}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Monthly requests */}
        <div>
          <label htmlFor={`${prefix}-reqs`} className="field-label flex flex-wrap items-center">
            Monthly requests {isInferred("monthly_requests") && <InferredBadge />}
          </label>
          <input
            id={`${prefix}-reqs`}
            type="number"
            min={0}
            step={1}
            value={workload.monthly_requests}
            onChange={(e) =>
              onUpdate({ monthly_requests: e.target.value === "" ? 0 : Number(e.target.value) }, "monthly_requests")
            }
            className="input-field font-mono tabular-nums"
            aria-invalid={Boolean(validationErrors.monthly_requests)}
          />
          {validationErrors.monthly_requests ? (
            <p className="mt-1 text-[11px] font-medium text-rose-400">{validationErrors.monthly_requests}</p>
          ) : (
            <p className="mt-1 text-[11px] text-content-muted">API calls per month</p>
          )}
        </div>

        {/* Avg input tokens */}
        <div>
          <label htmlFor={`${prefix}-in`} className="field-label flex flex-wrap items-center">
            Avg input tokens {isInferred("avg_input_tokens") && <InferredBadge />}
          </label>
          <input
            id={`${prefix}-in`}
            type="number"
            min={0}
            step={1}
            value={workload.avg_input_tokens}
            onChange={(e) =>
              onUpdate({ avg_input_tokens: e.target.value === "" ? 0 : Number(e.target.value) }, "avg_input_tokens")
            }
            className="input-field font-mono tabular-nums"
            aria-invalid={Boolean(validationErrors.avg_input_tokens)}
          />
          {validationErrors.avg_input_tokens ? (
            <p className="mt-1 text-[11px] font-medium text-rose-400">{validationErrors.avg_input_tokens}</p>
          ) : (
            <p className="mt-1 text-[11px] text-content-muted">Prompt + context per call</p>
          )}
        </div>

        {/* Avg output tokens */}
        <div>
          <label htmlFor={`${prefix}-out`} className="field-label flex flex-wrap items-center">
            Avg output tokens {isInferred("avg_output_tokens") && <InferredBadge />}
          </label>
          <input
            id={`${prefix}-out`}
            type="number"
            min={0}
            step={1}
            value={workload.avg_output_tokens}
            onChange={(e) =>
              onUpdate({ avg_output_tokens: e.target.value === "" ? 0 : Number(e.target.value) }, "avg_output_tokens")
            }
            className="input-field font-mono tabular-nums"
            aria-invalid={Boolean(validationErrors.avg_output_tokens)}
          />
          {validationErrors.avg_output_tokens ? (
            <p className="mt-1 text-[11px] font-medium text-rose-400">{validationErrors.avg_output_tokens}</p>
          ) : (
            <p className="mt-1 text-[11px] text-content-muted">Completion tokens/call</p>
          )}
        </div>

        {/* Repeated prefix % */}
        <div>
          <label htmlFor={`${prefix}-prefix`} className="field-label flex flex-wrap items-center">
            Repeated prefix % {isInferred("repeated_prefix_pct") && <InferredBadge />}
          </label>
          <input
            id={`${prefix}-prefix`}
            type="number"
            min={0}
            max={100}
            step={1}
            value={workload.repeated_prefix_pct}
            onChange={(e) =>
              onUpdate(
                { repeated_prefix_pct: e.target.value === "" ? 0 : Number(e.target.value) },
                "repeated_prefix_pct"
              )
            }
            className="input-field font-mono tabular-nums"
            aria-invalid={Boolean(validationErrors.repeated_prefix_pct)}
          />
          {validationErrors.repeated_prefix_pct ? (
            <p className="mt-1 text-[11px] font-medium text-rose-400">{validationErrors.repeated_prefix_pct}</p>
          ) : (
            <p className="mt-1 text-[11px] text-content-muted">System prompt share (0–100%)</p>
          )}
        </div>

        {/* Batch eligible % */}
        <div>
          <label htmlFor={`${prefix}-batch`} className="field-label flex flex-wrap items-center">
            24h batch % {isInferred("batch_eligible_pct") && <InferredBadge />}
          </label>
          <input
            id={`${prefix}-batch`}
            type="number"
            min={0}
            max={100}
            step={1}
            value={workload.batch_eligible_pct}
            onChange={(e) =>
              onUpdate(
                { batch_eligible_pct: e.target.value === "" ? 0 : Number(e.target.value) },
                "batch_eligible_pct"
              )
            }
            className="input-field font-mono tabular-nums"
            aria-invalid={Boolean(validationErrors.batch_eligible_pct)}
          />
          {validationErrors.batch_eligible_pct ? (
            <p className="mt-1 text-[11px] font-medium text-rose-400">{validationErrors.batch_eligible_pct}</p>
          ) : (
            <p className="mt-1 text-[11px] text-content-muted">Async jobs (0–100%)</p>
          )}
        </div>
      </div>
    </section>
  );
};

export const AddWorkloadButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} className="btn-secondary w-full border-dashed sm:w-auto">
    <Plus className="h-4 w-4 text-brand-cyan" aria-hidden="true" />
    Add workload line
  </button>
);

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
