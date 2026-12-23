import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Check, Copy, ExternalLink, Loader2, Mail } from "lucide-react";
import type { LeadCaptureResponse, ProviderId, SpendBand, WorkloadLine } from "../types/api";
import { api, ApiError } from "../lib/api";
import { SPEND_BAND_OPTIONS } from "../lib/constants";
import { StatusBanner } from "./StatusBadges";

interface EmailCaptureCardProps {
  workloads: WorkloadLine[];
  existingReportId?: string | null;
  onReportCreated?: (reportId: string, shareUrl: string) => void;
}

export const EmailCaptureCard: React.FC<EmailCaptureCardProps> = ({
  workloads,
  existingReportId,
  onReportCreated,
}) => {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState<SpendBand | "">("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LeadCaptureResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.captureLead({
        email: email.trim(),
        company_name: companyName,
        role,
        monthly_spend_band: spendBand,
        workloads,
        report_id: existingReportId,
        website,
      });
      setResult(res);
      onReportCreated?.(res.report_id, res.share_url);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save report.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="surface-card p-6" aria-labelledby="email-capture-heading">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-brand-violet/35 bg-brand-violet/15 text-brand-cyan">
          <Mail className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 id="email-capture-heading" className="text-lg font-semibold text-content-primary">
            Save &amp; email this report
          </h2>
          <p className="mt-0.5 text-sm text-content-muted">
            Generates a permanent, PII-free shareable link with dynamic Open Graph previews. Your email and company name are never shown publicly.
          </p>
        </div>
      </div>

      {result ? (
        <div className="space-y-4">
          <StatusBanner
            tone={result.email_sent ? "success" : "info"}
            title={result.email_sent ? "Report saved & emailed" : "Report saved"}
          >
            {result.message}
          </StatusBanner>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={result.share_url}
              className="input-field font-mono text-xs"
              aria-label="Shareable report URL"
            />
            <button type="button" onClick={() => handleCopy(result.share_url)} className="btn-secondary shrink-0">
              {copied ? <Check className="h-4 w-4 text-savings" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <Link to={`/report/${result.report_id}`} className="btn-primary shrink-0">
              Open report
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="hidden" aria-hidden="true">
            <label htmlFor="lead-website">Website</label>
            <input id="lead-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-email" className="field-label">
                Work email <span className="text-rose-400">*</span>
              </label>
              <input
                id="lead-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="lead-company" className="field-label">
                Company name <span className="font-normal normal-case text-content-muted/70">(optional)</span>
              </label>
              <input
                id="lead-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Inc."
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="lead-role" className="field-label">
                Role <span className="font-normal normal-case text-content-muted/70">(optional)</span>
              </label>
              <input
                id="lead-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="VP Engineering, ML Engineer..."
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="lead-spend" className="field-label">
                Monthly LLM spend band <span className="font-normal normal-case text-content-muted/70">(optional)</span>
              </label>
              <select
                id="lead-spend"
                value={spendBand}
                onChange={(e) => setSpendBand(e.target.value as SpendBand | "")}
                className="input-field"
              >
                <option value="">Prefer not to say</option>
                {SPEND_BAND_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && <StatusBanner tone="error" title="Could not save report">{error}</StatusBanner>}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-content-muted">
              Stored privately in Supabase PostgreSQL. Public links contain zero personal info.
            </p>
            <button type="submit" disabled={loading} className="btn-primary shrink-0">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Save &amp; Send Report Link
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

const ALERT_PROVIDERS: { id: ProviderId; label: string }[] = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google Gemini" },
  { id: "mistral", label: "Mistral" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "groq", label: "Groq" },
];

export const PriceAlertCard: React.FC<{ currentMonthlySpendUsd?: number | null; compact?: boolean }> = ({
  currentMonthlySpendUsd = null,
  compact = false,
}) => {
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<ProviderId[]>(["openai", "anthropic", "google"]);
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const toggleProvider = (id: ProviderId) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.createPriceAlert({
        email: email.trim(),
        watched_providers: selected,
        current_monthly_spend_usd: currentMonthlySpendUsd,
        website,
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not subscribe right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className={`surface-card ${compact ? "p-5" : "p-6"}`} aria-labelledby="price-alert-heading">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-savings/35 bg-savings/10 text-savings">
          <Bell className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 id="price-alert-heading" className="text-base font-semibold text-content-primary">
            Price-drop alert signup
          </h2>
          <p className="mt-0.5 text-sm text-content-muted">
            Get notified when watched LLM providers cut token prices, add caching discounts, or ship cheaper tier equivalents.
          </p>
        </div>
      </div>

      {successMsg ? (
        <StatusBanner tone="success" title="Alert enabled">
          {successMsg}
        </StatusBanner>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="hidden" aria-hidden="true">
            <label htmlFor="alert-website">Website</label>
            <input id="alert-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <fieldset>
            <legend className="field-label">Providers to monitor</legend>
            <div className="flex flex-wrap gap-2">
              {ALERT_PROVIDERS.map((p) => {
                const active = selected.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleProvider(p.id)}
                    aria-pressed={active}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                      active
                        ? "border-brand-cyan/60 bg-brand-cyan/15 text-brand-cyanSoft"
                        : "border-navy-border bg-navy-surface text-content-muted hover:border-brand-violet/40 hover:text-content-primary"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="alert-email" className="sr-only">
              Email address for price drop alerts
            </label>
            <input
              id="alert-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="input-field"
            />
            <button type="submit" disabled={loading} className="btn-emerald shrink-0">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bell className="h-4 w-4" />}
              Notify me
            </button>
          </div>
          {error && <StatusBanner tone="error">{error}</StatusBanner>}
        </form>
      )}
    </section>
  );
};
