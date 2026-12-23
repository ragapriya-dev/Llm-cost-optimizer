"""Deterministic Decimal-based LLM Cost Optimization Engine.

CRITICAL DESIGN RULES:
- Zero LLM calls. Pure deterministic arithmetic using Python `Decimal`.
- Unavailable pricing is treated as None (never $0).
- Non-double-counting sequence:
    1. Baseline current monthly cost (standard list rates, long-context aware)
    2. Model downgrade (task-type & quality-requirement eligible)
    3. Task routing split (only where defensible; disclosed exact split)
    4. Prompt caching (evaluated on the ACTIVE post-downgrade/post-routing models,
       honoring min prefix tokens, cache write multipliers, and hit-rate assumptions)
    5. Batch processing (50% discount applied strictly to batch-eligible fraction
       of the post-caching cost; for non-stacking providers like Groq, selects the
       single higher-saving lever between caching and batch)
    6. Meterline committed-capacity savings (disclosed flat 20% off optimized list spend)
"""

from decimal import Decimal, ROUND_HALF_UP
from dataclasses import dataclass

from app.data.catalog import (
    MODELS,
    PROVIDERS,
    TIER_RANK,
    VERIFICATION_DATE,
    ModelSpec,
    QualityTier,
    TaskType,
    get_model,
)
from app.schemas.workload import (
    LeverBreakdown,
    ModelOptionComparison,
    OptimizationResponse,
    QualityRequirement,
    RoutingDetail,
    WorkloadLine,
    WorkloadOptimizationResult,
)

ONE_MILLION = Decimal("1000000")
HUNDRED = Decimal("100")
TWO_DP = Decimal("0.01")
CACHE_HIT_RATE = Decimal("0.90")  # Conservative 90% hit / 10% write on repeated prefix
METERLINE_DISCOUNT = Decimal("0.20")  # Disclosed flat 20% committed-capacity assumption
METERLINE_CTA_THRESHOLD = Decimal("1000.00")
LOW_SAVINGS_THRESHOLD = Decimal("50.00")

OPTIMIZATION_SEQUENCE = [
    "1. Baseline current monthly cost calculated from official standard list prices (including long-context multipliers where applicable).",
    "2. Model downgrade selects the lowest-cost eligible model meeting the task-type quality requirement (frontier, mid, or budget).",
    "3. Task routing conservatively splits routine traffic to a lower-tier model where task risk is low (disclosed per workload; disabled for frontier code generation).",
    "4. Prompt caching is evaluated strictly on the active post-downgrade/post-routing model(s) using provider-specific prefix minimums, write multipliers, and 90% assumed hit rate on repeated prefixes.",
    "5. Batch processing applies provider batch discounts strictly to the batch-eligible share of the remaining cost. For providers that prohibit stacking caching and batch (e.g., Groq), only the single larger saving is applied.",
    "6. Meterline committed-capacity savings illustrate an optional flat 20% discount off optimized list spend (disclosed assumption, shown separately from list-price levers).",
]

METERLINE_DISCOUNT_DISCLOSURE = (
    "Assumed flat 20% committed-capacity discount applied to the optimized list-price monthly spend. "
    "This illustrative assumption is shown separately from provider list-price optimizations."
)


def _q2(value: Decimal) -> Decimal:
    return value.quantize(TWO_DP, rounding=ROUND_HALF_UP)


def _min_quality_rank(requirement: QualityRequirement) -> int:
    if requirement == "must_stay_frontier":
        return TIER_RANK["frontier"]
    if requirement == "good_enough":
        return TIER_RANK["mid"]
    return TIER_RANK["budget"]


def _effective_rates(model: ModelSpec, avg_input_tokens: int) -> tuple[Decimal, Decimal, Decimal | None]:
    """Return (input_rate, output_rate, cached_input_rate) accounting for long-context multipliers."""
    assert model.input_price_per_million is not None
    assert model.output_price_per_million is not None

    in_rate = model.input_price_per_million
    out_rate = model.output_price_per_million
    cached_rate = model.cached_input_price_per_million

    if (
        model.long_context_threshold_tokens is not None
        and avg_input_tokens > model.long_context_threshold_tokens
    ):
        if model.long_context_input_multiplier is not None:
            in_rate = in_rate * model.long_context_input_multiplier
            if cached_rate is not None:
                cached_rate = cached_rate * model.long_context_input_multiplier
        if model.long_context_output_multiplier is not None:
            out_rate = out_rate * model.long_context_output_multiplier

    return in_rate, out_rate, cached_rate


def calculate_standard_cost(
    model: ModelSpec,
    monthly_requests: Decimal,
    avg_input_tokens: int,
    avg_output_tokens: int,
) -> Decimal:
    """Calculate uncached, synchronous monthly cost using exact Decimal arithmetic."""
    if not model.is_available_for_pricing:
        raise ValueError(f"Pricing unavailable for model {model.id}")
    if monthly_requests == 0:
        return Decimal("0")

    in_rate, out_rate, _ = _effective_rates(model, avg_input_tokens)
    total_input_m = (monthly_requests * Decimal(avg_input_tokens)) / ONE_MILLION
    total_output_m = (monthly_requests * Decimal(avg_output_tokens)) / ONE_MILLION
    return (total_input_m * in_rate) + (total_output_m * out_rate)


def _calculate_cached_cost(
    model: ModelSpec,
    monthly_requests: Decimal,
    avg_input_tokens: int,
    avg_output_tokens: int,
    repeated_prefix_pct: Decimal,
) -> tuple[Decimal, str]:
    """Return (monthly_cost_after_caching, human_note). Never increases cost above uncached."""
    base_cost = calculate_standard_cost(model, monthly_requests, avg_input_tokens, avg_output_tokens)
    if monthly_requests == 0 or repeated_prefix_pct <= 0:
        return base_cost, "No repeated input prefix specified."

    in_rate, out_rate, cached_rate = _effective_rates(model, avg_input_tokens)
    if cached_rate is None or model.cache_min_prefix_tokens is None:
        return base_cost, f"Prompt caching pricing is unavailable for {model.display_name}; no caching discount applied."

    prefix_tokens = Decimal(avg_input_tokens) * (repeated_prefix_pct / HUNDRED)
    if prefix_tokens < Decimal(model.cache_min_prefix_tokens):
        return (
            base_cost,
            f"Repeated prefix (~{int(prefix_tokens)} tokens) is below {model.display_name}'s "
            f"{model.cache_min_prefix_tokens}-token caching minimum.",
        )

    dynamic_input_tokens = Decimal(avg_input_tokens) - prefix_tokens
    write_mult = model.cache_write_multiplier if model.cache_write_multiplier is not None else Decimal("1.00")

    prefix_m = (monthly_requests * prefix_tokens) / ONE_MILLION
    dynamic_m = (monthly_requests * dynamic_input_tokens) / ONE_MILLION
    output_m = (monthly_requests * Decimal(avg_output_tokens)) / ONE_MILLION

    hit_cost = prefix_m * CACHE_HIT_RATE * cached_rate
    write_cost = prefix_m * (Decimal("1") - CACHE_HIT_RATE) * in_rate * write_mult
    dynamic_cost = dynamic_m * in_rate
    output_cost = output_m * out_rate

    cached_total = hit_cost + write_cost + dynamic_cost + output_cost
    if cached_total >= base_cost:
        return base_cost, f"Prompt caching did not reduce cost for {model.display_name} after write overhead."

    return (
        cached_total,
        f"Assumes 90% cache hit / 10% write on ~{int(prefix_tokens)} repeated prefix tokens "
        f"({write_mult}x write, ${cached_rate}/M read).",
    )


def _calculate_batch_cost(
    cost_before_batch: Decimal,
    model: ModelSpec,
    batch_eligible_pct: Decimal,
) -> tuple[Decimal, str]:
    """Apply batch discount strictly to the eligible fraction of requests."""
    if cost_before_batch == 0 or batch_eligible_pct <= 0:
        return cost_before_batch, "No 24-hour batch-eligible traffic specified."
    if model.batch_discount_fraction is None:
        return cost_before_batch, f"{model.display_name} does not offer a 24-hour Batch API discount."

    eligible_share = batch_eligible_pct / HUNDRED
    discount = eligible_share * model.batch_discount_fraction
    after_batch = cost_before_batch * (Decimal("1") - discount)
    pct_display = int((model.batch_discount_fraction * HUNDRED).quantize(Decimal("1")))
    return (
        after_batch,
        f"Applied {pct_display}% batch discount strictly to {batch_eligible_pct}% eligible traffic.",
    )


@dataclass(frozen=True)
class _LegResult:
    base_cost: Decimal
    caching_saving: Decimal
    batch_saving: Decimal
    final_cost: Decimal
    caching_note: str
    batch_note: str
    stacking_note: str


def _evaluate_caching_and_batch(
    model: ModelSpec,
    monthly_requests: Decimal,
    avg_input_tokens: int,
    avg_output_tokens: int,
    repeated_prefix_pct: Decimal,
    batch_eligible_pct: Decimal,
) -> _LegResult:
    base_cost = calculate_standard_cost(model, monthly_requests, avg_input_tokens, avg_output_tokens)
    cached_cost, cache_note = _calculate_cached_cost(
        model, monthly_requests, avg_input_tokens, avg_output_tokens, repeated_prefix_pct
    )
    cache_saving_alone = max(Decimal("0"), base_cost - cached_cost)

    batch_alone_cost, batch_alone_note = _calculate_batch_cost(base_cost, model, batch_eligible_pct)
    batch_saving_alone = max(Decimal("0"), base_cost - batch_alone_cost)

    if model.stacks_cache_and_batch:
        # Non-double-counted sequence: cache first, then batch strictly on post-cache cost.
        final_cost, batch_after_cache_note = _calculate_batch_cost(cached_cost, model, batch_eligible_pct)
        batch_saving = max(Decimal("0"), cached_cost - final_cost)
        stacking_note = (
            f"{PROVIDERS[model.provider].name} allows stacking prompt caching and Batch API; "
            "batch discount is applied strictly to the post-cache cost to avoid double-counting."
            if (cache_saving_alone > 0 and batch_saving > 0)
            else ""
        )
        return _LegResult(
            base_cost=base_cost,
            caching_saving=cache_saving_alone,
            batch_saving=batch_saving,
            final_cost=final_cost,
            caching_note=cache_note,
            batch_note=batch_after_cache_note,
            stacking_note=stacking_note,
        )

    # Non-stacking provider (e.g., Groq, DeepSeek): choose the single larger lever only.
    if cache_saving_alone > 0 and batch_saving_alone > 0:
        if batch_saving_alone >= cache_saving_alone:
            return _LegResult(
                base_cost=base_cost,
                caching_saving=Decimal("0"),
                batch_saving=batch_saving_alone,
                final_cost=batch_alone_cost,
                caching_note="Skipped in favor of Batch API (cannot stack with Batch on this provider).",
                batch_note=batch_alone_note,
                stacking_note=(
                    f"{PROVIDERS[model.provider].name} prohibits stacking prompt caching with Batch API; "
                    "selected Batch API because it delivers the larger saving."
                ),
            )
        return _LegResult(
            base_cost=base_cost,
            caching_saving=cache_saving_alone,
            batch_saving=Decimal("0"),
            final_cost=cached_cost,
            caching_note=cache_note,
            batch_note="Skipped in favor of Prompt Caching (cannot stack with Caching on this provider).",
            stacking_note=(
                f"{PROVIDERS[model.provider].name} prohibits stacking prompt caching with Batch API; "
                "selected Prompt Caching because it delivers the larger saving."
            ),
        )

    if batch_saving_alone > 0:
        return _LegResult(
            base_cost=base_cost,
            caching_saving=Decimal("0"),
            batch_saving=batch_saving_alone,
            final_cost=batch_alone_cost,
            caching_note=cache_note,
            batch_note=batch_alone_note,
            stacking_note="",
        )

    return _LegResult(
        base_cost=base_cost,
        caching_saving=cache_saving_alone,
        batch_saving=Decimal("0"),
        final_cost=cached_cost,
        caching_note=cache_note,
        batch_note=batch_alone_note,
        stacking_note="",
    )


def _eligible_models(task_type: TaskType, min_rank: int, avg_input_tokens: int) -> list[ModelSpec]:
    candidates: list[ModelSpec] = []
    for m in MODELS.values():
        if not m.is_available_for_pricing:
            continue
        if m.context_window_tokens < avg_input_tokens:
            continue
        if TIER_RANK[m.task_tiers[task_type]] >= min_rank:
            candidates.append(m)
    return candidates


def _determine_routing_plan(
    primary: ModelSpec,
    task_type: TaskType,
    quality_requirement: QualityRequirement,
    avg_input_tokens: int,
    avg_output_tokens: int,
    monthly_requests: Decimal,
) -> tuple[ModelSpec | None, Decimal, str]:
    """Return (routed_model, routed_fraction, reasoning) if conservative routing lowers cost."""
    if monthly_requests == 0:
        return None, Decimal("0"), ""

    primary_tier_rank = TIER_RANK[primary.task_tiers[task_type]]
    routed_fraction = Decimal("0")
    target_rank = 1
    reasoning = ""

    if quality_requirement == "must_stay_frontier":
        if task_type in {"chat", "rag_qa", "summarisation", "classification_extraction"} and primary_tier_rank >= 3:
            routed_fraction = Decimal("0.30")
            target_rank = 2  # Route only to mid-tier minimum, never budget, when frontier required
            reasoning = (
                "Assumes 30% of requests are routine/low-ambiguity queries safe to route to a mid-tier model "
                "while keeping 70% on the frontier primary model."
            )
    elif quality_requirement == "good_enough":
        if task_type in {"chat", "rag_qa", "summarisation", "classification_extraction"} and primary_tier_rank >= 2:
            routed_fraction = Decimal("0.40")
            target_rank = 1
            reasoning = (
                "Assumes 40% of requests are simple patterns (greetings, short lookups, clean inputs) "
                "routed to a compact budget model, keeping 60% on the primary model."
            )

    if routed_fraction == 0:
        return None, Decimal("0"), ""

    routed_candidates = [
        m for m in _eligible_models(task_type, target_rank, avg_input_tokens) if m.id != primary.id
    ]
    if not routed_candidates:
        return None, Decimal("0"), ""

    primary_unit = calculate_standard_cost(primary, Decimal("1"), avg_input_tokens, avg_output_tokens)
    cheapest_routed = min(
        routed_candidates,
        key=lambda m: (calculate_standard_cost(m, Decimal("1"), avg_input_tokens, avg_output_tokens), m.id),
    )
    routed_unit = calculate_standard_cost(cheapest_routed, Decimal("1"), avg_input_tokens, avg_output_tokens)

    if routed_unit >= primary_unit:
        return None, Decimal("0"), ""

    return cheapest_routed, routed_fraction, reasoning


def _tradeoff_text(model: ModelSpec, current_model: ModelSpec, task_type: TaskType) -> str:
    tier = model.task_tiers[task_type]
    notes: list[str] = []
    if model.provider != current_model.provider:
        notes.append(f"Requires migrating API client to {PROVIDERS[model.provider].name}")
    else:
        notes.append(f"Stays on {PROVIDERS[model.provider].name}")

    if tier == "budget":
        notes.append("lower reasoning ceiling on edge cases")
    elif tier == "mid":
        notes.append("balanced quality-to-cost trade-off")
    else:
        notes.append("frontier quality tier")

    if model.provider == "deepseek":
        notes.append("Peak rate used; no Batch API")
    elif model.provider == "groq":
        notes.append("non-stacking cache/batch; fast LPU inference")
    elif model.cached_input_price_per_million is None:
        notes.append("no published cache discount")

    return "; ".join(notes).capitalize() + "."


def _build_top_options(
    current_model: ModelSpec,
    workload: WorkloadLine,
    current_cost_d: Decimal,
) -> list[ModelOptionComparison]:
    min_rank = _min_quality_rank(workload.quality_requirement)
    eligible = _eligible_models(workload.task_type, min_rank, workload.avg_input_tokens)
    if current_model not in eligible and current_model.is_available_for_pricing:
        eligible.append(current_model)

    req_d = Decimal(workload.monthly_requests)
    prefix_d = Decimal(str(workload.repeated_prefix_pct))
    batch_d = Decimal(str(workload.batch_eligible_pct))

    scored: list[tuple[Decimal, ModelSpec]] = []
    for m in eligible:
        leg = _evaluate_caching_and_batch(
            m, req_d, workload.avg_input_tokens, workload.avg_output_tokens, prefix_d, batch_d
        )
        scored.append((leg.final_cost, m))

    scored.sort(key=lambda pair: (pair[0], pair[1].id))
    top: list[ModelOptionComparison] = []
    for cost_d, m in scored[:3]:
        savings = current_cost_d - cost_d
        top.append(
            ModelOptionComparison(
                provider=m.provider,
                provider_name=PROVIDERS[m.provider].name,
                model=m.id,
                display_name=m.display_name,
                monthly_cost_usd=float(_q2(cost_d)),
                savings_vs_current_usd=float(_q2(savings)),
                quality_tier=m.task_tiers[workload.task_type],
                tradeoff=_tradeoff_text(m, current_model, workload.task_type),
                official_source_url=m.official_source_url,
                quality_evidence_url=m.quality_evidence_url,
                date_verified=m.date_verified,
            )
        )
    return top


def _one_sentence_explanation(
    current_model: ModelSpec,
    selected_model: ModelSpec,
    routed_model: ModelSpec | None,
    routed_fraction: Decimal,
    downgrade_saving: Decimal,
    routing_saving: Decimal,
    cache_saving: Decimal,
    batch_saving: Decimal,
    total_saving: Decimal,
    workload: WorkloadLine,
) -> str:
    if workload.monthly_requests == 0:
        return "Zero monthly requests produce $0.00 cost; add request volume to calculate potential savings."
    if total_saving <= Decimal("0.01"):
        return (
            f"{current_model.display_name} is already the lowest-cost verified option meeting your "
            f"'{workload.quality_requirement.replace('_', ' ')}' requirement with no additional discount levers unlocked."
        )

    actions: list[str] = []
    if downgrade_saving > Decimal("0.01") and selected_model.id != current_model.id:
        actions.append(f"switching from {current_model.display_name} to {selected_model.display_name}")
    else:
        actions.append(f"staying on {selected_model.display_name}")

    if routing_saving > Decimal("0.01") and routed_model is not None:
        pct = int((routed_fraction * HUNDRED).quantize(Decimal("1")))
        actions.append(f"routing {pct}% of routine requests to {routed_model.display_name}")
    if cache_saving > Decimal("0.01"):
        actions.append("enabling prompt caching on repeated prefixes")
    if batch_saving > Decimal("0.01"):
        actions.append("moving eligible traffic to the 24-hour Batch API")

    joined = (
        actions[0]
        if len(actions) == 1
        else (", ".join(actions[:-1]) + f", and {actions[-1]}")
    )
    return f"Save ${_q2(total_saving):,.2f}/mo by {joined}."


def optimize_single_workload(workload: WorkloadLine) -> WorkloadOptimizationResult:
    """Optimize a single workload line deterministically."""
    current_model = get_model(workload.model)
    provider_name = PROVIDERS[workload.provider].name

    if current_model is None or not current_model.is_available_for_pricing:
        reason = (
            f"Official pricing is unavailable for '{workload.model}'."
            if current_model is None
            else f"Official pricing is currently unavailable for {current_model.display_name}; excluded from totals rather than assumed $0."
        )
        return WorkloadOptimizationResult(
            id=workload.id,
            label=workload.label,
            task_type=workload.task_type,
            quality_requirement=workload.quality_requirement,
            monthly_requests=workload.monthly_requests,
            avg_input_tokens=workload.avg_input_tokens,
            avg_output_tokens=workload.avg_output_tokens,
            repeated_prefix_pct=workload.repeated_prefix_pct,
            batch_eligible_pct=workload.batch_eligible_pct,
            pricing_available=False,
            unavailable_reason=reason,
            current_provider=workload.provider,
            current_provider_name=provider_name,
            current_model=workload.model,
            current_model_display=current_model.display_name if current_model else workload.model,
            current_monthly_cost_usd=None,
            recommended_provider=None,
            recommended_provider_name=None,
            recommended_model=None,
            recommended_model_display=None,
            optimized_monthly_cost_usd=None,
            meterline_monthly_cost_usd=None,
            monthly_savings_usd=None,
            annual_savings_usd=None,
            savings_pct=None,
            levers=LeverBreakdown(
                model_downgrade_usd=0.0,
                routing_usd=0.0,
                prompt_caching_usd=0.0,
                batch_processing_usd=0.0,
                meterline_committed_usd=0.0,
            ),
            recommendation_explanation=reason,
            top_options=[],
            source_url=current_model.official_source_url if current_model else PROVIDERS[workload.provider].pricing_url,
            date_verified=VERIFICATION_DATE,
        )

    req_d = Decimal(workload.monthly_requests)
    prefix_d = Decimal(str(workload.repeated_prefix_pct))
    batch_d = Decimal(str(workload.batch_eligible_pct))

    # Step 1: Current baseline monthly cost
    current_cost_d = calculate_standard_cost(
        current_model, req_d, workload.avg_input_tokens, workload.avg_output_tokens
    )

    # Step 2: Model downgrade (lowest standard cost meeting task-type quality requirement)
    min_rank = _min_quality_rank(workload.quality_requirement)
    eligible = _eligible_models(workload.task_type, min_rank, workload.avg_input_tokens)
    if eligible:
        cheapest_eligible = min(
            eligible,
            key=lambda m: (calculate_standard_cost(m, req_d, workload.avg_input_tokens, workload.avg_output_tokens), m.id),
        )
        cheapest_eligible_cost = calculate_standard_cost(
            cheapest_eligible, req_d, workload.avg_input_tokens, workload.avg_output_tokens
        )
        if cheapest_eligible_cost < current_cost_d:
            selected_model = cheapest_eligible
            after_downgrade_cost = cheapest_eligible_cost
        else:
            selected_model = current_model
            after_downgrade_cost = current_cost_d
    else:
        selected_model = current_model
        after_downgrade_cost = current_cost_d

    downgrade_saving = max(Decimal("0"), current_cost_d - after_downgrade_cost)

    # Step 3: Conservative task routing split (only on active selected model)
    routed_model, routed_fraction, routing_reasoning = _determine_routing_plan(
        selected_model,
        workload.task_type,
        workload.quality_requirement,
        workload.avg_input_tokens,
        workload.avg_output_tokens,
        req_d,
    )

    if routed_model is not None and routed_fraction > 0:
        primary_reqs = req_d * (Decimal("1") - routed_fraction)
        routed_reqs = req_d * routed_fraction
        after_routing_cost = calculate_standard_cost(
            selected_model, primary_reqs, workload.avg_input_tokens, workload.avg_output_tokens
        ) + calculate_standard_cost(
            routed_model, routed_reqs, workload.avg_input_tokens, workload.avg_output_tokens
        )
        routing_saving = max(Decimal("0"), after_downgrade_cost - after_routing_cost)
        routing_detail = RoutingDetail(
            applied=True,
            primary_model=selected_model.display_name,
            primary_share_pct=float(((Decimal("1") - routed_fraction) * HUNDRED).quantize(Decimal("0.1"))),
            routed_model=routed_model.display_name,
            routed_share_pct=float((routed_fraction * HUNDRED).quantize(Decimal("0.1"))),
            reasoning=routing_reasoning,
        )
    else:
        primary_reqs = req_d
        routed_reqs = Decimal("0")
        after_routing_cost = after_downgrade_cost
        routing_saving = Decimal("0")
        routing_detail = RoutingDetail(
            applied=False,
            primary_model=selected_model.display_name,
            primary_share_pct=100.0,
            reasoning="No routing split applied for this task type and quality tier.",
        )

    # Steps 4 & 5: Prompt caching and Batch processing on ACTIVE models (zero double-counting!)
    primary_leg = _evaluate_caching_and_batch(
        selected_model, primary_reqs, workload.avg_input_tokens, workload.avg_output_tokens, prefix_d, batch_d
    )
    if routed_model is not None and routed_reqs > 0:
        routed_leg = _evaluate_caching_and_batch(
            routed_model, routed_reqs, workload.avg_input_tokens, workload.avg_output_tokens, prefix_d, batch_d
        )
        caching_saving = primary_leg.caching_saving + routed_leg.caching_saving
        batch_saving = primary_leg.batch_saving + routed_leg.batch_saving
        optimized_cost_d = primary_leg.final_cost + routed_leg.final_cost
        stacking_note = " ".join(filter(None, [primary_leg.stacking_note, routed_leg.stacking_note]))
    else:
        caching_saving = primary_leg.caching_saving
        batch_saving = primary_leg.batch_saving
        optimized_cost_d = primary_leg.final_cost
        stacking_note = primary_leg.stacking_note

    total_saving_d = max(Decimal("0"), current_cost_d - optimized_cost_d)
    meterline_saving_d = optimized_cost_d * METERLINE_DISCOUNT
    meterline_cost_d = optimized_cost_d - meterline_saving_d
    savings_pct = (
        float(((total_saving_d / current_cost_d) * HUNDRED).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))
        if current_cost_d > 0
        else 0.0
    )

    # Round individual levers cleanly while keeping sum consistent
    q_downgrade = _q2(downgrade_saving)
    q_routing = _q2(routing_saving)
    q_caching = _q2(caching_saving)
    q_batch = _q2(batch_saving)
    q_meterline = _q2(meterline_saving_d)
    q_current = _q2(current_cost_d)
    q_optimized = _q2(optimized_cost_d)
    q_savings = _q2(total_saving_d)

    explanation = _one_sentence_explanation(
        current_model=current_model,
        selected_model=selected_model,
        routed_model=routed_model,
        routed_fraction=routed_fraction,
        downgrade_saving=downgrade_saving,
        routing_saving=routing_saving,
        cache_saving=caching_saving,
        batch_saving=batch_saving,
        total_saving=total_saving_d,
        workload=workload,
    )

    return WorkloadOptimizationResult(
        id=workload.id,
        label=workload.label,
        task_type=workload.task_type,
        quality_requirement=workload.quality_requirement,
        monthly_requests=workload.monthly_requests,
        avg_input_tokens=workload.avg_input_tokens,
        avg_output_tokens=workload.avg_output_tokens,
        repeated_prefix_pct=workload.repeated_prefix_pct,
        batch_eligible_pct=workload.batch_eligible_pct,
        pricing_available=True,
        current_provider=current_model.provider,
        current_provider_name=PROVIDERS[current_model.provider].name,
        current_model=current_model.id,
        current_model_display=current_model.display_name,
        current_monthly_cost_usd=float(q_current),
        recommended_provider=selected_model.provider,
        recommended_provider_name=PROVIDERS[selected_model.provider].name,
        recommended_model=selected_model.id,
        recommended_model_display=selected_model.display_name,
        optimized_monthly_cost_usd=float(q_optimized),
        meterline_monthly_cost_usd=float(_q2(meterline_cost_d)),
        monthly_savings_usd=float(q_savings),
        annual_savings_usd=float(_q2(total_saving_d * Decimal("12"))),
        savings_pct=savings_pct,
        levers=LeverBreakdown(
            model_downgrade_usd=float(q_downgrade),
            routing_usd=float(q_routing),
            prompt_caching_usd=float(q_caching),
            batch_processing_usd=float(q_batch),
            meterline_committed_usd=float(q_meterline),
        ),
        routing=routing_detail,
        caching_note=primary_leg.caching_note,
        batch_note=primary_leg.batch_note,
        stacking_note=stacking_note,
        recommendation_explanation=explanation,
        top_options=_build_top_options(current_model, workload, current_cost_d),
        source_url=selected_model.official_source_url,
        date_verified=selected_model.date_verified,
    )


def optimize_workloads(workloads: list[WorkloadLine]) -> OptimizationResponse:
    """Optimize a batch of workload lines and aggregate portfolio metrics."""
    results = [optimize_single_workload(w) for w in workloads]

    total_current = Decimal("0")
    total_optimized = Decimal("0")
    total_downgrade = Decimal("0")
    total_routing = Decimal("0")
    total_caching = Decimal("0")
    total_batch = Decimal("0")
    total_meterline = Decimal("0")
    has_unavailable = False

    for r in results:
        if not r.pricing_available or r.current_monthly_cost_usd is None or r.optimized_monthly_cost_usd is None:
            has_unavailable = True
            continue
        total_current += Decimal(str(r.current_monthly_cost_usd))
        total_optimized += Decimal(str(r.optimized_monthly_cost_usd))
        total_downgrade += Decimal(str(r.levers.model_downgrade_usd))
        total_routing += Decimal(str(r.levers.routing_usd))
        total_caching += Decimal(str(r.levers.prompt_caching_usd))
        total_batch += Decimal(str(r.levers.batch_processing_usd))
        total_meterline += Decimal(str(r.levers.meterline_committed_usd))

    total_savings = max(Decimal("0"), total_current - total_optimized)
    total_meterline_spend = max(Decimal("0"), total_optimized - total_meterline)
    savings_pct = (
        float(((total_savings / total_current) * HUNDRED).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))
        if total_current > 0
        else 0.0
    )

    return OptimizationResponse(
        current_monthly_spend_usd=float(_q2(total_current)),
        optimized_monthly_spend_usd=float(_q2(total_optimized)),
        meterline_monthly_spend_usd=float(_q2(total_meterline_spend)),
        monthly_savings_usd=float(_q2(total_savings)),
        annual_savings_usd=float(_q2(total_savings * Decimal("12"))),
        savings_pct=savings_pct,
        meterline_additional_savings_usd=float(_q2(total_meterline)),
        total_with_meterline_monthly_savings_usd=float(_q2(total_savings + total_meterline)),
        meterline_discount_disclosure=METERLINE_DISCOUNT_DISCLOSURE,
        optimization_sequence=OPTIMIZATION_SEQUENCE,
        levers=LeverBreakdown(
            model_downgrade_usd=float(_q2(total_downgrade)),
            routing_usd=float(_q2(total_routing)),
            prompt_caching_usd=float(_q2(total_caching)),
            batch_processing_usd=float(_q2(total_batch)),
            meterline_committed_usd=float(_q2(total_meterline)),
        ),
        show_meterline_cta=total_savings > METERLINE_CTA_THRESHOLD,
        show_low_savings_alert_cta=total_savings < LOW_SAVINGS_THRESHOLD and not has_unavailable,
        has_unavailable_pricing=has_unavailable,
        workloads=results,
        catalog_verification_date=VERIFICATION_DATE,
    )
