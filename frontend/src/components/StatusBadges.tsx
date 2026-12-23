import React from "react";
import { AlertCircle, CheckCircle2, Info, Sparkles } from "lucide-react";

export const StepProgress: React.FC<{ activeStep: 1 | 2 | 3 }> = ({ activeStep }) => {
  const steps = [
    { num: 1, label: "Describe or Enter" },
    { num: 2, label: "Review Assumptions" },
    { num: 3, label: "Results & Share" },
  ];
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-3 sm:gap-6" aria-label="Workflow progress">
      {steps.map((s) => {
        const isDone = s.num < activeStep;
        const isCurrent = s.num === activeStep;
        return (
          <li key={s.num} className="flex items-center gap-2 text-sm">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                isDone
                  ? "bg-savings text-white"
                  : isCurrent
                  ? "bg-ink-900 text-white"
                  : "border border-slate-300 bg-white text-slate-500"
              }`}
            >
              {isDone ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
            </span>
            <span className={isCurrent ? "font-semibold text-ink-900" : "text-slate-500"}>
              {s.label}
            </span>
            {s.num < 3 && <span className="hidden h-px w-8 bg-slate-200 sm:inline-block" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
};

export const InferredBadge: React.FC<{ title?: string }> = ({ title }) => (
  <span
    className="ml-1.5 inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800"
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
    error: "border-rose-200 bg-rose-50 text-rose-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-sky-200 bg-sky-50 text-sky-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  }[tone];

  const Icon =
    tone === "success" ? CheckCircle2 : tone === "info" ? Info : AlertCircle;

  return (
    <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${styles}`} role={tone === "error" ? "alert" : "status"}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
    </div>
  );
};
