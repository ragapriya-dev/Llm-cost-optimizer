import { describe, expect, it } from "vitest";
import { VERIFIED_MODELS, findVerifiedModel } from "../data/verifiedCatalog";
import {
  calculateStandardCost,
  evaluateCachingAndBatch,
  optimizeSingleWorkloadLocal,
  optimizeWorkloadsLocal,
} from "../utils/costEngine";
import { validateWorkloads } from "../components/WorkloadEditorCard";
import type { WorkloadLine } from "../types/api";

function makeLine(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "w1",
    label: "Test Workload",
    provider: "openai",
    model: "gpt-6.3-astra",
    monthly_requests: 10_000,
    avg_input_tokens: 2_000,
    avg_output_tokens: 500,
    task_type: "chat",
    quality_requirement: "must_stay_frontier",
    repeated_prefix_pct: 0,
    batch_eligible_pct: 0,
    ...overrides,
  };
}

describe("Phase 2 Deterministic Cost Engine (Frontend)", () => {
  it("calculates exact current monthly cost from official rates", () => {
    // 10k * 2000 = 20M input @ $8 = $160; 10k * 500 = 5M output @ $40 = $200 => $360.00
    const res = optimizeSingleWorkloadLocal(makeLine());
    expect(res.pricing_available).toBe(true);
    expect(res.current_monthly_cost_usd).toBe(360);

    const astra = findVerifiedModel("gpt-6.3-astra")!;
    expect(calculateStandardCost(astra, 10_000, 2_000, 500)).toBeCloseTo(360, 6);
  });

  it("calculates model downgrade savings respecting quality tier", () => {
    const res = optimizeSingleWorkloadLocal(
      makeLine({
        monthly_requests: 40_000,
        task_type: "classification_extraction",
        quality_requirement: "cheapest_that_works",
      })
    );
    expect(res.current_monthly_cost_usd).toBe(1440);
    expect(res.recommended_model).not.toBe("gpt-6.3-astra");
    expect(res.levers.model_downgrade_usd).toBeGreaterThan(1300);
    expect(res.top_options.length).toBe(3);
    expect(res.top_options[0].monthly_cost_usd).toBeLessThanOrEqual(
      res.top_options[1].monthly_cost_usd
    );
  });

  it("applies prompt caching only when prefix clears provider minimum tokens", () => {
    const eligible = optimizeSingleWorkloadLocal(
      makeLine({
        provider: "anthropic",
        model: "claude-opus-5-6",
        monthly_requests: 20_000,
        avg_input_tokens: 4_000,
        avg_output_tokens: 400,
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
        repeated_prefix_pct: 60, // 2400 tokens >= 1024 min
      })
    );
    expect(eligible.levers.prompt_caching_usd).toBeGreaterThan(0);

    const belowMin = optimizeSingleWorkloadLocal(
      makeLine({
        provider: "anthropic",
        model: "claude-opus-5-6",
        monthly_requests: 20_000,
        avg_input_tokens: 1_000,
        avg_output_tokens: 400,
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
        repeated_prefix_pct: 50, // 500 tokens < 1024 min
      })
    );
    expect(belowMin.levers.prompt_caching_usd).toBe(0);
    expect(belowMin.caching_note.toLowerCase()).toContain("minimum");
  });

  it("applies batch discounts strictly to eligible share and returns $0 when unavailable", () => {
    const half = optimizeSingleWorkloadLocal(
      makeLine({
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
        batch_eligible_pct: 50,
      })
    );
    const full = optimizeSingleWorkloadLocal(
      makeLine({
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
        batch_eligible_pct: 100,
      })
    );
    expect(full.levers.batch_processing_usd).toBeCloseTo(half.levers.batch_processing_usd * 2, 2);

    const deepseek = optimizeSingleWorkloadLocal(
      makeLine({
        provider: "deepseek",
        model: "deepseek-v4-pro",
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
        batch_eligible_pct: 100,
      })
    );
    expect(deepseek.levers.batch_processing_usd).toBe(0);
  });

  it("applies conservative routing for chat and disables it for frontier code generation", () => {
    const chat = optimizeSingleWorkloadLocal(
      makeLine({
        provider: "anthropic",
        model: "claude-opus-5-6",
        monthly_requests: 50_000,
        task_type: "chat",
        quality_requirement: "must_stay_frontier",
      })
    );
    expect(chat.routing?.applied).toBe(true);
    expect(chat.routing?.routed_share_pct).toBe(30);
    expect(chat.levers.routing_usd).toBeGreaterThan(0);

    const code = optimizeSingleWorkloadLocal(
      makeLine({
        provider: "anthropic",
        model: "claude-opus-5-6",
        monthly_requests: 50_000,
        task_type: "code_generation",
        quality_requirement: "must_stay_frontier",
      })
    );
    expect(code.routing?.applied).toBe(false);
    expect(code.levers.routing_usd).toBe(0);
  });

  it("never double-counts optimization levers and keeps Meterline 20% separate", () => {
    const portfolio = optimizeWorkloadsLocal([
      makeLine({
        monthly_requests: 100_000,
        avg_input_tokens: 4_000,
        avg_output_tokens: 500,
        task_type: "classification_extraction",
        quality_requirement: "cheapest_that_works",
        repeated_prefix_pct: 70,
        batch_eligible_pct: 80,
      }),
    ]);

    const res = portfolio.workloads[0];
    const leverSum =
      res.levers.model_downgrade_usd +
      res.levers.routing_usd +
      res.levers.prompt_caching_usd +
      res.levers.batch_processing_usd;
    const expectedSaving =
      (res.current_monthly_cost_usd ?? 0) - (res.optimized_monthly_cost_usd ?? 0);

    expect(leverSum).toBeCloseTo(expectedSaving, 1);
    // Caching must run on the cheap replaced model, NOT on GPT-6.3 Astra ($8/M input)
    expect(res.levers.prompt_caching_usd).toBeLessThan(100);
    // Meterline committed capacity = exact flat 20% off optimized list spend
    expect(portfolio.meterline_monthly_spend_usd).toBeCloseTo(
      portfolio.optimized_monthly_spend_usd * 0.8,
      2
    );
    expect(portfolio.meterline_additional_savings_usd).toBeCloseTo(
      portfolio.optimized_monthly_spend_usd * 0.2,
      2
    );
  });

  it("selects only ONE lever on non-stacking Groq models", () => {
    const groq = findVerifiedModel("openai/gpt-oss-120b")!;
    const leg = evaluateCachingAndBatch(groq, 100_000, 4_000, 500, 80, 100);
    const nonZeroCount = (leg.cachingSaving > 0 ? 1 : 0) + (leg.batchSaving > 0 ? 1 : 0);
    expect(nonZeroCount).toBe(1);
    expect(leg.stackingNote.toLowerCase()).toContain("prohibits stacking");
  });

  it("applies long-context multipliers and handles unavailable pricing as null", () => {
    const longCtx = optimizeSingleWorkloadLocal(
      makeLine({
        monthly_requests: 100,
        avg_input_tokens: 300_000, // 30M * $16 = $480
        avg_output_tokens: 1_000,  // 0.1M * $60 = $6
      })
    );
    expect(longCtx.current_monthly_cost_usd).toBe(486);

    const unavailable = optimizeSingleWorkloadLocal(
      makeLine({ provider: "deepseek", model: "deepseek-reasoner" })
    );
    expect(unavailable.pricing_available).toBe(false);
    expect(unavailable.current_monthly_cost_usd).toBeNull();
    expect(unavailable.optimized_monthly_cost_usd).toBeNull();
  });

  it("handles empty workload list and zero usage safely", () => {
    const empty = optimizeWorkloadsLocal([]);
    expect(empty.current_monthly_spend_usd).toBe(0);
    expect(empty.monthly_savings_usd).toBe(0);
    expect(empty.savings_pct).toBe(0);

    const zero = optimizeSingleWorkloadLocal(makeLine({ monthly_requests: 0 }));
    expect(zero.current_monthly_cost_usd).toBe(0);
    expect(zero.optimized_monthly_cost_usd).toBe(0);
    expect(zero.monthly_savings_usd).toBe(0);
  });

  it("validates empty labels, negative/fractional/huge inputs, and context overflow", () => {
    const errs = validateWorkloads(
      [
        makeLine({
          id: "bad-1",
          label: "   ",
          monthly_requests: -10,
          avg_input_tokens: 2_500_000,
          avg_output_tokens: 12.5,
          repeated_prefix_pct: 120,
          batch_eligible_pct: -5,
        }),
        makeLine({
          id: "bad-2",
          provider: "groq",
          model: "openai/gpt-oss-120b",
          avg_input_tokens: 200_000, // exceeds 131,072 context window
        }),
      ],
      VERIFIED_MODELS
    );

    expect(errs["bad-1"].label).toBeDefined();
    expect(errs["bad-1"].monthly_requests).toBeDefined();
    expect(errs["bad-1"].avg_input_tokens).toBeDefined();
    expect(errs["bad-1"].avg_output_tokens).toMatch(/whole number/i);
    expect(errs["bad-1"].repeated_prefix_pct).toBeDefined();
    expect(errs["bad-1"].batch_eligible_pct).toBeDefined();
    expect(errs["bad-2"].avg_input_tokens).toMatch(/context window/i);
  });
});
