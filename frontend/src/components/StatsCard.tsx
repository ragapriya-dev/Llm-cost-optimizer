import React from "react";

interface StatsCardProps {
  label: string;
  value: string;
  helper?: string;
  tone?: "default" | "savings";
}

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  helper,
  tone = "default",
}) => (
  <div
    className={`surface-card p-5 ${
      tone === "savings" ? "border-emerald-200 bg-emerald-50/40" : ""
    }`}
  >
    <p
      className={`text-xs font-semibold uppercase tracking-wide ${
        tone === "savings" ? "text-emerald-800" : "text-slate-500"
      }`}
    >
      {label}
    </p>
    <p
      className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
        tone === "savings" ? "text-savings-dark" : "text-ink-900"
      }`}
    >
      {value}
    </p>
    {helper && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
  </div>
);
