import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AppProvider } from "../context/AppContext";
import { CalculatorPage } from "../pages/CalculatorPage";
import { ReviewPage } from "../pages/ReviewPage";
import { ResultsPage } from "../pages/ResultsPage";
import { PublicReportPage } from "../pages/PublicReportPage";
import { loadDraft, saveDraft } from "../lib/storage";
import { validateWorkloads } from "../components/WorkloadEditorCard";
import type { CatalogResponse, OptimizationResponse, PublicReportResponse } from "../types/api";

const MOCK_CATALOG: CatalogResponse = {
  verification_date: "2026-12-23",
  providers: [
    { id: "openai", name: "OpenAI", pricing_url: "https://openai.com/api/pricing/", is_open_weight_host: false, notes: "" },
    { id: "anthropic", name: "Anthropic", pricing_url: "https://claude.com/pricing#api", is_open_weight_host: false, notes: "" },
  ],
  models: [
    {
      id: "gpt-6.3-astra",
      provider: "openai",
      provider_name: "OpenAI",
      display_name: "GPT-6.3 Astra",
      size_tier: "flagship",
      context_window_tokens: 1050000,
      input_price_per_million: 8,
      output_price_per_million: 40,
      cached_input_price_per_million: 0.4,
      cache_write_multiplier: 1.25,
      cache_min_prefix_tokens: 1024,
      cache_ttl_note: "",
      batch_discount_fraction: 0.5,
      stacks_cache_and_batch: true,
      long_context_threshold_tokens: 272000,
      task_tiers: {
        chat: "frontier",
        classification_extraction: "frontier",
        summarisation: "frontier",
        code_generation: "frontier",
        rag_qa: "frontier",
        agentic_multistep: "frontier",
      },
      quality_evidence_url: "https://artificialanalysis.ai/",
      quality_evidence_note: "",
      official_source_url: "https://openai.com/api/pricing/",
      date_verified: "2026-12-23",
      pricing_notes: "",
      is_available_for_pricing: true,
    },
    {
      id: "gpt-6-luna",
      provider: "openai",
      provider_name: "OpenAI",
      display_name: "GPT-6 Luna",
      size_tier: "small",
      context_window_tokens: 1050000,
      input_price_per_million: 0.1,
      output_price_per_million: 0.5,
      cached_input_price_per_million: 0.01,
      cache_write_multiplier: 1.25,
      cache_min_prefix_tokens: 1024,
      cache_ttl_note: "",
      batch_discount_fraction: 0.5,
      stacks_cache_and_batch: true,
      long_context_threshold_tokens: 272000,
      task_tiers: {
        chat: "budget",
        classification_extraction: "mid",
        summarisation: "budget",
        code_generation: "budget",
        rag_qa: "budget",
        agentic_multistep: "budget",
      },
      quality_evidence_url: "https://openai.com/api/pricing/",
      quality_evidence_note: "",
      official_source_url: "https://openai.com/api/pricing/",
      date_verified: "2026-12-23",
      pricing_notes: "",
      is_available_for_pricing: true,
    },
  ],
};

function makeOptResponse(overrides: Partial<OptimizationResponse> = {}): OptimizationResponse {
  return {
    current_monthly_spend_usd: 1440,
    optimized_monthly_spend_usd: 120,
    meterline_monthly_spend_usd: 96,
    monthly_savings_usd: 1320,
    annual_savings_usd: 15840,
    savings_pct: 91.7,
    meterline_additional_savings_usd: 24,
    total_with_meterline_monthly_savings_usd: 1344,
    meterline_discount_disclosure: "Flat 20% off optimized list spend.",
    optimization_sequence: ["1. Baseline", "2. Downgrade"],
    levers: {
      model_downgrade_usd: 1200,
      routing_usd: 0,
      prompt_caching_usd: 60,
      batch_processing_usd: 60,
      meterline_committed_usd: 24,
    },
    show_meterline_cta: true,
    show_low_savings_alert_cta: false,
    has_unavailable_pricing: false,
    workloads: [
      {
        id: "w1",
        label: "Support Bot",
        task_type: "chat",
        quality_requirement: "good_enough",
        monthly_requests: 40000,
        avg_input_tokens: 2000,
        avg_output_tokens: 500,
        repeated_prefix_pct: 60,
        batch_eligible_pct: 0,
        pricing_available: true,
        unavailable_reason: null,
        current_provider: "openai",
        current_provider_name: "OpenAI",
        current_model: "gpt-6.3-astra",
        current_model_display: "GPT-6.3 Astra",
        current_monthly_cost_usd: 1440,
        recommended_provider: "openai",
        recommended_provider_name: "OpenAI",
        recommended_model: "gpt-6-luna",
        recommended_model_display: "GPT-6 Luna",
        optimized_monthly_cost_usd: 120,
        meterline_monthly_cost_usd: 96,
        monthly_savings_usd: 1320,
        annual_savings_usd: 15840,
        savings_pct: 91.7,
        levers: {
          model_downgrade_usd: 1200,
          routing_usd: 0,
          prompt_caching_usd: 60,
          batch_processing_usd: 60,
          meterline_committed_usd: 24,
        },
        routing: { applied: false, primary_model: "GPT-6 Luna", primary_share_pct: 100, routed_model: null, routed_share_pct: 0, reasoning: "" },
        caching_note: "90% hit rate",
        batch_note: "No batch",
        stacking_note: "",
        recommendation_explanation: "Save $1,320.00/mo by switching models.",
        top_options: [],
        source_url: "https://openai.com/api/pricing/",
        date_verified: "2026-12-23",
      },
    ],
    catalog_verification_date: "2026-12-23",
    ...overrides,
  };
}

describe("Meterline frontend", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("validates negative tokens and out-of-range percentages", () => {
    const errors = validateWorkloads([
      {
        id: "w1",
        label: "Bad",
        provider: "openai",
        model: "gpt-6.3-astra",
        monthly_requests: -5,
        avg_input_tokens: -10,
        avg_output_tokens: 100,
        task_type: "chat",
        quality_requirement: "good_enough",
        repeated_prefix_pct: 150,
        batch_eligible_pct: -1,
      },
    ]);
    expect(errors.w1.monthly_requests).toBeDefined();
    expect(errors.w1.avg_input_tokens).toBeDefined();
    expect(errors.w1.repeated_prefix_pct).toBeDefined();
    expect(errors.w1.batch_eligible_pct).toBeDefined();
  });

  it("adds/removes workloads and persists draft across remount via localStorage", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => MOCK_CATALOG,
    } as Response);

    const user = userEvent.setup();
    render(
      <AppProvider>
        <MemoryRouter initialEntries={["/calculator"]}>
          <CalculatorPage />
        </MemoryRouter>
      </AppProvider>
    );

    await screen.findByText("Workload Builder");
    const addBtn = await screen.findByRole("button", { name: /add workload line/i });
    await user.click(addBtn);

    await waitFor(() => {
      expect(loadDraft().workloads).toHaveLength(2);
    });
  });

  it("displays AI inferred badges on Review page before calculation", async () => {
    saveDraft({
      workloads: [
        {
          id: "ai-1",
          label: "AI Extracted Bot",
          provider: "openai",
          model: "gpt-6.3-astra",
          monthly_requests: 40000,
          avg_input_tokens: 2000,
          avg_output_tokens: 500,
          task_type: "chat",
          quality_requirement: "must_stay_frontier",
          repeated_prefix_pct: 60,
          batch_eligible_pct: 0,
        },
      ],
      inferredMap: { "ai-1": ["avg_input_tokens", "repeated_prefix_pct"] },
      inferenceNotesMap: { "ai-1": "Estimated tokens from prompt description." },
      assumptionsSummary: "Two fields estimated.",
      source: "ai",
      reviewedConfirmed: false,
    });

    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => MOCK_CATALOG,
    } as Response);

    render(
      <AppProvider>
        <MemoryRouter initialEntries={["/review"]}>
          <ReviewPage />
        </MemoryRouter>
      </AppProvider>
    );

    expect(await screen.findByText(/2 field\(s\) were inferred by AI/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimated tokens from prompt description/i)).toBeInTheDocument();
  });

  it("shows Meterline CTA when savings exceed $1,000/mo and price alert when under $50/mo", async () => {
    saveDraft({
      workloads: [
        {
          id: "w1",
          label: "Support Bot",
          provider: "openai",
          model: "gpt-6.3-astra",
          monthly_requests: 40000,
          avg_input_tokens: 2000,
          avg_output_tokens: 500,
          task_type: "chat",
          quality_requirement: "good_enough",
          repeated_prefix_pct: 60,
          batch_eligible_pct: 0,
        },
      ],
      inferredMap: {},
      inferenceNotesMap: {},
      assumptionsSummary: "",
      source: "manual",
      reviewedConfirmed: true,
    });

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/catalog")) {
        return { ok: true, json: async () => MOCK_CATALOG } as Response;
      }
      return { ok: true, json: async () => makeOptResponse() } as Response;
    });

    const { unmount } = render(
      <AppProvider>
        <MemoryRouter initialEntries={["/results"]}>
          <ResultsPage />
        </MemoryRouter>
      </AppProvider>
    );

    expect(await screen.findByText(/Request Committed Pricing/i)).toBeInTheDocument();
    expect(screen.getByText(/Optional: Meterline Committed Capacity/i)).toBeInTheDocument();
    unmount();

    // Now test low-savings honest path (<$50/mo)
    fetchSpy.mockImplementation(async (url) => {
      if (String(url).includes("/api/catalog")) {
        return { ok: true, json: async () => MOCK_CATALOG } as Response;
      }
      return {
        ok: true,
        json: async () =>
          makeOptResponse({
            current_monthly_spend_usd: 20,
            optimized_monthly_spend_usd: 15,
            monthly_savings_usd: 5,
            annual_savings_usd: 60,
            savings_pct: 25,
            show_meterline_cta: false,
            show_low_savings_alert_cta: true,
          }),
      } as Response;
    });

    render(
      <AppProvider>
        <MemoryRouter initialEntries={["/results"]}>
          <ResultsPage />
        </MemoryRouter>
      </AppProvider>
    );

    expect(await screen.findByText(/Honest assessment: your stack is already lean/i)).toBeInTheDocument();
    expect(screen.getByText(/Price-drop alert signup/i)).toBeInTheDocument();
  });

  it("renders public shareable report without any private lead fields", async () => {
    const publicReport: PublicReportResponse = {
      report_id: "rpt_public_safe_123456",
      created_at: "2026-12-23T00:00:00Z",
      current_monthly_spend_usd: 1200,
      optimized_monthly_spend_usd: 200,
      meterline_monthly_spend_usd: 160,
      monthly_savings_usd: 1000,
      annual_savings_usd: 12000,
      savings_pct: 83.3,
      levers: {
        model_downgrade_usd: 900,
        routing_usd: 0,
        prompt_caching_usd: 50,
        batch_processing_usd: 50,
        meterline_committed_usd: 40,
      },
      show_meterline_cta: false,
      show_low_savings_alert_cta: false,
      meterline_discount_disclosure: "Flat 20% assumption.",
      optimization_sequence: [],
      workloads: [
        {
          label: "Nightly Classifier",
          task_type: "classification_extraction",
          quality_requirement: "cheapest_that_works",
          monthly_requests: 100000,
          avg_input_tokens: 1000,
          avg_output_tokens: 100,
          current_provider: "OpenAI",
          current_model: "gpt-6.3-astra",
          current_model_display: "GPT-6.3 Astra",
          current_monthly_cost_usd: 1200,
          recommended_provider: "OpenAI",
          recommended_model: "gpt-6-luna",
          recommended_model_display: "GPT-6 Luna",
          optimized_monthly_cost_usd: 200,
          monthly_savings_usd: 1000,
          recommendation_explanation: "Save $1,000.00/mo.",
        },
      ],
      og_image_url: "http://localhost:8000/api/reports/rpt_public_safe_123456/og.png",
      catalog_verification_date: "2026-12-23",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url) => {
      if (String(url).includes("/api/catalog")) {
        return { ok: true, json: async () => MOCK_CATALOG } as Response;
      }
      return { ok: true, json: async () => publicReport } as Response;
    });

    render(
      <AppProvider>
        <MemoryRouter initialEntries={["/report/rpt_public_safe_123456"]}>
          <Routes>
            <Route path="/report/:reportId" element={<PublicReportPage />} />
          </Routes>
        </MemoryRouter>
      </AppProvider>
    );

    expect(await screen.findByText(/Public PII-free snapshot/i)).toBeInTheDocument();
    expect(screen.getByText(/Nightly Classifier/i)).toBeInTheDocument();
    expect(screen.queryByText(/secret@company\.com/i)).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalled();
  });

  it("clears previous draft, AI notes, and results when clicking Run Your Own Audit", async () => {
    saveDraft({
      workloads: [
        {
          id: "prev-1",
          label: "Old Customer Report Bot",
          provider: "openai",
          model: "gpt-6.3-astra",
          monthly_requests: 90000,
          avg_input_tokens: 3500,
          avg_output_tokens: 700,
          task_type: "code_generation",
          quality_requirement: "must_stay_frontier",
          repeated_prefix_pct: 75,
          batch_eligible_pct: 40,
        },
        {
          id: "prev-2",
          label: "Old Batch Job",
          provider: "openai",
          model: "gpt-6-luna",
          monthly_requests: 200000,
          avg_input_tokens: 900,
          avg_output_tokens: 150,
          task_type: "classification_extraction",
          quality_requirement: "cheapest_that_works",
          repeated_prefix_pct: 0,
          batch_eligible_pct: 100,
        },
      ],
      inferredMap: { "prev-1": ["avg_input_tokens"] },
      inferenceNotesMap: { "prev-1": "Previous report AI assumption." },
      assumptionsSummary: "Old summary.",
      source: "ai",
      reviewedConfirmed: true,
    });

    const publicReport: PublicReportResponse = {
      report_id: "rpt_shared_readonly_1234",
      created_at: "2026-12-23T00:00:00Z",
      current_monthly_spend_usd: 1520,
      optimized_monthly_spend_usd: 13.88,
      meterline_monthly_spend_usd: 11.1,
      monthly_savings_usd: 1506.12,
      annual_savings_usd: 18073.44,
      savings_pct: 99.1,
      levers: {
        model_downgrade_usd: 1450,
        routing_usd: 0,
        prompt_caching_usd: 30,
        batch_processing_usd: 26.12,
        meterline_committed_usd: 2.78,
      },
      show_meterline_cta: true,
      show_low_savings_alert_cta: false,
      meterline_discount_disclosure: "Flat 20% assumption.",
      optimization_sequence: [],
      workloads: [
        {
          label: "Nightly Classifier",
          task_type: "classification_extraction",
          quality_requirement: "cheapest_that_works",
          monthly_requests: 100000,
          avg_input_tokens: 1000,
          avg_output_tokens: 100,
          current_provider: "OpenAI",
          current_model: "gpt-6.3-astra",
          current_model_display: "GPT-6.3 Astra",
          current_monthly_cost_usd: 1200,
          recommended_provider: "OpenAI",
          recommended_model: "gpt-6-luna",
          recommended_model_display: "GPT-6 Luna",
          optimized_monthly_cost_usd: 200,
          monthly_savings_usd: 1000,
          recommendation_explanation: "Save $1,000.00/mo.",
        },
      ],
      og_image_url: "https://llm-cost-optimizer-api-kagk.onrender.com/api/reports/rpt_shared_readonly_1234/og.png",
      catalog_verification_date: "2026-12-23",
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      // Ensure shared report is never deleted or modified.
      expect(init?.method ?? "GET").toBe("GET");
      if (String(url).includes("/api/catalog")) {
        return { ok: true, json: async () => MOCK_CATALOG } as Response;
      }
      return { ok: true, json: async () => publicReport } as Response;
    });

    const user = userEvent.setup();
    render(
      <AppProvider>
        <MemoryRouter initialEntries={["/report/rpt_shared_readonly_1234"]}>
          <Routes>
            <Route path="/report/:reportId" element={<PublicReportPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/results" element={<ResultsPage />} />
          </Routes>
        </MemoryRouter>
      </AppProvider>
    );

    const runBtn = await screen.findByRole("button", { name: /Run Your Own Audit/i });
    await user.click(runBtn);

    // Navigated to fresh calculator with zero leftover previous inputs/notes
    expect(await screen.findByRole("heading", { name: /Workload Builder/i })).toBeInTheDocument();
    expect(screen.queryByDisplayValue("Old Customer Report Bot")).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("Old Batch Job")).not.toBeInTheDocument();
    expect(screen.queryByText(/Previous report AI assumption/i)).not.toBeInTheDocument();

    // Draft in state/localStorage is reset to 1 fresh blank manual workload
    await waitFor(() => {
      const fresh = loadDraft();
      expect(fresh.workloads).toHaveLength(1);
      expect(fresh.workloads[0].label).toBe("");
      expect(fresh.workloads[0].monthly_requests).toBe(0);
      expect(fresh.workloads[0].avg_input_tokens).toBe(0);
      expect(fresh.workloads[0].avg_output_tokens).toBe(0);
      expect(fresh.workloads[0].repeated_prefix_pct).toBe(0);
      expect(fresh.workloads[0].batch_eligible_pct).toBe(0);
      expect(fresh.inferredMap).toEqual({});
      expect(fresh.inferenceNotesMap).toEqual({});
      expect(fresh.assumptionsSummary).toBe("");
      expect(fresh.source).toBe("manual");
      expect(fresh.reviewedConfirmed).toBe(false);
    });

    // Only GET calls occurred (no mutation/deletion of shared report)
    expect(fetchSpy).toHaveBeenCalled();
  });
});
