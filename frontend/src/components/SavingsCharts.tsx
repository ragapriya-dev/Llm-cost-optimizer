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

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "#10182B",
  borderRadius: 10,
  border: "1px solid #26334D",
  boxShadow: "0 10px 25px rgba(3, 7, 18, 0.55)",
  color: "#F8FAFC",
  fontSize: 12,
};

export const SavingsCharts: React.FC<SavingsChartsProps> = ({
  currentSpend,
  optimizedSpend,
  levers,
}) => {
  const leverData = [
    { name: "Downgrade", value: levers.model_downgrade_usd, color: "#8B5CF6" },
    { name: "Routing", value: levers.routing_usd, color: "#22D3EE" },
    { name: "Caching", value: levers.prompt_caching_usd, color: "#34D399" },
    { name: "Batch API", value: levers.batch_processing_usd, color: "#64748B" },
  ];

  const spendData = [
    { name: "Current List", value: currentSpend, color: "#8B5CF6" },
    { name: "Optimized List", value: optimizedSpend, color: "#34D399" },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="surface-card p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-content-primary">Monthly savings by lever</h2>
          <p className="mt-0.5 text-xs text-content-muted">
            Non-double-counted sequence: sum equals exact reduction from current to optimized spend.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={leverData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#26334D" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fontSize: 12, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                cursor={{ fill: "rgba(139, 92, 246, 0.08)" }}
                formatter={(val: number) => [formatUsd(val), "Monthly savings"]}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={{ color: "#F8FAFC", fontWeight: 600 }}
                itemStyle={{ color: "#22D3EE" }}
              />
              <Bar dataKey="value" radius={[7, 7, 0, 0]} maxBarSize={56}>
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
          <h2 className="text-base font-semibold text-content-primary">
            Current vs. optimized monthly spend
          </h2>
          <p className="mt-0.5 text-xs text-content-muted">
            Provider list-price comparison before any optional Meterline committed-capacity discount.
          </p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={spendData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#26334D" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 12, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v}`}
                tick={{ fontSize: 12, fill: "#94A3B8" }}
                axisLine={false}
                tickLine={false}
                width={60}
              />
              <Tooltip
                cursor={{ fill: "rgba(34, 211, 238, 0.08)" }}
                formatter={(val: number) => [formatUsd(val), "Monthly spend"]}
                contentStyle={TOOLTIP_STYLE}
                labelStyle={{ color: "#F8FAFC", fontWeight: 600 }}
                itemStyle={{ color: "#34D399" }}
              />
              <Bar dataKey="value" radius={[7, 7, 0, 0]} maxBarSize={74}>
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
