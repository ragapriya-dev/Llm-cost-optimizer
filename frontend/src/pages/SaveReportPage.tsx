import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useApp } from "../context/AppContext";
import { EmailCaptureCard } from "../components/LeadAndAlertForms";

export const SaveReportPage: React.FC = () => {
  const { draft } = useApp();
  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-content-primary">
            Save &amp; Share Report
          </h1>
          <p className="mt-2 text-content-muted">
            Save your current {draft.workloads.length} workload line(s) to generate a non-guessable public report URL and receive it by email.
          </p>
        </div>
        <Link to="/results" className="btn-secondary !py-2 !text-xs">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Results
        </Link>
      </div>
      <EmailCaptureCard workloads={draft.workloads} />
    </div>
  );
};
