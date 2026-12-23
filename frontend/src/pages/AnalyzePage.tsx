import React from "react";
import { ArrowRight, Bell, SlidersHorizontal, Sparkles } from "lucide-react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { LinkButton } from "../components/Button";
import { SectionHeading } from "../components/SectionHeading";

export const AnalyzePage: React.FC = () => {
  useDocumentTitle("Analyze LLM Costs — Meterline");

  return (
    <div className="animate-fade-up space-y-8 py-2">
      <SectionHeading
        eyebrow="Start analysis"
        title="Choose how you want to enter your workloads"
        description="Both paths route through an editable review screen before running the deterministic cost engine. Nothing is calculated silently."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <article className="surface-card group flex flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-violet/55 sm:p-8">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-navy-border bg-navy-surface text-brand-cyan">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-content-primary">Manual workload builder</h2>
            <p className="mt-2 text-sm leading-relaxed text-content-muted">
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

        <article className="surface-card group flex flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/55 sm:p-8">
          <div>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-bold text-content-primary">Plain-English AI intake</h2>
            <p className="mt-2 text-sm leading-relaxed text-content-muted">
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
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-savings" aria-hidden="true" />
          <p className="text-sm text-content-muted">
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
