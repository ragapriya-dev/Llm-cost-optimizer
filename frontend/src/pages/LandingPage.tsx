import React from "react";
import {
  ArrowRight,
  BarChart3,
  Clock,
  Cpu,
  Database,
  FileSearch,
  Layers,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { Container } from "../components/Container";
import { AnchorButton, LinkButton } from "../components/Button";
import { SectionHeading } from "../components/SectionHeading";
import { FeatureCard } from "../components/FeatureCard";
import { StatsCard } from "../components/StatsCard";

const VALUE_BENEFITS = [
  {
    icon: TrendingDown,
    title: "Find cheaper models",
    description:
      "Match each task type to the lowest-cost model that satisfies your required quality tier across six providers.",
  },
  {
    icon: Database,
    title: "Discover prompt caching opportunities",
    description:
      "Identify repeated system prompts and prefixes that clear each provider's minimum token threshold for cached reads.",
  },
  {
    icon: Clock,
    title: "Optimize batch workloads",
    description:
      "Quantify 24-hour asynchronous Batch API discounts strictly on the fraction of traffic that does not need real-time speed.",
  },
  {
    icon: FileSearch,
    title: "Identify unnecessary API spending",
    description:
      "Flag over-provisioned flagship models, long-context multipliers, and overlapping discounts before you pay the invoice.",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    number: "01",
    title: "Describe your workload",
    description:
      "Enter monthly request volumes, token lengths, task types, and quality bars manually—or paste a plain-English summary for structured review.",
  },
  {
    number: "02",
    title: "Analyze model and pricing options",
    description:
      "Meterline runs exact Decimal calculations against official provider list rates, enforcing caching minimums, batch eligibility, and stacking rules.",
  },
  {
    number: "03",
    title: "Discover your savings",
    description:
      "Inspect a non-double-counted waterfall breakdown, compare the top three defensible models per workload, and generate a PII-free shareable report.",
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: "Six-provider verified catalog",
    description:
      "Compare flagship, mid-tier, and compact models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq (hosted open-weight).",
    meta: "21 models • Official rates verified 2026-12-23",
  },
  {
    icon: Sparkles,
    title: "Plain-English AI intake",
    description:
      "Turn natural-language workload descriptions into validated JSON with every inferred estimate visibly flagged for human confirmation.",
    meta: "Pydantic-validated • $5/day concurrency cap",
  },
  {
    icon: Cpu,
    title: "Deterministic Decimal engine",
    description:
      "No LLM ever touches pricing or arithmetic. Optimization levers execute sequentially so caching and batch savings never double-count.",
    meta: "Exact math • Zero invented pricing",
  },
  {
    icon: Database,
    title: "Provider-specific caching rules",
    description:
      "Accounts for 1,024-token prefix minimums, 1.25× write multipliers, implicit caching, and non-stacking rules like Groq's Batch vs. Cache constraint.",
    meta: "Conservative 90% hit-rate assumption",
  },
  {
    icon: BarChart3,
    title: "Honest trade-off comparisons",
    description:
      "View top three defensible model options per workload with quality tier evidence links. When spend is already lean, we say so directly.",
    meta: "Task-specific quality tiers",
  },
  {
    icon: Share2,
    title: "PII-free shareable reports",
    description:
      "Generate non-guessable report links showing models, volumes, and savings only—never exposing emails, company names, or private metadata.",
    meta: "Dynamic 1200×630 Open Graph cards",
  },
];

const ILLUSTRATIVE_WORKLOADS = [
  {
    name: "Customer Support Chat",
    current: "GPT-6.3 Astra",
    recommended: "GPT-6.2 Sol + 60% cache",
    baseline: "$1,440",
    optimized: "$248",
    share: 83,
  },
  {
    name: "Nightly Ticket Tagging",
    current: "Claude Opus 5.6",
    recommended: "GPT-6 Luna + 100% batch",
    baseline: "$1,200",
    optimized: "$15",
    share: 99,
  },
  {
    name: "PR Code Review",
    current: "Claude Opus 5.6",
    recommended: "Opus 5.6 + prefix cache",
    baseline: "$920",
    optimized: "$590",
    share: 36,
  },
];

export const LandingPage: React.FC = () => {
  useDocumentTitle("Meterline — Stop Overpaying for AI. Start Optimizing.");

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-slate-200 bg-white">
        <Container className="py-16 sm:py-24 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Deterministic pricing engine • Zero LLM arithmetic
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Stop Overpaying for AI. Start Optimizing.
              </h1>

              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
                Find cheaper models, uncover hidden pricing opportunities, and reduce your LLM API spending without compromising quality.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <LinkButton to="/analyze" variant="primary" size="lg">
                  Analyze My LLM Costs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
                <AnchorButton href="#how-it-works" variant="secondary" size="lg">
                  See How It Works
                </AnchorButton>
              </div>

              <p className="mt-6 text-xs text-slate-500">
                Free workload analysis • Manual mode requires no API key • Official rates verified 2026-12-23
              </p>
            </div>

            {/* Subtle editorial dashboard visual */}
            <div className="lg:col-span-5">
              <div
                className="surface-card overflow-hidden border-slate-200 shadow-[0_8px_30px_rgba(15,23,42,0.06)]"
                aria-label="Illustrative preview of a Meterline cost analysis breakdown"
              >
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-savings" aria-hidden="true" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      Cost Breakdown
                    </span>
                  </div>
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                    Illustrative preview
                  </span>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                      <p className="text-[11px] font-medium text-slate-500">Baseline / mo</p>
                      <p className="mt-1 font-mono text-lg font-bold text-ink-900 tabular-nums">$3,560.00</p>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                      <p className="text-[11px] font-medium text-emerald-800">Optimized / mo</p>
                      <p className="mt-1 font-mono text-lg font-bold text-savings-dark tabular-nums">$853.00</p>
                    </div>
                  </div>

                  {/* Proportional visual bars */}
                  <div className="space-y-2.5 pt-1">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Non-double-counted lever sequence
                    </p>
                    {[
                      { label: "Model downgrade", pct: 74, amount: "−$2,010", color: "bg-savings" },
                      { label: "Prompt caching", pct: 42, amount: "−$492", color: "bg-teal-600" },
                      { label: "24h Batch API", pct: 22, amount: "−$205", color: "bg-slate-600" },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{row.label}</span>
                          <span className="font-mono font-semibold text-ink-900 tabular-nums">{row.amount}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 text-[11px] text-slate-500">
                  Illustrative scenario only—not real customer results. Run your own numbers free.
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. TRUST / VALUE SECTION */}
      <section className="border-b border-slate-200 bg-canvas py-16 sm:py-20" aria-labelledby="value-heading">
        <Container>
          <SectionHeading
            eyebrow="Why teams use Meterline"
            title="Built for transparent engineering and finance decisions"
            description="Every calculation traces back to published provider documentation, verified dates, and disclosed assumptions—never fabricated benchmarks or opaque scores."
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_BENEFITS.map((item) => (
              <FeatureCard
                key={item.title}
                icon={item.icon}
                title={item.title}
                description={item.description}
              />
            ))}
          </div>
        </Container>
      </section>

      {/* 3. HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-16 border-b border-slate-200 bg-white py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="From raw prompt volumes to defensible savings in three steps"
            description="Review every assumption before the deterministic cost engine executes."
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <article key={step.number} className="surface-card p-6">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-ink-900">
                  {step.number}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.description}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 4. FEATURES SECTION */}
      <section id="features" className="scroll-mt-16 border-b border-slate-200 bg-canvas py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="Platform capabilities"
            title="Everything needed to audit multi-provider LLM spend"
            description="Designed as reliable financial tooling rather than a marketing calculator."
          />

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <FeatureCard
                key={f.title}
                icon={f.icon}
                title={f.title}
                description={f.description}
                meta={f.meta}
              />
            ))}
          </div>
        </Container>
      </section>

      {/* 5. SAMPLE DASHBOARD PREVIEW + PRICING TRANSPARENCY */}
      <section id="pricing" className="scroll-mt-16 border-b border-slate-200 bg-white py-16 sm:py-20">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Sample dashboard preview & pricing"
              title="See what your optimization report looks like"
              description="Workload analysis is free. Meterline only presents an optional committed-capacity estimate when list-price savings exceed $1,000/month."
            />
            <span className="inline-flex w-fit items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
              Illustrative preview — not real customer data
            </span>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatsCard label="Sample baseline" value="$3,560.00" helper="Monthly list spend (illustrative)" />
            <StatsCard label="Sample optimized" value="$853.00" helper="After downgrade, cache & batch" tone="savings" />
            <StatsCard label="Monthly delta" value="$2,707.00" helper="Illustrative formula example" tone="savings" />
            <StatsCard label="Tool pricing" value="$0" helper="Free analysis & shareable reports" />
          </div>

          <div className="mt-6 surface-card overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-600">
              Illustrative workload table (example figures only)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-white text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Workload</th>
                    <th className="px-5 py-3 font-semibold">Current Model</th>
                    <th className="px-5 py-3 font-semibold">Example Recommendation</th>
                    <th className="px-5 py-3 font-semibold text-right">Baseline</th>
                    <th className="px-5 py-3 font-semibold text-right">Optimized</th>
                    <th className="px-5 py-3 font-semibold">Reduction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {ILLUSTRATIVE_WORKLOADS.map((row) => (
                    <tr key={row.name}>
                      <td className="px-5 py-3.5 font-medium text-ink-900 whitespace-nowrap">{row.name}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-600 whitespace-nowrap">{row.current}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-ink-900 whitespace-nowrap">{row.recommended}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">{row.baseline}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-savings tabular-nums">{row.optimized}</td>
                      <td className="px-5 py-3.5 min-w-[130px]">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-savings" style={{ width: `${row.share}%` }} />
                          </div>
                          <span className="font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                            {row.share}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
              Pricing note: Meterline&apos;s optional committed-capacity estimate applies a disclosed flat 20% assumption off optimized list spend. It is always shown separately from provider list-price savings.
            </div>
          </div>
        </Container>
      </section>

      {/* 6. FINAL CTA */}
      <section className="bg-canvas py-16 sm:py-20">
        <Container>
          <div className="rounded-2xl border border-slate-200 bg-ink-900 px-6 py-12 text-center text-white sm:px-12 sm:py-16">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Audit your LLM workloads in minutes—for free.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-slate-300">
              No credit card, no sales call, and no black-box estimates. Enter your actual workloads and inspect exact provider-level calculations.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <LinkButton to="/analyze" variant="emerald" size="lg">
                Analyze My LLM Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton
                to="/calculator"
                variant="secondary"
                size="lg"
                className="!border-slate-700 !bg-slate-800 !text-white hover:!bg-slate-700"
              >
                Open Manual Builder
              </LinkButton>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
};
