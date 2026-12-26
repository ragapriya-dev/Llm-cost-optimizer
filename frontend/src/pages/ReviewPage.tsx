import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Calculator, Loader2, Sparkles } from "lucide-react";
import { useApp } from "../context/useApp";
import { api, ApiError } from "../lib/api";
import { optimizeWorkloadsLocal } from "../utils/costEngine";
import { createDefaultWorkload } from "../lib/constants";
import { StatusBanner, StepProgress } from "../components/StatusBadges";
import { AddWorkloadButton, WorkloadEditorCard } from "../components/WorkloadEditorCard";
import { validateWorkloads } from "../utils/workloadValidation";

export const ReviewPage: React.FC = () => {
  const {
    catalog,
    catalogLoading,
    catalogError,
    draft,
    updateWorkload,
    addWorkload,
    removeWorkload,
    confirmReview,
    setLastResult,
  } = useApp();
  const [errors, setErrors] = useState<Record<string, Record<string, string>>>({});
  const [calculating, setCalculating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const navigate = useNavigate();

  const totalInferredFields = Object.values(draft.inferredMap).reduce((sum, list) => sum + list.length, 0);

  const handleConfirmAndCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWorkloads(draft.workloads, catalog?.models ?? []);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setCalculating(true);
    setApiError(null);
    try {
      const result = await api.optimize(draft.workloads);
      confirmReview();
      setLastResult(result, "api");
      navigate("/results");
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        // Backend unreachable: fall back honestly to the identical verified local deterministic engine.
        const localResult = optimizeWorkloadsLocal(draft.workloads);
        confirmReview();
        setLastResult(localResult, "local_snapshot");
        navigate("/results");
      } else {
        setApiError(err instanceof ApiError ? err.message : "Failed to calculate optimization results.");
      }
    } finally {
      setCalculating(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <StepProgress activeStep={2} />

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-content-primary">
            Review &amp; Confirm Workloads
          </h1>
          <p className="mt-2 max-w-2xl text-content-muted">
            Verify every workload parameter before running the deterministic cost engine. Costs are never calculated until you confirm below.
          </p>
        </div>
        <Link to={draft.source === "ai" ? "/intake" : "/calculator"} className="btn-secondary !py-2 !text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Input
        </Link>
      </div>

      {draft.source === "ai" && totalInferredFields > 0 && (
        <div className="mb-6">
          <StatusBanner tone="warning" title={`${totalInferredFields} field(s) were inferred by AI — please review`}>
            <p className="flex flex-wrap items-center gap-1">
              Fields marked with{" "}
              <span className="inline-flex items-center gap-1 rounded border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                Inferred
              </span>{" "}
              were estimated rather than stated verbatim. Editing a field clears its inferred indicator.
            </p>
            {draft.assumptionsSummary && (
              <p className="mt-1.5 text-xs opacity-90">{draft.assumptionsSummary}</p>
            )}
          </StatusBanner>
        </div>
      )}

      {catalogLoading && (
        <div className="surface-card p-10 text-center text-sm text-content-muted">
          Loading provider catalog...
        </div>
      )}
      {!catalogLoading && catalogError && (
        <StatusBanner tone="error" title="Catalog unavailable">{catalogError}</StatusBanner>
      )}

      {!catalogLoading && catalog && (
        <form onSubmit={handleConfirmAndCalculate} className="space-y-5" noValidate>
          {draft.workloads.map((w, idx) => (
            <WorkloadEditorCard
              key={w.id}
              workload={w}
              index={idx}
              providers={catalog.providers}
              models={catalog.models}
              inferredFields={draft.inferredMap[w.id]}
              inferenceNote={draft.inferenceNotesMap[w.id]}
              canRemove={draft.workloads.length > 1}
              onUpdate={(patch, clearField) => updateWorkload(w.id, patch, clearField)}
              onRemove={() => removeWorkload(w.id)}
              validationErrors={errors[w.id]}
            />
          ))}

          {apiError && <StatusBanner tone="error" title="Calculation failed">{apiError}</StatusBanner>}

          <div className="flex flex-col gap-3 border-t border-navy-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <AddWorkloadButton onClick={() => addWorkload(createDefaultWorkload(draft.workloads.length + 1))} />
            <button type="submit" disabled={calculating} className="btn-primary w-full !px-5 !py-3 sm:w-auto">
              {calculating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  Confirm &amp; Calculate Savings
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
