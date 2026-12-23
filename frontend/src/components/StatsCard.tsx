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
      tone === "savings"
        ? "border-savings/35 bg-gradient-to-b from-navy-card to-[#0D2129]"
        : ""
    }`}
  >
    <p
      className={`text-[11px] font-semibold uppercase tracking-wider ${
        tone === "savings" ? "text-savings" : "text-content-muted"
      }`}
    >
      {label}
    </p>
    <p
      className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
        tone === "savings" ? "text-savings" : "text-content-primary"
      }`}
    >
      {value}
    </p>
    {helper && <p className="mt-1 text-xs text-content-muted">{helper}</p>}
  </div>
);
