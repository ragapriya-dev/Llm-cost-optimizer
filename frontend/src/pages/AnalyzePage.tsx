import React from "react";
import { ArrowRight, Bell, SlidersHorizontal, Sparkles } from "lucide-react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { LinkButton } from "../components/Button";
import { SectionHeading } from "../components/SectionHeading";

export const AnalyzePage: React.FC = () => {
  useDocumentTitle("Analyze LLM Costs — Meterline");

  return (
    <div className="space-y-8 py-4">
      <SectionHeading
        eyebrow="Start analysis"
        title="Choose how you want to enter your workloads"
        description="Both paths route through an editable review screen before running the deterministic cost engine. Nothing is calculated silently."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <article className="surface-card flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-ink-900">
              <SlidersHorizontal className="h-5 w-5 text-savings" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-ink-900">Manual workload builder</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Select providers, models, token volumes, task types, quality requirements, caching prefixes, and batch eligibility directly. Works 100% without any LLM API key.
            </p>
          </div>
          <div className="mt-6">
            <LinkButton to="/calculator" variant="primary" size="md" className="w-full sm:w-auto">
              Open Workload Builder
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </article>

        <article className="surface-card flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-ink-900">Plain-English AI intake</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Describe your AI stack in natural language. A guarded server-side LLM extracts structured fields, flags every inferred value visibly, and hands control back to you for review.
            </p>
          </div>
          <div className="mt-6">
            <LinkButton to="/intake" variant="secondary" size="md" className="w-full sm:w-auto">
              Describe in Plain English
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </LinkButton>
          </div>
        </article>
      </div>

      <div className="surface-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Bell className="mt-0.5 h-4 w-4 text-savings shrink-0" aria-hidden="true" />
          <p className="text-sm text-slate-600">
            Already optimized? Subscribe to provider price-drop alerts to hear when token rates drop.
          </p>
        </div>
        <LinkButton to="/alerts" variant="ghost" size="sm">
          Price-drop alerts
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </LinkButton>
      </div>
    </div>
  );
};
