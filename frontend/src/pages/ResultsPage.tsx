import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Share2,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { api, ApiError } from "../lib/api";
import { formatInt, formatQuality, formatTaskType, formatUsd } from "../lib/constants";
import { StatusBanner, StepProgress } from "../components/StatusBadges";
import { SavingsCharts } from "../components/SavingsCharts";
import { EmailCaptureCard, PriceAlertCard } from "../components/LeadAndAlertForms";

export const ResultsPage: React.FC = () => {
  const { draft, lastResult, setLastResult } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // If user arrives directly on /results after confirming review previously, recalculate cleanly.
  useEffect(() => {
    if (!lastResult && draft.reviewedConfirmed && draft.workloads.length > 0) {
      setLoading(true);
      setError(null);
      api
        .optimize(draft.workloads)
        .then((res) => setLastResult(res))
        .catch((err) => setError(err instanceof ApiError ? err.message : "Could not calculate results."))
        .finally(() => setLoading(false));
    }
  }, [lastResult, draft.reviewedConfirmed, draft.workloads, setLastResult]);

  const handleQuickShare = async () => {
    setShareLoading(true);
    setShareError(null);
    try {
      const created = await api.createReport(draft.workloads);
      setReportId(created.report_id);
      setShareUrl(created.share_url);
    } catch (err) {
      setShareError(err instanceof ApiError ? err.message : "Could not create shareable report.");
    } finally {
      setShareLoading(false);
    }
  };

  const handleCopyShare = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!draft.reviewedConfirmed && !lastResult) {
    return (
      <div>
        <StepProgress activeStep={3} />
        <div className="surface-card mx-auto max-w-xl p-8 text-center">
          <h1 className="text-xl font-bold text-ink-900">Review your workloads first</h1>
          <p className="mt-2 text-sm text-slate-600">
            Meterline never calculates costs silently before you confirm your workload parameters and any AI-inferred values.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/review" className="btn-primary">
              Go to Review
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to="/calculator" className="btn-secondary">
              Edit Workloads
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div>
        <StepProgress activeStep={3} />
        <div className="surface-card p-12 text-center text-sm text-slate-500">
          <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-savings" />
          Running deterministic cost engine...
        </div>
      </div>
    );
  }

  if (error || !lastResult) {
    return (
      <div>
        <StepProgress activeStep={3} />
        <StatusBanner tone="error" title="Could not load results">
          {error ?? "No optimization results available."}
          <div className="mt-3">
            <Link to="/review" className="btn-secondary !py-1.5 !text-xs">Return to Review</Link>
          </div>
        </StatusBanner>
      </div>
    );
  }

  const r = lastResult;

  return (
    <div className="space-y-8">
      <StepProgress activeStep={3} />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-ink-900">Optimization Results</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Exact deterministic calculation verified against official provider list pricing ({r.catalog_verification_date}).
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/review" className="btn-secondary !py-2 !text-xs">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Assumptions
          </Link>
          <button type="button" onClick={handleQuickShare} disabled={shareLoading} className="btn-primary !py-2 !text-xs">
            {shareLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
            Create Shareable Link
          </button>
        </div>
      </div>

      {shareError && (
        <StatusBanner tone="warning" title="Share link requires Supabase configuration">
          {shareError}
        </StatusBanner>
      )}

      {shareUrl && (
        <StatusBanner tone="success" title="Public PII-free shareable report ready">
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input type="text" readOnly value={shareUrl} className="input-field font-mono text-xs" aria-label="Public report link" />
            <button type="button" onClick={handleCopyShare} className="btn-secondary shrink-0 !py-1.5 !text-xs">
              {copied ? <Check className="h-3.5 w-3.5 text-savings" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            {reportId && (
              <Link to={`/report/${reportId}`} className="btn-primary shrink-0 !py-1.5 !text-xs">
                View Public Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </StatusBanner>
      )}

      {r.has_unavailable_pricing && (
        <StatusBanner tone="warning" title="One or more models had unavailable pricing">
          Those workloads are excluded from dollar totals rather than assumed $0. Check the workload cards below for details.
        </StatusBanner>
      )}

      {/* Headline Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" aria-label="Headline cost metrics">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current monthly</p>
          <p className="mt-2 font-mono text-2xl font-bold text-ink-900 tabular-nums">
            {formatUsd(r.current_monthly_spend_usd)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Optimized monthly</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings tabular-nums">
            {formatUsd(r.optimized_monthly_spend_usd)}
          </p>
        </div>
        <div className="surface-card border-emerald-200 bg-emerald-50/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Monthly savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings-dark tabular-nums">
            {formatUsd(r.monthly_savings_usd)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Annual savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-ink-900 tabular-nums">
            {formatUsd(r.annual_savings_usd, 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Savings %</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings tabular-nums">
            {r.savings_pct.toFixed(1)}%
          </p>
        </div>
      </section>

      {/* High-savings (> $1,000/mo) Meterline Committed-Capacity Callout */}
      {r.show_meterline_cta && (
        <section className="rounded-2xl border border-emerald-300 bg-ink-900 p-6 text-white sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Meterline Committed Capacity
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight">
                Unlock an additional {formatUsd(r.meterline_additional_savings_usd)}/mo with Meterline
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                You already qualify for over $1,000/mo in list-price optimizations ({formatUsd(r.monthly_savings_usd)}/mo). With a flat 20% committed-capacity assumption off optimized list spend, projected spend drops to{" "}
                <span className="font-mono font-semibold text-emerald-300">
                  {formatUsd(r.meterline_monthly_spend_usd)}/mo
                </span>{" "}
                ({formatUsd(r.total_with_meterline_monthly_savings_usd)}/mo total reduction).
              </p>
              <p className="mt-3 text-xs text-slate-400">
                Disclosure: {r.meterline_discount_disclosure}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 lg:col-span-4 lg:items-end">
              <a href="#save-report" className="btn-emerald w-full lg:w-auto !px-5 !py-3">
                Request Committed Pricing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <span className="text-xs text-slate-400">Saves your report first — no obligation</span>
            </div>
          </div>
        </section>
      )}

      {/* Low-savings (< $50/mo) honest alert callout */}
      {r.show_low_savings_alert_cta && (
        <div className="space-y-4">
          <StatusBanner tone="info" title="Honest assessment: your stack is already lean">
            Your workloads show under $50/mo in available list-price savings ({formatUsd(r.monthly_savings_usd)}/mo). We won&apos;t invent artificial discounts—instead, sign up below to get alerted when providers lower token prices.
          </StatusBanner>
          <PriceAlertCard currentMonthlySpendUsd={r.current_monthly_spend_usd} compact />
        </div>
      )}

      {/* Charts */}
      <SavingsCharts
        currentSpend={r.current_monthly_spend_usd}
        optimizedSpend={r.optimized_monthly_spend_usd}
        levers={r.levers}
      />

      {/* Per-workload breakdown + Top 3 defensible model options */}
      <section className="space-y-5" aria-labelledby="workloads-breakdown-heading">
        <div>
          <h2 id="workloads-breakdown-heading" className="text-xl font-bold text-ink-900">
            Per-workload recommendations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Each workload compares the top three defensible models that meet your task type and quality bar.
          </p>
        </div>

        {r.workloads.map((w) => (
          <article key={w.id} className="surface-card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-ink-900">{w.label}</h3>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {formatTaskType(w.task_type)}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {formatQuality(w.quality_requirement)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{w.recommendation_explanation}</p>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  {formatInt(w.monthly_requests)} req/mo • {formatInt(w.avg_input_tokens)} in / {formatInt(w.avg_output_tokens)} out • {w.repeated_prefix_pct}% prefix • {w.batch_eligible_pct}% batch
                </p>
              </div>
              {w.pricing_available ? (
                <div className="shrink-0 sm:text-right">
                  <p className="font-mono text-xs text-slate-500">
                    {formatUsd(w.current_monthly_cost_usd)} →{" "}
                    <span className="font-semibold text-savings">{formatUsd(w.optimized_monthly_cost_usd)}</span>
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-savings-dark tabular-nums">
                    Save {formatUsd(w.monthly_savings_usd)}/mo
                  </p>
                </div>
              ) : (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  Pricing unavailable
                </span>
              )}
            </div>

            {w.pricing_available && (
              <div className="p-5 space-y-5">
                {/* Lever pills */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <span className="text-slate-500">1. Model downgrade</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-ink-900 tabular-nums">
                      {formatUsd(w.levers.model_downgrade_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {w.current_model_display} → {w.recommended_model_display}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <span className="text-slate-500">2. Task routing</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-ink-900 tabular-nums">
                      {formatUsd(w.levers.routing_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {w.routing?.applied
                        ? `${w.routing.primary_share_pct}% primary / ${w.routing.routed_share_pct}% ${w.routing.routed_model}`
                        : "Not applied"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <span className="text-slate-500">3. Prompt caching</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-ink-900 tabular-nums">
                      {formatUsd(w.levers.prompt_caching_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">{w.caching_note}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <span className="text-slate-500">4. Batch processing</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-ink-900 tabular-nums">
                      {formatUsd(w.levers.batch_processing_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">{w.batch_note}</p>
                  </div>
                </div>

                {w.stacking_note && (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-semibold text-ink-900">Stacking rule:</span> {w.stacking_note}
                  </p>
                )}

                {/* Top 3 defensible model options table */}
                {w.top_options.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Top {w.top_options.length} defensible model options
                    </h4>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-3.5 py-2.5 font-semibold">Provider &amp; Model</th>
                            <th className="px-3.5 py-2.5 font-semibold text-right">Monthly Cost</th>
                            <th className="px-3.5 py-2.5 font-semibold text-right">Savings vs Current</th>
                            <th className="px-3.5 py-2.5 font-semibold">Quality Tier</th>
                            <th className="px-3.5 py-2.5 font-semibold">Key Trade-off</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {w.top_options.map((opt) => (
                            <tr key={`${w.id}-${opt.model}`}>
                              <td className="px-3.5 py-2.5 font-medium text-ink-900 whitespace-nowrap">
                                <a
                                  href={opt.official_source_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline"
                                >
                                  {opt.provider_name} — {opt.display_name}
                                </a>
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-ink-900">
                                {formatUsd(opt.monthly_cost_usd)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-savings">
                                {formatUsd(opt.savings_vs_current_usd)}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <a
                                  href={opt.quality_evidence_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-medium capitalize text-slate-700 hover:border-savings"
                                >
                                  {opt.quality_tier}
                                </a>
                              </td>
                              <td className="px-3.5 py-2.5 text-slate-600">{opt.tradeoff}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </article>
        ))}
      </section>

      {/* Optimization sequence explanation */}
      <section className="surface-card p-6">
        <h2 className="text-base font-semibold text-ink-900">Documented optimization sequence &amp; disclosures</h2>
        <ol className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
          {r.optimization_sequence.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <strong>Meterline committed-capacity disclosure:</strong> {r.meterline_discount_disclosure}
        </p>
      </section>

      {/* Lead capture / Save & Email Report */}
      <div id="save-report">
        <EmailCaptureCard
          workloads={draft.workloads}
          existingReportId={reportId}
          onReportCreated={(id, url) => {
            setReportId(id);
            setShareUrl(url);
          }}
        />
      </div>
    </div>
  );
};
