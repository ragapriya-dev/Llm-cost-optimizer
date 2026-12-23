import React from "react";
import { AlertCircle, CheckCircle2, Info, Sparkles } from "lucide-react";

export const StepProgress: React.FC<{ activeStep: 1 | 2 | 3 }> = ({ activeStep }) => {
  const steps = [
    { num: 1, label: "Describe or Enter" },
    { num: 2, label: "Review Assumptions" },
    { num: 3, label: "Results & Share" },
  ];
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-3 sm:gap-5" aria-label="Workflow progress">
      {steps.map((s) => {
        const isDone = s.num < activeStep;
        const isCurrent = s.num === activeStep;
        return (
          <li key={s.num} className="flex items-center gap-2.5 text-sm">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-colors ${
                isDone
                  ? "bg-savings text-navy-bg"
                  : isCurrent
                  ? "bg-gradient-to-r from-brand-violet to-brand-cyan text-navy-bg"
                  : "border border-navy-border bg-navy-surface text-content-muted"
              }`}
            >
              {isDone ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
            </span>
            <span className={isCurrent ? "font-semibold text-content-primary" : "text-content-muted"}>
              {s.label}
            </span>
            {s.num < 3 && <span className="hidden h-px w-8 bg-navy-border sm:inline-block" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
};

export const InferredBadge: React.FC<{ title?: string }> = ({ title }) => (
  <span
    className="ml-1.5 inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300"
    title={title ?? "Inferred by AI from your description. Please verify before calculating."}
  >
    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
    Inferred
  </span>
);

export const StatusBanner: React.FC<{
  tone: "error" | "warning" | "info" | "success";
  title?: string;
  children: React.ReactNode;
}> = ({ tone, title, children }) => {
  const styles = {
    error: "border-rose-500/35 bg-rose-500/10 text-rose-200",
    warning: "border-amber-400/35 bg-amber-500/10 text-amber-100",
    info: "border-brand-cyan/35 bg-brand-cyan/10 text-cyan-100",
    success: "border-savings/35 bg-savings/10 text-emerald-100",
  }[tone];

  const iconColor = {
    error: "text-rose-400",
    warning: "text-amber-300",
    info: "text-brand-cyan",
    success: "text-savings",
  }[tone];

  const Icon = tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="space-y-1">
        {title && <p className="font-semibold text-content-primary">{title}</p>}
        <div className="leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
};
