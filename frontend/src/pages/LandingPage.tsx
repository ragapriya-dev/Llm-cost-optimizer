import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, FileSpreadsheet, ShieldCheck, Sparkles, SlidersHorizontal } from "lucide-react";

const PROVIDERS = [
  { name: "OpenAI", note: "GPT-6.3 Astra • 6.2 Sol • 6 Luna" },
  { name: "Anthropic", note: "Opus 5.6 • Sonnet 5.6 • Haiku 5.5" },
  { name: "Google Gemini", note: "Gemini 4 Carbon • Hydrogen • Flash-Lite" },
  { name: "Mistral", note: "Large 4 • Medium 3.5 • Small 4 • 3B" },
  { name: "DeepSeek", note: "V4-Pro • V4.1-Flash (Peak rates)" },
  { name: "Groq", note: "Qwen 3.8 • GPT-OSS 120B / 20B" },
];

const SEQUENCE_STEPS = [
  {
    step: "01",
    title: "Baseline list spend",
    body: "Exact Decimal math against official per-million-token pricing, including long-context multipliers.",
  },
  {
    step: "02",
    title: "Quality-matched downgrade",
    body: "Task-type tier evidence filters candidates before evaluating the lowest-cost eligible model.",
  },
  {
    step: "03",
    title: "Conservative task routing",
    body: "Splits low-risk routine traffic only where safe—disabled automatically for frontier code generation.",
  },
  {
    step: "04",
    title: "Caching & Batch (no double-count)",
    body: "Evaluated strictly on the active post-downgrade models, respecting prefix minimums and non-stacking rules.",
  },
];

export const LandingPage: React.FC = () => {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified official pricing • Zero LLM arithmetic
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl lg:leading-[1.1]">
                Stop overpaying for frontier LLM tokens you don&apos;t need.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                Meterline audits your production AI workloads across six providers using exact Decimal calculations—sequencing model downgrades, routing, prompt caching, and batch discounts with zero double-counting.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link to="/calculator" className="btn-primary !px-5 !py-3">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Build Workload Manually
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/intake" className="btn-secondary !px-5 !py-3">
                  <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  Describe in Plain English
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
                  Manual mode works without API keys
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
                  Drafts persist automatically in your browser
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-savings" aria-hidden="true" />
                  PII-free shareable report links
                </span>
              </div>
            </div>

            {/* Right column: crisp formula ledger card (explicitly labeled illustrative formula example) */}
            <div className="lg:col-span-5">
              <div className="surface-card overflow-hidden border-slate-200/90 shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Formula Audit Example
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-slate-200">
                    Non-double-counted
                  </span>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Sample Input (100k calls/mo • Classification)</p>
                    <p className="mt-0.5 text-sm font-semibold text-ink-900">
                      GPT-6.3 Astra • 1,000 in / 100 out • 100% batch eligible
                    </p>
                  </div>

                  <dl className="space-y-2.5 border-y border-slate-100 py-4 text-sm tabular-nums">
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Baseline list spend</dt>
                      <dd className="font-mono font-semibold text-ink-900">$1,200.00</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">1. Model downgrade (to budget tier)</dt>
                      <dd className="font-mono text-savings">−$1,185.00</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">2. Task routing split</dt>
                      <dd className="font-mono text-slate-400">$0.00</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">3. Caching (on active model only)</dt>
                      <dd className="font-mono text-slate-400">$0.00</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">4. Batch 50% (remaining spend)</dt>
                      <dd className="font-mono text-savings">−$7.50</dd>
                    </div>
                  </dl>

                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-slate-500">Optimized monthly spend</p>
                      <p className="font-mono text-2xl font-bold text-savings tabular-nums">$7.50/mo</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">List rates</p>
                      <p className="font-mono text-xs text-slate-600">Verified 2026-12-23</p>
                    </div>
                  </div>
                </div>
                <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] text-slate-500">
                  Illustrative math using GPT-6.3 Astra ($8/$40/M) → GPT-6 Luna ($0.10/$0.50/M) with 50% Batch API.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Provider coverage */}
      <section className="border-b border-slate-200 bg-canvas py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Six providers covered with official list pricing &amp; documented caching/batch rules
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROVIDERS.map((p) => (
              <div key={p.name} className="surface-card flex flex-col justify-between p-4">
                <span className="text-sm font-semibold text-ink-900">{p.name}</span>
                <span className="mt-1 font-mono text-xs text-slate-500">{p.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
              Built like finance software, not a hype calculator
            </h2>
            <p className="mt-3 text-slate-600">
              Most calculators stack hypothetical 90% caching on top of models you shouldn&apos;t even be running. Meterline enforces a strict optimization sequence so every dollar of projected savings reconciles.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SEQUENCE_STEPS.map((item) => (
              <article key={item.step} className="surface-card p-5">
                <span className="font-mono text-xs font-semibold text-savings">{item.step}</span>
                <h3 className="mt-2 text-base font-semibold text-ink-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.body}</p>
              </article>
            ))}
          </div>

          <div className="mt-12 surface-card flex flex-col items-start justify-between gap-6 border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-ink-900">
                <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-ink-900">Ready to audit your real workloads?</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Enter multiple workload lines manually or paste a plain-English description—you always review inferred assumptions before costs are calculated.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link to="/intake" className="btn-secondary">Try AI Intake</Link>
              <Link to="/calculator" className="btn-emerald">
                Open Calculator
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
