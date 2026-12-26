import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { useApp } from "../context/useApp";
import { createDefaultWorkload } from "../lib/constants";
import { StatusBanner, StepProgress } from "../components/StatusBadges";
import { AddWorkloadButton, WorkloadEditorCard } from "../components/WorkloadEditorCard";
import { validateWorkloads } from "../utils/workloadValidation";

export const CalculatorPage: React.FC = () => {
  const { catalog, catalogLoading, catalogError, catalogSource, reloadCatalog, draft, lastSavedAt, calculatorResetCount, updateWorkload, addWorkload, removeWorkload, resetDraft } = useApp();
  const [errorsState, setErrorsState] = useState<{
    resetCount: number;
    map: Record<string, Record<string, string>>;
  }>({ resetCount: calculatorResetCount, map: {} });
  const errors = errorsState.resetCount === calculatorResetCount ? errorsState.map : {};
  const navigate = useNavigate();

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateWorkloads(draft.workloads, catalog?.models ?? []);
    setErrorsState({ resetCount: calculatorResetCount, map: validation });
    if (Object.keys(validation).length > 0) return;
    navigate("/review");
  };

  return (
    <div className="animate-fade-up">
      <StepProgress activeStep={1} />

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-content-primary">Workload Builder</h1>
          <p className="mt-2 max-w-2xl text-content-muted">
            Add every production LLM workload line. Drafts save automatically to your browser so you never lose input when navigating or reloading.
          </p>
          {lastSavedAt && (
            <p className="mt-1.5 font-mono text-[11px] text-savings">
              Draft saved locally • {lastSavedAt}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/intake" className="btn-secondary !py-2 !text-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            Use AI Intake Instead
          </Link>
          <button type="button" onClick={resetDraft} className="btn-secondary !py-2 !text-xs">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Draft
          </button>
        </div>
      </div>

      {catalogLoading && (
        <div className="surface-card p-10 text-center text-sm text-content-muted">
          Loading verified provider pricing catalog...
        </div>
      )}

      {!catalogLoading && catalogError && (
        <StatusBanner tone="error" title="Could not load model catalog">
          <p>{catalogError}</p>
          <button type="button" onClick={reloadCatalog} className="btn-secondary mt-3 !py-1.5 !text-xs">
            Retry
          </button>
        </StatusBanner>
      )}

      {!catalogLoading && catalog && catalogSource === "local_snapshot" && (
        <div className="mb-5">
          <StatusBanner tone="info" title="Using bundled verified pricing snapshot">
            Backend API was unreachable, so Meterline loaded the verified {catalog.verification_date} pricing snapshot locally. Calculations remain 100% deterministic.
          </StatusBanner>
        </div>
      )}

      {!catalogLoading && catalog && (
        <form onSubmit={handleContinue} className="space-y-5" noValidate>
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
              onUpdate={(patch, clearField) => {
                updateWorkload(w.id, patch, clearField);
                if (errors[w.id]) {
                  setErrorsState((prev) => ({
                    resetCount: calculatorResetCount,
                    map: {
                      ...(prev.resetCount === calculatorResetCount ? prev.map : {}),
                      [w.id]: {},
                    },
                  }));
                }
              }}
              onRemove={() => removeWorkload(w.id)}
              validationErrors={errors[w.id]}
            />
          ))}

          {Object.keys(errors).some((k) => Object.keys(errors[k]).length > 0) && (
            <StatusBanner tone="error" title="Fix validation errors before continuing">
              Please check the highlighted numeric fields above. Token counts and requests must be 0 or greater, and percentages must be between 0 and 100.
            </StatusBanner>
          )}

          <div className="flex flex-col gap-3 border-t border-navy-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <AddWorkloadButton onClick={() => addWorkload(createDefaultWorkload(draft.workloads.length + 1))} />
            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-xs text-content-muted sm:inline">
                Pricing verified {catalog.verification_date}
              </span>
              <button type="submit" className="btn-primary w-full sm:w-auto">
                Continue to Review
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
