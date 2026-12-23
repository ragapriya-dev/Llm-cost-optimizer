import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useApp } from "../context/AppContext";
import { PriceAlertCard } from "../components/LeadAndAlertForms";

export const AlertsPage: React.FC = () => {
  const { lastResult } = useApp();
  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-content-primary">
          Provider Price-Drop Alerts
        </h1>
        <p className="mt-2 text-content-muted">
          Model prices change frequently. Subscribe to receive concise updates when your watched providers reduce token rates, expand prompt caching, or introduce new batch discounts.
        </p>
      </div>

      <PriceAlertCard currentMonthlySpendUsd={lastResult?.current_monthly_spend_usd ?? null} />

      <div className="surface-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-content-primary">
            Want to benchmark your current spend first?
          </p>
          <p className="text-xs text-content-muted">
            Run a deterministic cost audit across six providers in under two minutes.
          </p>
        </div>
        <Link to="/calculator" className="btn-secondary shrink-0 !text-xs">
          Open Calculator
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
};
