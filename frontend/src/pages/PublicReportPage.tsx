import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, Copy, Loader2, ShieldCheck } from "lucide-react";
import type { PublicReportResponse } from "../types/api";
import { api, ApiError } from "../lib/api";
import { formatInt, formatQuality, formatTaskType, formatUsd } from "../lib/constants";
import { SavingsCharts } from "../components/SavingsCharts";
import { StatusBanner } from "../components/StatusBadges";

export const PublicReportPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const [report, setReport] = useState<PublicReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    setError(null);
    api
      .getPublicReport(reportId)
      .then((data) => {
        setReport(data);
        document.title = `Meterline Report: ${formatUsd(data.monthly_savings_usd, 0)}/mo Savings`;
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : "Report could not be loaded."))
      .finally(() => setLoading(false));
  }, [reportId]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="surface-card p-12 text-center text-sm text-slate-500">
        <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-savings" />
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
        <Link to="/calculator" className="btn-primary">
          Run Your Own Analysis
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Public PII-free snapshot
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-ink-900">LLM Cost Optimization Report</h1>
          <p className="mt-1 font-mono text-xs text-slate-500">
            Report ID: {report.report_id} • Verified rates: {report.catalog_verification_date}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopy} className="btn-secondary !py-2 !text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-savings" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied link" : "Copy share URL"}
          </button>
          <Link to="/calculator" className="btn-primary !py-2 !text-xs">
            Run Your Own Audit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Headline Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current monthly</p>
          <p className="mt-2 font-mono text-2xl font-bold text-ink-900 tabular-nums">
            {formatUsd(report.current_monthly_spend_usd)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Optimized monthly</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings tabular-nums">
            {formatUsd(report.optimized_monthly_spend_usd)}
          </p>
        </div>
        <div className="surface-card border-emerald-200 bg-emerald-50/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Monthly savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings-dark tabular-nums">
            {formatUsd(report.monthly_savings_usd)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Annual savings</p>
          <p className="mt-2 font-mono text-2xl font-bold text-ink-900 tabular-nums">
            {formatUsd(report.annual_savings_usd, 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Savings %</p>
          <p className="mt-2 font-mono text-2xl font-bold text-savings tabular-nums">
            {report.savings_pct.toFixed(1)}%
          </p>
        </div>
      </section>

      <SavingsCharts
        currentSpend={report.current_monthly_spend_usd}
        optimizedSpend={report.optimized_monthly_spend_usd}
        levers={report.levers}
      />

      {/* Workload Summary Table */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-ink-900">Workloads included</h2>
          <p className="text-xs text-slate-500">
            Displays workload models, volumes, and calculated savings only. No email, company name, or private metadata is ever exposed.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Workload</th>
                <th className="px-4 py-3 font-semibold">Volume / Tokens</th>
                <th className="px-4 py-3 font-semibold">Current Model</th>
                <th className="px-4 py-3 font-semibold">Recommended</th>
                <th className="px-4 py-3 font-semibold text-right">Monthly Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {report.workloads.map((w, idx) => (
                <tr key={idx}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ink-900">{w.label}</p>
                    <p className="text-slate-500">
                      {formatTaskType(w.task_type)} • {formatQuality(w.quality_requirement)}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                    {formatInt(w.monthly_requests)} req/mo
                    <br />
                    {formatInt(w.avg_input_tokens)} in / {formatInt(w.avg_output_tokens)} out
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                    {w.current_model_display}
                    <br />
                    <span className="font-mono text-slate-500">{formatUsd(w.current_monthly_cost_usd)}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                    {w.recommended_model_display ?? "Unavailable"}
                    <br />
                    <span className="font-mono text-savings">{formatUsd(w.optimized_monthly_cost_usd)}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-savings tabular-nums whitespace-nowrap">
                    {formatUsd(w.monthly_savings_usd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        {report.meterline_discount_disclosure}
      </p>
    </div>
  );
};
