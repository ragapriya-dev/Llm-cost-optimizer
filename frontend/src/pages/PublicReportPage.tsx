import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Check, Copy, Loader2, ShieldCheck } from "lucide-react";
import type { PublicReportResponse } from "../types/api";
import { useApp } from "../context/AppContext";
import { api, ApiError } from "../lib/api";
import { formatInt, formatQuality, formatTaskType, formatUsd } from "../lib/constants";
import { SavingsCharts } from "../components/SavingsCharts";
import { StatusBanner } from "../components/StatusBadges";
import { StatsCard } from "../components/StatsCard";

export const PublicReportPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const navigate = useNavigate();
  const { startFreshAudit } = useApp();
  const [fetchState, setFetchState] = useState<{
    reportId: string | undefined;
    report: PublicReportResponse | null;
    error: string | null;
  }>({ reportId: undefined, report: null, error: null });
  const [copied, setCopied] = useState(false);

  const loading = Boolean(reportId) && fetchState.reportId !== reportId;
  const report = fetchState.reportId === reportId ? fetchState.report : null;
  const error = fetchState.reportId === reportId ? fetchState.error : null;

  const handleRunOwnAudit = () => {
    startFreshAudit();
    navigate("/calculator");
  };

  useEffect(() => {
    if (!reportId) return;
    let cancelled = false;
    api
      .getPublicReport(reportId)
      .then((data) => {
        if (cancelled) return;
        setFetchState({ reportId, report: data, error: null });
        document.title = `Meterline Report: ${formatUsd(data.monthly_savings_usd, 0)}/mo Savings`;
      })
      .catch((err) => {
        if (cancelled) return;
        setFetchState({
          reportId,
          report: null,
          error: err instanceof ApiError ? err.message : "Report could not be loaded.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [reportId]);

  const handleCopy = async () => {
    try {
      const configured = import.meta.env.VITE_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ?? "";
      const safeConfigured =
        configured && (!configured.endsWith(".vercel.app") || configured === "https://llm-cost-optimizer-navy.vercel.app")
          ? configured
          : "";
      const origin =
        safeConfigured ||
        (window.location.hostname.endsWith(".vercel.app")
          ? "https://llm-cost-optimizer-navy.vercel.app"
          : window.location.origin);
      const url = reportId ? `${origin}/report/${reportId}` : window.location.href;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="surface-card p-12 text-center text-sm text-content-muted">
        <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-brand-cyan" />
        Loading public optimization report...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <StatusBanner tone="error" title="Report unavailable">
          {error ?? "This report link could not be found."}
        </StatusBanner>
        <button type="button" onClick={handleRunOwnAudit} className="btn-primary">
          Run Your Own Analysis
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-up space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-savings/35 bg-savings/10 px-3 py-1 text-xs font-semibold text-savings">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Public PII-free snapshot
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-content-primary">
            LLM Cost Optimization Report
          </h1>
          <p className="mt-1 font-mono text-xs text-content-muted">
            Report ID: {report.report_id} • Verified rates: {report.catalog_verification_date}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopy} className="btn-secondary !py-2 !text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-savings" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied link" : "Copy share URL"}
          </button>
          <button type="button" onClick={handleRunOwnAudit} className="btn-primary !py-2 !text-xs">
            Run Your Own Audit
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatsCard label="Current monthly" value={formatUsd(report.current_monthly_spend_usd)} />
        <StatsCard label="Optimized monthly" value={formatUsd(report.optimized_monthly_spend_usd)} tone="savings" />
        <StatsCard label="Monthly savings" value={formatUsd(report.monthly_savings_usd)} tone="savings" />
        <StatsCard label="Annual savings" value={formatUsd(report.annual_savings_usd, 0)} />
        <StatsCard label="Savings %" value={`${report.savings_pct.toFixed(1)}%`} tone="savings" />
      </section>

      <SavingsCharts
        currentSpend={report.current_monthly_spend_usd}
        optimizedSpend={report.optimized_monthly_spend_usd}
        levers={report.levers}
      />

      <section className="surface-card overflow-hidden">
        <div className="border-b border-navy-border bg-navy-surface px-5 py-4">
          <h2 className="text-base font-semibold text-content-primary">Workloads included</h2>
          <p className="text-xs text-content-muted">
            Displays workload models, volumes, and calculated savings only. No email, company name, or private metadata is ever exposed.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-navy-border text-left text-xs">
            <thead className="bg-navy-surface/60 text-content-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Workload</th>
                <th className="px-4 py-3 font-semibold">Volume / Tokens</th>
                <th className="px-4 py-3 font-semibold">Current Model</th>
                <th className="px-4 py-3 font-semibold">Recommended</th>
                <th className="px-4 py-3 text-right font-semibold">Monthly Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-border/70 bg-navy-card">
              {report.workloads.map((w, idx) => (
                <tr key={idx} className="transition-colors hover:bg-navy-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-content-primary">{w.label}</p>
                    <p className="text-content-muted">
                      {formatTaskType(w.task_type)} • {formatQuality(w.quality_requirement)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-content-secondary tabular-nums">
                    {formatInt(w.monthly_requests)} req/mo
                    <br />
                    {formatInt(w.avg_input_tokens)} in / {formatInt(w.avg_output_tokens)} out
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-content-secondary">
                    {w.current_model_display}
                    <br />
                    <span className="font-mono text-content-muted">{formatUsd(w.current_monthly_cost_usd)}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-content-secondary">
                    {w.recommended_model_display ?? "Unavailable"}
                    <br />
                    <span className="font-mono text-savings">{formatUsd(w.optimized_monthly_cost_usd)}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-savings tabular-nums">
                    {formatUsd(w.monthly_savings_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-content-muted">{report.meterline_discount_disclosure}</p>
    </div>
  );
};
