import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeverBreakdown } from "../types/api";
import { formatUsd } from "../lib/constants";

interface SavingsChartsProps {
  currentSpend: number;
  optimizedSpend: number;
  levers: LeverBreakdown;
}

export const SavingsCharts: React.FC<SavingsChartsProps> = ({
  currentSpend,
  optimizedSpend,
  levers,
}) => {
  const leverData = [
    { name: "Downgrade", value: levers.model_downgrade_usd, color: "#059669" },
    { name: "Routing", value: levers.routing_usd, color: "#0284C7" },
    { name: "Caching", value: levers.prompt_caching_usd, color: "#0F766E" },
    { name: "Batch API", value: levers.batch_processing_usd, color: "#475569" },
  ];

  const spendData = [
    { name: "Current List", value: currentSpend, color: "#0F172A" },
    { name: "Optimized List", value: optimizedSpend, color: "#059669" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink-900">Monthly savings by lever</h2>
          <p className="text-xs text-slate-500">
            Non-double-counted sequence: sum equals exact reduction from current to optimized spend.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fontSize: 12, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                formatter={(val: number) => [formatUsd(val), "Monthly savings"]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                {leverData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="surface-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-ink-900">Current vs. optimized monthly spend</h2>
          <p className="text-xs text-slate-500">
            Provider list-price comparison before any optional Meterline committed-capacity discount.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={spendData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fontSize: 12, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                formatter={(val: number) => [formatUsd(val), "Monthly spend"]}
                contentStyle={{
                  borderRadius: 10,
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={72}>
                {spendData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
