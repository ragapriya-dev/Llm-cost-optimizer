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

const PROVIDER_BADGES = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq Open-Weight",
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
    <div className="bg-navy-bg text-content-primary">
      {/* 1. HERO SECTION */}
      <section className="hero-mesh border-b border-navy-border">
        <Container className="py-16 sm:py-22 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="animate-fade-up lg:col-span-7">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-violet/35 bg-brand-violet/10 px-3.5 py-1.5 text-xs font-semibold text-content-primary">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-cyan" aria-hidden="true" />
                Deterministic pricing engine • Zero LLM arithmetic
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-content-primary sm:text-5xl lg:text-[3.5rem] lg:leading-[1.07]">
                Stop Overpaying for AI.{" "}
                <span className="brand-gradient-text">Start Optimizing.</span>
              </h1>

              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-content-muted">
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

              <div className="mt-8 flex flex-wrap items-center gap-2">
                {PROVIDER_BADGES.map((name) => (
                  <span
                    key={name}
                    className="rounded-md border border-navy-border bg-navy-surface/80 px-2.5 py-1 font-mono text-[11px] font-medium text-content-muted"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>

            {/* Premium dark dashboard preview card */}
            <div className="animate-fade-up lg:col-span-5" style={{ animationDelay: "90ms" }}>
              <div
                className="surface-card overflow-hidden border-navy-border shadow-[0_18px_50px_rgba(3,7,18,0.6)]"
                aria-label="Illustrative preview of a Meterline cost analysis breakdown"
              >
                <div className="flex items-center justify-between border-b border-navy-border bg-navy-surface px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-brand-cyan" aria-hidden="true" />
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-content-secondary">
                      Cost Breakdown
                    </span>
                  </div>
                  <span className="rounded-md border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                    Illustrative preview
                  </span>
                </div>

                <div className="space-y-5 p-5">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-navy-border bg-navy-surface p-3.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-content-muted">
                        Baseline / mo
                      </p>
                      <p className="mt-1 font-mono text-xl font-bold text-content-primary tabular-nums">
                        $3,560.00
                      </p>
                    </div>
                    <div className="rounded-xl border border-savings/35 bg-[#0D2129] p-3.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-savings">
                        Optimized / mo
                      </p>
                      <p className="mt-1 font-mono text-xl font-bold text-savings tabular-nums">
                        $853.00
                      </p>
                    </div>
                  </div>

                  {/* Proportional waterfall bars */}
                  <div className="space-y-3 pt-1">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-content-muted">
                      Non-double-counted lever sequence
                    </p>
                    {[
                      { label: "Model downgrade", pct: 74, amount: "−$2,010", color: "bg-brand-violet" },
                      { label: "Prompt caching", pct: 42, amount: "−$492", color: "bg-brand-cyan" },
                      { label: "24h Batch API", pct: 22, amount: "−$205", color: "bg-savings" },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-content-secondary">{row.label}</span>
                          <span className="font-mono font-semibold text-content-primary tabular-nums">
                            {row.amount}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-navy-surface">
                          <div
                            className={`h-full rounded-full ${row.color} transition-all duration-500`}
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-navy-border bg-navy-surface/80 px-5 py-3 text-[11px] text-content-muted">
                  Illustrative scenario only—not real customer results. Run your own numbers free.
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* 2. TRUST / VALUE SECTION */}
      <section className="border-b border-navy-border bg-navy-surface py-16 sm:py-20" aria-labelledby="value-heading">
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
      <section id="how-it-works" className="scroll-mt-16 border-b border-navy-border bg-navy-bg py-16 sm:py-20">
        <Container>
          <SectionHeading
            eyebrow="How it works"
            title="From raw prompt volumes to defensible savings in three steps"
            description="Review every assumption before the deterministic cost engine executes."
          />

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <article
                key={step.number}
                className="surface-card relative overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-cyan/45"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-violet/70 to-brand-cyan/70" />
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-brand-violet/35 bg-brand-violet/15 font-mono text-xs font-bold text-content-primary">
                  {step.number}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-content-primary">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-content-muted">{step.description}</p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* 4. FEATURES SECTION */}
      <section id="features" className="scroll-mt-16 border-b border-navy-border bg-navy-surface py-16 sm:py-20">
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
      <section id="pricing" className="scroll-mt-16 border-b border-navy-border bg-navy-bg py-16 sm:py-20">
        <Container>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading
              eyebrow="Sample dashboard preview & pricing"
              title="See what your optimization report looks like"
              description="Workload analysis is free. Meterline only presents an optional committed-capacity estimate when list-price savings exceed $1,000/month."
            />
            <span className="inline-flex w-fit items-center rounded-md border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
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
            <div className="border-b border-navy-border bg-navy-surface px-5 py-3.5 text-xs font-semibold text-content-secondary">
              Illustrative workload table (example figures only)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-navy-border text-left text-sm">
                <thead className="bg-navy-surface/60 text-xs uppercase tracking-wider text-content-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Workload</th>
                    <th className="px-5 py-3 font-semibold">Current Model</th>
                    <th className="px-5 py-3 font-semibold">Example Recommendation</th>
                    <th className="px-5 py-3 font-semibold text-right">Baseline</th>
                    <th className="px-5 py-3 font-semibold text-right">Optimized</th>
                    <th className="px-5 py-3 font-semibold">Reduction</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-border/70">
                  {ILLUSTRATIVE_WORKLOADS.map((row) => (
                    <tr key={row.name} className="transition-colors hover:bg-navy-elevated/40">
                      <td className="px-5 py-3.5 font-medium text-content-primary whitespace-nowrap">{row.name}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-content-muted whitespace-nowrap">{row.current}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-brand-cyanSoft whitespace-nowrap">{row.recommended}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs text-content-muted tabular-nums">{row.baseline}</td>
                      <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold text-savings tabular-nums">{row.optimized}</td>
                      <td className="px-5 py-3.5 min-w-[140px]">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-navy-surface">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-brand-violet to-brand-cyan"
                              style={{ width: `${row.share}%` }}
                            />
                          </div>
                          <span className="font-mono text-[11px] font-medium text-content-secondary tabular-nums">
                            {row.share}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-navy-border bg-navy-surface/60 px-5 py-3 text-xs text-content-muted">
              Pricing note: Meterline&apos;s optional committed-capacity estimate applies a disclosed flat 20% assumption off optimized list spend. It is always shown separately from provider list-price savings.
            </div>
          </div>
        </Container>
      </section>

      {/* 6. FINAL CTA */}
      <section className="bg-navy-surface py-16 sm:py-20">
        <Container>
          <div className="relative overflow-hidden rounded-2xl border border-brand-violet/35 bg-gradient-to-br from-navy-card via-[#121B33] to-[#0E1E30] px-6 py-12 text-center shadow-[0_14px_40px_rgba(3,7,18,0.5)] sm:px-12 sm:py-16">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-content-primary sm:text-4xl">
              Audit your LLM workloads in minutes—for free.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-content-muted">
              No credit card, no sales call, and no black-box estimates. Enter your actual workloads and inspect exact provider-level calculations.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <LinkButton to="/analyze" variant="primary" size="lg">
                Analyze My LLM Costs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton to="/calculator" variant="secondary" size="lg">
                Open Manual Builder
              </LinkButton>
            </div>
          </div>
        </Container>
      </section>
    </div>
  );
};
