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
import { optimizeWorkloadsLocal } from "../utils/costEngine";
import { formatInt, formatQuality, formatTaskType, formatUsd } from "../lib/constants";
import { StatusBanner, StepProgress } from "../components/StatusBadges";
import { SavingsCharts } from "../components/SavingsCharts";
import { EmailCaptureCard, PriceAlertCard } from "../components/LeadAndAlertForms";
import { StatsCard } from "../components/StatsCard";

export const ResultsPage: React.FC = () => {
  const { draft, lastResult, calculationSource, setLastResult } = useApp();
  const [fetchState, setFetchState] = useState<{
    workloadsRef: typeof draft.workloads | null;
    error: string | null;
  }>({ workloadsRef: null, error: null });
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const shouldAutoFetch = !lastResult && draft.reviewedConfirmed && draft.workloads.length > 0;
  const settledForCurrent = fetchState.workloadsRef === draft.workloads;
  const loading = shouldAutoFetch && !settledForCurrent;
  const error = shouldAutoFetch && settledForCurrent ? fetchState.error : null;

  useEffect(() => {
    if (!shouldAutoFetch) return;
    let cancelled = false;
    const workloadsSnapshot = draft.workloads;
    api
      .optimize(workloadsSnapshot)
      .then((res) => {
        if (cancelled) return;
        setFetchState({ workloadsRef: workloadsSnapshot, error: null });
        setLastResult(res, "api");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 0) {
          setFetchState({ workloadsRef: workloadsSnapshot, error: null });
          setLastResult(optimizeWorkloadsLocal(workloadsSnapshot), "local_snapshot");
        } else {
          setFetchState({
            workloadsRef: workloadsSnapshot,
            error: err instanceof ApiError ? err.message : "Could not calculate results.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [shouldAutoFetch, draft.workloads, setLastResult]);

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
          <h1 className="text-xl font-bold text-content-primary">Review your workloads first</h1>
          <p className="mt-2 text-sm text-content-muted">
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
        <div className="surface-card p-12 text-center text-sm text-content-muted">
          <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-brand-cyan" />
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
    <div className="animate-fade-up space-y-8">
      <StepProgress activeStep={3} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-content-primary">Optimization Results</h1>
          <p className="mt-1.5 text-sm text-content-muted">
            Exact deterministic calculation verified against official provider list pricing ({r.catalog_verification_date}).
            {calculationSource && (
              <span className="ml-2 inline-flex rounded-md border border-navy-border bg-navy-surface px-2 py-0.5 font-mono text-[10px] font-medium text-brand-cyan">
                {calculationSource === "api" ? "Backend Decimal engine" : "Local verified snapshot"}
              </span>
            )}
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
        <StatsCard label="Current monthly" value={formatUsd(r.current_monthly_spend_usd)} />
        <StatsCard label="Optimized monthly" value={formatUsd(r.optimized_monthly_spend_usd)} tone="savings" />
        <StatsCard label="Monthly savings" value={formatUsd(r.monthly_savings_usd)} tone="savings" />
        <StatsCard label="Annual savings" value={formatUsd(r.annual_savings_usd, 0)} />
        <StatsCard label="Savings %" value={`${r.savings_pct.toFixed(1)}%`} tone="savings" />
      </section>

      {/* Meterline Committed-Capacity Summary (always transparently disclosed separately from list levers) */}
      <section className="surface-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-cyan">
            Optional: Meterline Committed Capacity (20% off optimized list spend)
          </p>
          <p className="mt-1 text-sm text-content-secondary">
            Projected spend with committed capacity:{" "}
            <span className="font-mono font-bold text-savings tabular-nums">
              {formatUsd(r.meterline_monthly_spend_usd)}/mo
            </span>{" "}
            ({formatUsd(r.meterline_additional_savings_usd)}/mo additional illustrative saving).
          </p>
          <p className="mt-1 text-xs text-content-muted">{r.meterline_discount_disclosure}</p>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-content-muted">
            Total w/ Meterline
          </p>
          <p className="font-mono text-xl font-bold text-savings tabular-nums">
            {formatUsd(r.total_with_meterline_monthly_savings_usd)}/mo
          </p>
          <p className="text-[11px] text-content-muted">combined saving</p>
        </div>
      </section>

      {/* High-savings (> $1,000/mo) Meterline Committed-Capacity Callout */}
      {r.show_meterline_cta && (
        <section className="rounded-2xl border border-brand-violet/45 bg-gradient-to-br from-navy-card via-[#141C36] to-[#0D2129] p-6 sm:p-8 shadow-[0_14px_38px_rgba(3,7,18,0.5)]">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-savings/35 bg-savings/10 px-3 py-1 text-xs font-semibold text-savings">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Meterline Committed Capacity
              </div>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-content-primary">
                Unlock an additional {formatUsd(r.meterline_additional_savings_usd)}/mo with Meterline
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-content-secondary">
                You already qualify for over $1,000/mo in list-price optimizations ({formatUsd(r.monthly_savings_usd)}/mo). With a flat 20% committed-capacity assumption off optimized list spend, projected spend drops to{" "}
                <span className="font-mono font-semibold text-savings">
                  {formatUsd(r.meterline_monthly_spend_usd)}/mo
                </span>{" "}
                ({formatUsd(r.total_with_meterline_monthly_savings_usd)}/mo total reduction).
              </p>
              <p className="mt-3 text-xs text-content-muted">
                Disclosure: {r.meterline_discount_disclosure}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 lg:col-span-4 lg:items-end">
              <a href="#save-report" className="btn-primary w-full !px-5 !py-3 lg:w-auto">
                Request Committed Pricing
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <span className="text-xs text-content-muted">Saves your report first — no obligation</span>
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
          <h2 id="workloads-breakdown-heading" className="text-xl font-bold text-content-primary">
            Per-workload recommendations
          </h2>
          <p className="mt-1 text-sm text-content-muted">
            Each workload compares the top three defensible models that meet your task type and quality bar.
          </p>
        </div>

        {r.workloads.map((w) => (
          <article key={w.id} className="surface-card overflow-hidden">
            <div className="flex flex-col gap-4 border-b border-navy-border bg-navy-surface/80 p-5 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-content-primary">{w.label}</h3>
                  <span className="rounded-md border border-navy-border bg-navy-card px-2 py-0.5 text-[11px] font-medium text-content-secondary">
                    {formatTaskType(w.task_type)}
                  </span>
                  <span className="rounded-md border border-brand-violet/35 bg-brand-violet/10 px-2 py-0.5 text-[11px] font-medium text-content-secondary">
                    {formatQuality(w.quality_requirement)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-content-secondary">{w.recommendation_explanation}</p>
                <p className="mt-1 font-mono text-xs text-content-muted">
                  {formatInt(w.monthly_requests)} req/mo • {formatInt(w.avg_input_tokens)} in / {formatInt(w.avg_output_tokens)} out • {w.repeated_prefix_pct}% prefix • {w.batch_eligible_pct}% batch
                </p>
              </div>
              {w.pricing_available ? (
                <div className="shrink-0 sm:text-right">
                  <p className="font-mono text-xs text-content-muted">
                    {formatUsd(w.current_monthly_cost_usd)} →{" "}
                    <span className="font-semibold text-savings">{formatUsd(w.optimized_monthly_cost_usd)}</span>
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold text-savings tabular-nums">
                    Save {formatUsd(w.monthly_savings_usd)}/mo
                  </p>
                </div>
              ) : (
                <span className="rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-300">
                  Pricing unavailable
                </span>
              )}
            </div>

            {w.pricing_available && (
              <div className="space-y-5 p-5">
                <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-navy-border bg-navy-surface p-3.5">
                    <span className="text-content-muted">1. Model downgrade</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-brand-violet tabular-nums">
                      {formatUsd(w.levers.model_downgrade_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-content-muted">
                      {w.current_model_display} → {w.recommended_model_display}
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-border bg-navy-surface p-3.5">
                    <span className="text-content-muted">2. Task routing</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-brand-cyan tabular-nums">
                      {formatUsd(w.levers.routing_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-content-muted">
                      {w.routing?.applied
                        ? `${w.routing.primary_share_pct}% primary / ${w.routing.routed_share_pct}% ${w.routing.routed_model}`
                        : "Not applied"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-navy-border bg-navy-surface p-3.5">
                    <span className="text-content-muted">3. Prompt caching</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-savings tabular-nums">
                      {formatUsd(w.levers.prompt_caching_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-content-muted">{w.caching_note}</p>
                  </div>
                  <div className="rounded-xl border border-navy-border bg-navy-surface p-3.5">
                    <span className="text-content-muted">4. Batch processing</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-content-primary tabular-nums">
                      {formatUsd(w.levers.batch_processing_usd)}
                    </p>
                    <p className="mt-1 text-[11px] text-content-muted">{w.batch_note}</p>
                  </div>
                </div>

                {w.stacking_note && (
                  <p className="rounded-xl border border-navy-border bg-navy-surface px-3.5 py-2.5 text-xs text-content-secondary">
                    <span className="font-semibold text-brand-cyan">Stacking rule:</span> {w.stacking_note}
                  </p>
                )}

                {w.top_options.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-content-muted">
                      Top {w.top_options.length} defensible model options
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-navy-border">
                      <table className="min-w-full divide-y divide-navy-border text-left text-xs">
                        <thead className="bg-navy-surface text-content-muted">
                          <tr>
                            <th className="px-3.5 py-2.5 font-semibold">Provider &amp; Model</th>
                            <th className="px-3.5 py-2.5 text-right font-semibold">Monthly Cost</th>
                            <th className="px-3.5 py-2.5 text-right font-semibold">Savings vs Current</th>
                            <th className="px-3.5 py-2.5 font-semibold">Quality Tier</th>
                            <th className="px-3.5 py-2.5 font-semibold">Key Trade-off</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-navy-border/70 bg-navy-card">
                          {w.top_options.map((opt) => (
                            <tr key={`${w.id}-${opt.model}`} className="transition-colors hover:bg-navy-elevated/40">
                              <td className="whitespace-nowrap px-3.5 py-2.5 font-medium text-content-primary">
                                <a
                                  href={opt.official_source_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="transition-colors hover:text-brand-cyan hover:underline"
                                >
                                  {opt.provider_name} — {opt.display_name}
                                </a>
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-content-primary tabular-nums">
                                {formatUsd(opt.monthly_cost_usd)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-savings tabular-nums">
                                {formatUsd(opt.savings_vs_current_usd)}
                              </td>
                              <td className="px-3.5 py-2.5">
                                <a
                                  href={opt.quality_evidence_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex rounded border border-navy-border bg-navy-surface px-1.5 py-0.5 font-medium capitalize text-content-secondary transition-colors hover:border-brand-cyan"
                                >
                                  {opt.quality_tier}
                                </a>
                              </td>
                              <td className="px-3.5 py-2.5 text-content-muted">{opt.tradeoff}</td>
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
        <h2 className="text-base font-semibold text-content-primary">
          Documented optimization sequence &amp; disclosures
        </h2>
        <ol className="mt-3 space-y-2 text-xs leading-relaxed text-content-muted">
          {r.optimization_sequence.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <p className="mt-4 border-t border-navy-border pt-3 text-xs text-content-muted">
          <strong className="text-content-secondary">Meterline committed-capacity disclosure:</strong>{" "}
          {r.meterline_discount_disclosure}
        </p>
      </section>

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
