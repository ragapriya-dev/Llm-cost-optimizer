import type {
  ModelOptionComparison,
  OptimizationResponse,
  QualityRequirement,
  RoutingDetail,
  TaskType,
  WorkloadLine,
  WorkloadOptimizationResult,
} from "../types/api";
import {
  VERIFIED_CATALOG_DATE,
  VERIFIED_MODELS,
  VERIFIED_PROVIDERS,
  findVerifiedModel,
  type DetailedModelSpec,
} from "../data/verifiedCatalog";

const ONE_MILLION = 1_000_000;
const CACHE_HIT_RATE = 0.9; // Conservative 90% hit / 10% write on repeated prefix
const METERLINE_DISCOUNT = 0.2; // Disclosed flat 20% committed-capacity assumption
const METERLINE_CTA_THRESHOLD = 1000.0;
const LOW_SAVINGS_THRESHOLD = 50.0;

const TIER_RANK: Record<"budget" | "mid" | "frontier", number> = {
  budget: 1,
  mid: 2,
  frontier: 3,
};

export const OPTIMIZATION_SEQUENCE = [
  "1. Baseline current monthly cost calculated from official standard list prices (including long-context multipliers where applicable).",
  "2. Model downgrade selects the lowest-cost eligible model meeting the task-type quality requirement (frontier, mid, or budget).",
  "3. Task routing conservatively splits routine traffic to a lower-tier model where task risk is low (disclosed per workload; disabled for frontier code generation).",
  "4. Prompt caching is evaluated strictly on the active post-downgrade/post-routing model(s) using provider-specific prefix minimums, write multipliers, and 90% assumed hit rate on repeated prefixes.",
  "5. Batch processing applies provider batch discounts strictly to the batch-eligible share of the remaining cost. For providers that prohibit stacking caching and batch (e.g., Groq), only the single larger saving is applied.",
  "6. Meterline committed-capacity savings illustrate an optional flat 20% discount off optimized list spend (disclosed assumption, shown separately from list-price levers).",
];

export const METERLINE_DISCOUNT_DISCLOSURE =
  "Assumed flat 20% committed-capacity discount applied to the optimized list-price monthly spend. " +
  "This illustrative assumption is shown separately from provider list-price optimizations.";

function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function round1(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function minQualityRank(req: QualityRequirement): number {
  if (req === "must_stay_frontier") return TIER_RANK.frontier;
  if (req === "good_enough") return TIER_RANK.mid;
  return TIER_RANK.budget;
}

function providerName(id: string): string {
  return VERIFIED_PROVIDERS.find((p) => p.id === id)?.name ?? id;
}

function effectiveRates(
  model: DetailedModelSpec,
  avgInputTokens: number
): { inRate: number; outRate: number; cachedRate: number | null } {
  let inRate = model.input_price_per_million ?? 0;
  let outRate = model.output_price_per_million ?? 0;
  let cachedRate = model.cached_input_price_per_million;

  if (
    model.long_context_threshold_tokens !== null &&
    avgInputTokens > model.long_context_threshold_tokens
  ) {
    if (model.long_context_input_multiplier !== null) {
      inRate *= model.long_context_input_multiplier;
      if (cachedRate !== null) cachedRate *= model.long_context_input_multiplier;
    }
    if (model.long_context_output_multiplier !== null) {
      outRate *= model.long_context_output_multiplier;
    }
  }

  return { inRate, outRate, cachedRate };
}

export function calculateStandardCost(
  model: DetailedModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  if (
    !model.is_available_for_pricing ||
    model.input_price_per_million === null ||
    model.output_price_per_million === null
  ) {
    throw new Error(`Pricing unavailable for model ${model.id}`);
  }
  const safeReqs = Math.max(0, monthlyRequests);
  const safeIn = Math.max(0, avgInputTokens);
  const safeOut = Math.max(0, avgOutputTokens);
  if (safeReqs === 0 || (safeIn === 0 && safeOut === 0)) return 0;

  const { inRate, outRate } = effectiveRates(model, safeIn);
  const inputM = (safeReqs * safeIn) / ONE_MILLION;
  const outputM = (safeReqs * safeOut) / ONE_MILLION;
  return inputM * inRate + outputM * outRate;
}

function calculateCachedCost(
  model: DetailedModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPct: number
): { cost: number; note: string } {
  const base = calculateStandardCost(model, monthlyRequests, avgInputTokens, avgOutputTokens);
  if (monthlyRequests <= 0 || repeatedPrefixPct <= 0) {
    return { cost: base, note: "No repeated input prefix specified." };
  }

  const { inRate, outRate, cachedRate } = effectiveRates(model, avgInputTokens);
  if (cachedRate === null || model.cache_min_prefix_tokens === null) {
    return {
      cost: base,
      note: `Prompt caching pricing is unavailable for ${model.display_name}; no caching discount applied.`,
    };
  }

  const prefixTokens = avgInputTokens * (clamp(repeatedPrefixPct, 0, 100) / 100);
  if (prefixTokens < model.cache_min_prefix_tokens) {
    return {
      cost: base,
      note: `Repeated prefix (~${Math.floor(prefixTokens)} tokens) is below ${model.display_name}'s ${model.cache_min_prefix_tokens}-token caching minimum.`,
    };
  }

  const dynamicTokens = avgInputTokens - prefixTokens;
  const writeMult = model.cache_write_multiplier ?? 1.0;

  const prefixM = (monthlyRequests * prefixTokens) / ONE_MILLION;
  const dynamicM = (monthlyRequests * dynamicTokens) / ONE_MILLION;
  const outputM = (monthlyRequests * avgOutputTokens) / ONE_MILLION;

  const hitCost = prefixM * CACHE_HIT_RATE * cachedRate;
  const writeCost = prefixM * (1 - CACHE_HIT_RATE) * inRate * writeMult;
  const dynamicCost = dynamicM * inRate;
  const outputCost = outputM * outRate;

  const total = hitCost + writeCost + dynamicCost + outputCost;
  if (total >= base) {
    return {
      cost: base,
      note: `Prompt caching did not reduce cost for ${model.display_name} after write overhead.`,
    };
  }

  return {
    cost: total,
    note: `Assumes 90% cache hit / 10% write on ~${Math.floor(prefixTokens)} repeated prefix tokens (${writeMult}x write, $${cachedRate}/M read).`,
  };
}

function calculateBatchCost(
  costBeforeBatch: number,
  model: DetailedModelSpec,
  batchEligiblePct: number
): { cost: number; note: string } {
  if (costBeforeBatch <= 0 || batchEligiblePct <= 0) {
    return { cost: costBeforeBatch, note: "No 24-hour batch-eligible traffic specified." };
  }
  if (model.batch_discount_fraction === null) {
    return {
      cost: costBeforeBatch,
      note: `${model.display_name} does not offer a 24-hour Batch API discount.`,
    };
  }
  const safePct = clamp(batchEligiblePct, 0, 100);
  const discount = (safePct / 100) * model.batch_discount_fraction;
  return {
    cost: costBeforeBatch * (1 - discount),
    note: `Applied ${Math.round(model.batch_discount_fraction * 100)}% batch discount strictly to ${safePct}% eligible traffic.`,
  };
}

interface LegResult {
  cachingSaving: number;
  batchSaving: number;
  finalCost: number;
  cachingNote: string;
  batchNote: string;
  stackingNote: string;
}

export function evaluateCachingAndBatch(
  model: DetailedModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPct: number,
  batchEligiblePct: number
): LegResult {
  const base = calculateStandardCost(model, monthlyRequests, avgInputTokens, avgOutputTokens);
  const cached = calculateCachedCost(
    model,
    monthlyRequests,
    avgInputTokens,
    avgOutputTokens,
    repeatedPrefixPct
  );
  const cacheSavingAlone = Math.max(0, base - cached.cost);

  const batchAlone = calculateBatchCost(base, model, batchEligiblePct);
  const batchSavingAlone = Math.max(0, base - batchAlone.cost);

  if (model.stacks_cache_and_batch) {
    const batchAfterCache = calculateBatchCost(cached.cost, model, batchEligiblePct);
    const batchSaving = Math.max(0, cached.cost - batchAfterCache.cost);
    const stackingNote =
      cacheSavingAlone > 0 && batchSaving > 0
        ? `${providerName(model.provider)} allows stacking prompt caching and Batch API; batch discount is applied strictly to the post-cache cost to avoid double-counting.`
        : "";
    return {
      cachingSaving: cacheSavingAlone,
      batchSaving,
      finalCost: batchAfterCache.cost,
      cachingNote: cached.note,
      batchNote: batchAfterCache.note,
      stackingNote,
    };
  }

  // Non-stacking provider (e.g., Groq, DeepSeek, Flash-Lite): select the single larger lever only.
  if (cacheSavingAlone > 0 && batchSavingAlone > 0) {
    if (batchSavingAlone >= cacheSavingAlone) {
      return {
        cachingSaving: 0,
        batchSaving: batchSavingAlone,
        finalCost: batchAlone.cost,
        cachingNote: "Skipped in favor of Batch API (cannot stack with Batch on this provider).",
        batchNote: batchAlone.note,
        stackingNote: `${providerName(model.provider)} prohibits stacking prompt caching with Batch API; selected Batch API because it delivers the larger saving.`,
      };
    }
    return {
      cachingSaving: cacheSavingAlone,
      batchSaving: 0,
      finalCost: cached.cost,
      cachingNote: cached.note,
      batchNote: "Skipped in favor of Prompt Caching (cannot stack with Caching on this provider).",
      stackingNote: `${providerName(model.provider)} prohibits stacking prompt caching with Batch API; selected Prompt Caching because it delivers the larger saving.`,
    };
  }

  if (batchSavingAlone > 0) {
    return {
      cachingSaving: 0,
      batchSaving: batchSavingAlone,
      finalCost: batchAlone.cost,
      cachingNote: cached.note,
      batchNote: batchAlone.note,
      stackingNote: "",
    };
  }

  return {
    cachingSaving: cacheSavingAlone,
    batchSaving: 0,
    finalCost: cached.cost,
    cachingNote: cached.note,
    batchNote: batchAlone.note,
    stackingNote: "",
  };
}

function eligibleModels(taskType: TaskType, minRank: number, avgInputTokens: number): DetailedModelSpec[] {
  return VERIFIED_MODELS.filter(
    (m) =>
      m.is_available_for_pricing &&
      m.context_window_tokens >= avgInputTokens &&
      TIER_RANK[m.task_tiers[taskType]] >= minRank
  );
}

function determineRoutingPlan(
  primary: DetailedModelSpec,
  taskType: TaskType,
  qualityRequirement: QualityRequirement,
  avgInputTokens: number,
  avgOutputTokens: number,
  monthlyRequests: number
): { routedModel: DetailedModelSpec | null; routedFraction: number; reasoning: string } {
  if (monthlyRequests <= 0) {
    return { routedModel: null, routedFraction: 0, reasoning: "" };
  }

  const primaryRank = TIER_RANK[primary.task_tiers[taskType]];
  let routedFraction = 0;
  let targetRank = 1;
  let reasoning = "";

  const routableTasks: TaskType[] = ["chat", "rag_qa", "summarisation", "classification_extraction"];
  if (qualityRequirement === "must_stay_frontier" && routableTasks.includes(taskType) && primaryRank >= 3) {
    routedFraction = 0.3;
    targetRank = 2;
    reasoning =
      "Assumes 30% of requests are routine/low-ambiguity queries safe to route to a mid-tier model while keeping 70% on the frontier primary model.";
  } else if (qualityRequirement === "good_enough" && routableTasks.includes(taskType) && primaryRank >= 2) {
    routedFraction = 0.4;
    targetRank = 1;
    reasoning =
      "Assumes 40% of requests are simple patterns (greetings, short lookups, clean inputs) routed to a compact budget model, keeping 60% on the primary model.";
  }

  if (routedFraction === 0) {
    return { routedModel: null, routedFraction: 0, reasoning: "" };
  }

  const candidates = eligibleModels(taskType, targetRank, avgInputTokens).filter((m) => m.id !== primary.id);
  if (candidates.length === 0) {
    return { routedModel: null, routedFraction: 0, reasoning: "" };
  }

  const primaryUnit = calculateStandardCost(primary, 1, avgInputTokens, avgOutputTokens);
  const cheapest = [...candidates].sort((a, b) => {
    const diff =
      calculateStandardCost(a, 1, avgInputTokens, avgOutputTokens) -
      calculateStandardCost(b, 1, avgInputTokens, avgOutputTokens);
    return diff !== 0 ? diff : a.id.localeCompare(b.id);
  })[0];

  if (calculateStandardCost(cheapest, 1, avgInputTokens, avgOutputTokens) >= primaryUnit) {
    return { routedModel: null, routedFraction: 0, reasoning: "" };
  }

  return { routedModel: cheapest, routedFraction, reasoning };
}

function tradeoffText(model: DetailedModelSpec, current: DetailedModelSpec, taskType: TaskType): string {
  const tier = model.task_tiers[taskType];
  const notes: string[] = [
    model.provider !== current.provider
      ? `Requires migrating API client to ${providerName(model.provider)}`
      : `Stays on ${providerName(model.provider)}`,
  ];
  if (tier === "budget") notes.push("lower reasoning ceiling on edge cases");
  else if (tier === "mid") notes.push("balanced quality-to-cost trade-off");
  else notes.push("frontier quality tier");

  if (model.provider === "deepseek") notes.push("Peak rate used; no Batch API");
  else if (model.provider === "groq") notes.push("non-stacking cache/batch; fast LPU inference");
  else if (model.cached_input_price_per_million === null) notes.push("no published cache discount");

  const joined = notes.join("; ");
  return joined.charAt(0).toUpperCase() + joined.slice(1) + ".";
}

function buildTopOptions(
  current: DetailedModelSpec,
  workload: WorkloadLine,
  currentCost: number
): ModelOptionComparison[] {
  const minRank = minQualityRank(workload.quality_requirement);
  const eligible = eligibleModels(workload.task_type, minRank, workload.avg_input_tokens);
  if (!eligible.some((m) => m.id === current.id) && current.is_available_for_pricing) {
    eligible.push(current);
  }

  const scored = eligible.map((m) => {
    const leg = evaluateCachingAndBatch(
      m,
      workload.monthly_requests,
      workload.avg_input_tokens,
      workload.avg_output_tokens,
      workload.repeated_prefix_pct,
      workload.batch_eligible_pct
    );
    return { cost: leg.finalCost, model: m };
  });

  scored.sort((a, b) => (a.cost !== b.cost ? a.cost - b.cost : a.model.id.localeCompare(b.model.id)));

  return scored.slice(0, 3).map(({ cost, model }) => ({
    provider: model.provider,
    provider_name: providerName(model.provider),
    model: model.id,
    display_name: model.display_name,
    monthly_cost_usd: round2(cost),
    savings_vs_current_usd: round2(currentCost - cost),
    quality_tier: model.task_tiers[workload.task_type],
    tradeoff: tradeoffText(model, current, workload.task_type),
    official_source_url: model.official_source_url,
    quality_evidence_url: model.quality_evidence_url,
    date_verified: model.date_verified,
  }));
}

export function optimizeSingleWorkloadLocal(rawWorkload: WorkloadLine): WorkloadOptimizationResult {
  const workload: WorkloadLine = {
    ...rawWorkload,
    monthly_requests: Math.max(0, Number.isFinite(rawWorkload.monthly_requests) ? rawWorkload.monthly_requests : 0),
    avg_input_tokens: Math.max(0, Number.isFinite(rawWorkload.avg_input_tokens) ? rawWorkload.avg_input_tokens : 0),
    avg_output_tokens: Math.max(0, Number.isFinite(rawWorkload.avg_output_tokens) ? rawWorkload.avg_output_tokens : 0),
    repeated_prefix_pct: clamp(rawWorkload.repeated_prefix_pct, 0, 100),
    batch_eligible_pct: clamp(rawWorkload.batch_eligible_pct, 0, 100),
  };

  const currentModel = findVerifiedModel(workload.model);
  const pName = providerName(workload.provider);

  if (!currentModel || !currentModel.is_available_for_pricing) {
    const reason = !currentModel
      ? `Official pricing is unavailable for '${workload.model}'.`
      : `Official pricing is currently unavailable for ${currentModel.display_name}; excluded from totals rather than assumed $0.`;
    return {
      id: workload.id,
      label: workload.label,
      task_type: workload.task_type,
      quality_requirement: workload.quality_requirement,
      monthly_requests: workload.monthly_requests,
      avg_input_tokens: workload.avg_input_tokens,
      avg_output_tokens: workload.avg_output_tokens,
      repeated_prefix_pct: workload.repeated_prefix_pct,
      batch_eligible_pct: workload.batch_eligible_pct,
      pricing_available: false,
      unavailable_reason: reason,
      current_provider: workload.provider,
      current_provider_name: pName,
      current_model: workload.model,
      current_model_display: currentModel?.display_name ?? workload.model,
      current_monthly_cost_usd: null,
      recommended_provider: null,
      recommended_provider_name: null,
      recommended_model: null,
      recommended_model_display: null,
      optimized_monthly_cost_usd: null,
      meterline_monthly_cost_usd: null,
      monthly_savings_usd: null,
      annual_savings_usd: null,
      savings_pct: null,
      levers: {
        model_downgrade_usd: 0,
        routing_usd: 0,
        prompt_caching_usd: 0,
        batch_processing_usd: 0,
        meterline_committed_usd: 0,
      },
      routing: null,
      caching_note: "",
      batch_note: "",
      stacking_note: "",
      recommendation_explanation: reason,
      top_options: [],
      source_url: currentModel?.official_source_url ?? VERIFIED_PROVIDERS.find((p) => p.id === workload.provider)?.pricing_url ?? "",
      date_verified: VERIFIED_CATALOG_DATE,
    };
  }

  // Step 1: Current baseline monthly cost
  const currentCost = calculateStandardCost(
    currentModel,
    workload.monthly_requests,
    workload.avg_input_tokens,
    workload.avg_output_tokens
  );

  // Step 2: Model downgrade
  const minRank = minQualityRank(workload.quality_requirement);
  const eligible = eligibleModels(workload.task_type, minRank, workload.avg_input_tokens);
  let selectedModel = currentModel;
  let afterDowngradeCost = currentCost;

  if (eligible.length > 0) {
    const cheapest = [...eligible].sort((a, b) => {
      const diff =
        calculateStandardCost(a, workload.monthly_requests, workload.avg_input_tokens, workload.avg_output_tokens) -
        calculateStandardCost(b, workload.monthly_requests, workload.avg_input_tokens, workload.avg_output_tokens);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    })[0];
    const cheapestCost = calculateStandardCost(
      cheapest,
      workload.monthly_requests,
      workload.avg_input_tokens,
      workload.avg_output_tokens
    );
    if (cheapestCost < currentCost) {
      selectedModel = cheapest;
      afterDowngradeCost = cheapestCost;
    }
  }
  const downgradeSaving = Math.max(0, currentCost - afterDowngradeCost);

  // Step 3: Conservative routing split
  const plan = determineRoutingPlan(
    selectedModel,
    workload.task_type,
    workload.quality_requirement,
    workload.avg_input_tokens,
    workload.avg_output_tokens,
    workload.monthly_requests
  );

  let primaryReqs = workload.monthly_requests;
  let routedReqs = 0;
  let afterRoutingCost = afterDowngradeCost;
  let routingSaving = 0;
  let routingDetail: RoutingDetail;

  if (plan.routedModel && plan.routedFraction > 0) {
    primaryReqs = workload.monthly_requests * (1 - plan.routedFraction);
    routedReqs = workload.monthly_requests * plan.routedFraction;
    afterRoutingCost =
      calculateStandardCost(selectedModel, primaryReqs, workload.avg_input_tokens, workload.avg_output_tokens) +
      calculateStandardCost(plan.routedModel, routedReqs, workload.avg_input_tokens, workload.avg_output_tokens);
    routingSaving = Math.max(0, afterDowngradeCost - afterRoutingCost);
    routingDetail = {
      applied: true,
      primary_model: selectedModel.display_name,
      primary_share_pct: round1((1 - plan.routedFraction) * 100),
      routed_model: plan.routedModel.display_name,
      routed_share_pct: round1(plan.routedFraction * 100),
      reasoning: plan.reasoning,
    };
  } else {
    routingDetail = {
      applied: false,
      primary_model: selectedModel.display_name,
      primary_share_pct: 100,
      routed_model: null,
      routed_share_pct: 0,
      reasoning: "No routing split applied for this task type and quality tier.",
    };
  }

  // Steps 4 & 5: Prompt caching and Batch processing on active models (zero double-counting)
  const primaryLeg = evaluateCachingAndBatch(
    selectedModel,
    primaryReqs,
    workload.avg_input_tokens,
    workload.avg_output_tokens,
    workload.repeated_prefix_pct,
    workload.batch_eligible_pct
  );

  let cachingSaving = primaryLeg.cachingSaving;
  let batchSaving = primaryLeg.batchSaving;
  let optimizedCost = primaryLeg.finalCost;
  let stackingNote = primaryLeg.stackingNote;

  if (plan.routedModel && routedReqs > 0) {
    const routedLeg = evaluateCachingAndBatch(
      plan.routedModel,
      routedReqs,
      workload.avg_input_tokens,
      workload.avg_output_tokens,
      workload.repeated_prefix_pct,
      workload.batch_eligible_pct
    );
    cachingSaving += routedLeg.cachingSaving;
    batchSaving += routedLeg.batchSaving;
    optimizedCost += routedLeg.finalCost;
    stackingNote = [primaryLeg.stackingNote, routedLeg.stackingNote].filter(Boolean).join(" ");
  }

  const totalSaving = Math.max(0, currentCost - optimizedCost);
  const meterlineSaving = optimizedCost * METERLINE_DISCOUNT;
  const meterlineCost = optimizedCost - meterlineSaving;
  const savingsPct = currentCost > 0 ? round1((totalSaving / currentCost) * 100) : 0;

  let explanation: string;
  if (workload.monthly_requests === 0) {
    explanation = "Zero monthly requests produce $0.00 cost; add request volume to calculate potential savings.";
  } else if (totalSaving <= 0.01) {
    explanation = `${currentModel.display_name} is already the lowest-cost verified option meeting your '${workload.quality_requirement.replace(/_/g, " ")}' requirement with no additional discount levers unlocked.`;
  } else {
    const actions: string[] = [];
    if (downgradeSaving > 0.01 && selectedModel.id !== currentModel.id) {
      actions.push(`switching from ${currentModel.display_name} to ${selectedModel.display_name}`);
    } else {
      actions.push(`staying on ${selectedModel.display_name}`);
    }
    if (routingSaving > 0.01 && plan.routedModel) {
      actions.push(`routing ${Math.round(plan.routedFraction * 100)}% of routine requests to ${plan.routedModel.display_name}`);
    }
    if (cachingSaving > 0.01) actions.push("enabling prompt caching on repeated prefixes");
    if (batchSaving > 0.01) actions.push("moving eligible traffic to the 24-hour Batch API");

    const joined = actions.length === 1 ? actions[0] : `${actions.slice(0, -1).join(", ")}, and ${actions[actions.length - 1]}`;
    explanation = `Save $${round2(totalSaving).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo by ${joined}.`;
  }

  return {
    id: workload.id,
    label: workload.label,
    task_type: workload.task_type,
    quality_requirement: workload.quality_requirement,
    monthly_requests: workload.monthly_requests,
    avg_input_tokens: workload.avg_input_tokens,
    avg_output_tokens: workload.avg_output_tokens,
    repeated_prefix_pct: workload.repeated_prefix_pct,
    batch_eligible_pct: workload.batch_eligible_pct,
    pricing_available: true,
    unavailable_reason: null,
    current_provider: currentModel.provider,
    current_provider_name: providerName(currentModel.provider),
    current_model: currentModel.id,
    current_model_display: currentModel.display_name,
    current_monthly_cost_usd: round2(currentCost),
    recommended_provider: selectedModel.provider,
    recommended_provider_name: providerName(selectedModel.provider),
    recommended_model: selectedModel.id,
    recommended_model_display: selectedModel.display_name,
    optimized_monthly_cost_usd: round2(optimizedCost),
    meterline_monthly_cost_usd: round2(meterlineCost),
    monthly_savings_usd: round2(totalSaving),
    annual_savings_usd: round2(totalSaving * 12),
    savings_pct: savingsPct,
    levers: {
      model_downgrade_usd: round2(downgradeSaving),
      routing_usd: round2(routingSaving),
      prompt_caching_usd: round2(cachingSaving),
      batch_processing_usd: round2(batchSaving),
      meterline_committed_usd: round2(meterlineSaving),
    },
    routing: routingDetail,
    caching_note: primaryLeg.cachingNote,
    batch_note: primaryLeg.batchNote,
    stacking_note: stackingNote,
    recommendation_explanation: explanation,
    top_options: buildTopOptions(currentModel, workload, currentCost),
    source_url: selectedModel.official_source_url,
    date_verified: selectedModel.date_verified,
  };
}

export function optimizeWorkloadsLocal(workloads: WorkloadLine[]): OptimizationResponse {
  const results = workloads.map(optimizeSingleWorkloadLocal);
  let totalCurrent = 0;
  let totalOptimized = 0;
  let totalDowngrade = 0;
  let totalRouting = 0;
  let totalCaching = 0;
  let totalBatch = 0;
  let totalMeterline = 0;
  let hasUnavailable = false;

  for (const r of results) {
    if (!r.pricing_available || r.current_monthly_cost_usd === null || r.optimized_monthly_cost_usd === null) {
      hasUnavailable = true;
      continue;
    }
    totalCurrent += r.current_monthly_cost_usd;
    totalOptimized += r.optimized_monthly_cost_usd;
    totalDowngrade += r.levers.model_downgrade_usd;
    totalRouting += r.levers.routing_usd;
    totalCaching += r.levers.prompt_caching_usd;
    totalBatch += r.levers.batch_processing_usd;
    totalMeterline += r.levers.meterline_committed_usd;
  }

  const totalSavings = Math.max(0, totalCurrent - totalOptimized);
  const totalMeterlineSpend = Math.max(0, totalOptimized - totalMeterline);
  const savingsPct = totalCurrent > 0 ? round1((totalSavings / totalCurrent) * 100) : 0;

  return {
    current_monthly_spend_usd: round2(totalCurrent),
    optimized_monthly_spend_usd: round2(totalOptimized),
    meterline_monthly_spend_usd: round2(totalMeterlineSpend),
    monthly_savings_usd: round2(totalSavings),
    annual_savings_usd: round2(totalSavings * 12),
    savings_pct: savingsPct,
    meterline_additional_savings_usd: round2(totalMeterline),
    total_with_meterline_monthly_savings_usd: round2(totalSavings + totalMeterline),
    meterline_discount_disclosure: METERLINE_DISCOUNT_DISCLOSURE,
    optimization_sequence: OPTIMIZATION_SEQUENCE,
    levers: {
      model_downgrade_usd: round2(totalDowngrade),
      routing_usd: round2(totalRouting),
      prompt_caching_usd: round2(totalCaching),
      batch_processing_usd: round2(totalBatch),
      meterline_committed_usd: round2(totalMeterline),
    },
    show_meterline_cta: totalSavings > METERLINE_CTA_THRESHOLD,
    show_low_savings_alert_cta: totalSavings < LOW_SAVINGS_THRESHOLD && !hasUnavailable,
    has_unavailable_pricing: hasUnavailable,
    workloads: results,
    catalog_verification_date: VERIFIED_CATALOG_DATE,
  };
}
