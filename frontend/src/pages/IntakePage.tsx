import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2, ShieldAlert, SlidersHorizontal, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api, ApiError } from "../lib/api";
import { AI_EXAMPLE_PROMPTS } from "../lib/constants";
import { StatusBanner, StepProgress } from "../components/StatusBadges";

const MAX_CHARS = 2000;

export const IntakePage: React.FC = () => {
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { applyAIDraft } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setErrorMsg("Please write at least a short sentence describing your LLM workload(s).");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.aiIntake(trimmed);
      if (!res.success || res.workloads.length === 0) {
        setErrorMsg(
          res.error_message ??
            "AI extraction did not return valid workloads. You can continue with the manual builder."
        );
        return;
      }
      applyAIDraft({
        workloads: res.workloads,
        inferredMap: res.inferred_map,
        inferenceNotesMap: res.inference_notes_map,
        assumptionsSummary: res.assumptions_summary,
      });
      navigate("/review");
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("AI intake failed unexpectedly. Please continue with the manual workload builder.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <StepProgress activeStep={1} />

      <div className="mb-8 max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          Plain-English AI Intake
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-content-primary">
          Describe your LLM workloads in plain English
        </h1>
        <p className="mt-2 text-content-muted">
          Our server-side LLM parses your description into structured fields, marks every inferred estimate clearly, and sends you to the review screen before any costs are calculated.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="surface-card space-y-5 p-6 lg:col-span-8">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="ai-description" className="field-label !mb-0">
                Workload description
              </label>
              <span
                className={`font-mono text-xs tabular-nums ${
                  description.length > MAX_CHARS ? "font-semibold text-rose-400" : "text-content-muted"
                }`}
              >
                {description.length} / {MAX_CHARS}
              </span>
            </div>
            <textarea
              id="ai-description"
              rows={7}
              maxLength={MAX_CHARS}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field resize-y leading-relaxed"
              placeholder="Example: We run a customer support bot on a frontier model, around 40,000 chats monthly, with long system prompts. We also run a nightly ticket classification job processing 200,000 tickets."
            />
            <p className="mt-2 text-xs text-content-muted">
              Include approximate monthly volume, model tier or name, prompt length, and whether tasks can run asynchronously (batch).
            </p>
          </div>

          {errorMsg && (
            <StatusBanner tone="warning" title="AI intake unavailable — manual mode ready">
              <p>{errorMsg}</p>
              <Link to="/calculator" className="btn-secondary mt-3 !py-1.5 !text-xs">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Open Manual Builder
              </Link>
            </StatusBanner>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link to="/calculator" className="btn-secondary">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Skip to Manual Builder
            </Link>
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Extracting Workloads...
                </>
              ) : (
                <>
                  Extract &amp; Review
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="space-y-4 lg:col-span-4">
          <div className="surface-card p-5">
            <h2 className="text-sm font-semibold text-content-primary">Try an example</h2>
            <div className="mt-3 space-y-2.5">
              {AI_EXAMPLE_PROMPTS.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDescription(ex)}
                  className="w-full rounded-xl border border-navy-border bg-navy-surface p-3 text-left text-xs leading-relaxed text-content-secondary transition-colors duration-150 hover:border-brand-violet/60 hover:bg-navy-elevated"
                >
                  &ldquo;{ex}&rdquo;
                </button>
              ))}
            </div>
          </div>

          <div className="surface-card p-5">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-cyan" aria-hidden="true" />
              <div className="space-y-1.5 text-xs leading-relaxed text-content-muted">
                <p className="font-semibold text-content-primary">Strict cost &amp; safety controls</p>
                <p>No LLM is ever used for pricing or arithmetic. All AI outputs are strictly validated against a Pydantic schema.</p>
                <p>Protected by IP rate limiting, 2,000-character input caps, and a hard concurrency-safe $5/day server spending cap.</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
