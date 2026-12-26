"""Deterministic cost engine tests covering all required scenarios and edge cases."""

from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.data.catalog import get_model
from app.schemas.workload import WorkloadLine
from app.services.cost_engine import (
    calculate_standard_cost,
    optimize_single_workload,
    optimize_workloads,
)


def _line(**overrides) -> WorkloadLine:
    base = {
        "id": "w1",
        "label": "Test Workload",
        "provider": "openai",
        "model": "gpt-6.3-astra",
        "monthly_requests": 10_000,
        "avg_input_tokens": 2_000,
        "avg_output_tokens": 500,
        "task_type": "chat",
        "quality_requirement": "must_stay_frontier",
        "repeated_prefix_pct": 0.0,
        "batch_eligible_pct": 0.0,
    }
    base.update(overrides)
    return WorkloadLine(**base)


def test_1_current_cost_calculation_exact_decimal():
    """Verify exact baseline calculation against GPT-6.3 Astra official rates ($8/$40 per 1M)."""
    # 10,000 * 2,000 = 20M input tokens -> 20 * $8 = $160.00
    # 10,000 * 500   = 5M output tokens -> 5 * $40 = $200.00
    # Total = $360.00
    line = _line()
    result = optimize_single_workload(line)
    assert result.pricing_available is True
    assert result.current_monthly_cost_usd == 360.00

    # Direct formula check
    model = get_model("gpt-6.3-astra")
    assert model is not None
    assert calculate_standard_cost(model, Decimal("10000"), 2000, 500) == Decimal("360.00")


def test_2_model_downgrade_savings():
    """Verify cheaper model meeting quality requirement is selected and savings match difference."""
    line = _line(
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=40_000,
        avg_input_tokens=2_000,
        avg_output_tokens=500,
        task_type="classification_extraction",
        quality_requirement="cheapest_that_works",
    )
    result = optimize_single_workload(line)
    assert result.current_monthly_cost_usd == 1440.00
    assert result.recommended_model != "gpt-6.3-astra"
    assert result.levers.model_downgrade_usd > 1300.00
    assert result.optimized_monthly_cost_usd < result.current_monthly_cost_usd


def test_3_prompt_caching_savings_with_prefix_minimum():
    """Verify caching honors provider prefix minimums and write multiplier."""
    # Prefix = 60% of 4000 = 2400 tokens (>= 1024 minimum). Should unlock caching savings.
    eligible = _line(
        provider="anthropic",
        model="claude-opus-5-6",
        monthly_requests=20_000,
        avg_input_tokens=4_000,
        avg_output_tokens=400,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
        repeated_prefix_pct=60.0,
    )
    res_eligible = optimize_single_workload(eligible)
    assert res_eligible.levers.prompt_caching_usd > 0

    # Prefix = 50% of 1000 = 500 tokens (< 1024 minimum). Must NOT apply caching discount.
    below_min = _line(
        provider="anthropic",
        model="claude-opus-5-6",
        monthly_requests=20_000,
        avg_input_tokens=1_000,
        avg_output_tokens=400,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
        repeated_prefix_pct=50.0,
    )
    res_below = optimize_single_workload(below_min)
    assert res_below.levers.prompt_caching_usd == 0.0
    assert "minimum" in res_below.caching_note.lower()


def test_4_batch_savings_applies_only_to_eligible_share():
    """Verify batch discount applies strictly to the eligible fraction of traffic."""
    # Use frontier code_generation so no routing split interferes.
    half_batch = _line(
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=10_000,
        avg_input_tokens=2_000,
        avg_output_tokens=500,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
        batch_eligible_pct=50.0,
    )
    full_batch = _line(
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=10_000,
        avg_input_tokens=2_000,
        avg_output_tokens=500,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
        batch_eligible_pct=100.0,
    )
    res_half = optimize_single_workload(half_batch)
    res_full = optimize_single_workload(full_batch)

    assert res_full.levers.batch_processing_usd == pytest.approx(
        res_half.levers.batch_processing_usd * 2, abs=0.02
    )
    # DeepSeek has no 24h Batch API -> batch saving must be 0.
    ds = _line(
        provider="deepseek",
        model="deepseek-v4-pro",
        monthly_requests=10_000,
        avg_input_tokens=2_000,
        avg_output_tokens=500,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
        batch_eligible_pct=100.0,
    )
    res_ds = optimize_single_workload(ds)
    assert res_ds.levers.batch_processing_usd == 0.0


def test_5_routing_savings_disclosed_and_disabled_for_frontier_code():
    """Verify conservative routing applies for chat/RAG and stays off for frontier code gen."""
    chat = _line(
        provider="anthropic",
        model="claude-opus-5-6",
        monthly_requests=50_000,
        avg_input_tokens=1_500,
        avg_output_tokens=400,
        task_type="chat",
        quality_requirement="must_stay_frontier",
    )
    res_chat = optimize_single_workload(chat)
    assert res_chat.routing is not None
    assert res_chat.routing.applied is True
    assert res_chat.routing.routed_share_pct == 30.0
    assert res_chat.levers.routing_usd > 0

    code = _line(
        provider="anthropic",
        model="claude-opus-5-6",
        monthly_requests=50_000,
        avg_input_tokens=1_500,
        avg_output_tokens=400,
        task_type="code_generation",
        quality_requirement="must_stay_frontier",
    )
    res_code = optimize_single_workload(code)
    assert res_code.routing is not None
    assert res_code.routing.applied is False
    assert res_code.levers.routing_usd == 0.0


def test_6_no_double_counting_across_levers():
    """Prove exact lever sum equals (current - optimized) and caching is NOT computed on replaced model."""
    line = _line(
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=100_000,
        avg_input_tokens=4_000,
        avg_output_tokens=500,
        task_type="classification_extraction",
        quality_requirement="cheapest_that_works",
        repeated_prefix_pct=70.0,
        batch_eligible_pct=80.0,
    )
    res = optimize_single_workload(line)
    lever_sum = (
        res.levers.model_downgrade_usd
        + res.levers.routing_usd
        + res.levers.prompt_caching_usd
        + res.levers.batch_processing_usd
    )
    expected_saving = res.current_monthly_cost_usd - res.optimized_monthly_cost_usd
    assert lever_sum == pytest.approx(expected_saving, abs=0.05)

    # Specifically prove caching savings are tiny (on the replaced budget model),
    # NOT inflated as if calculated on GPT-6.3 Astra ($8/M input).
    assert res.levers.prompt_caching_usd < 100.00
    assert res.levers.model_downgrade_usd > 4_000.00


def test_groq_non_stacking_batch_and_cache():
    """Groq prohibits stacking Batch and Prompt Caching; engine must select only ONE lever."""
    from app.services.cost_engine import _evaluate_caching_and_batch

    groq_model = get_model("openai/gpt-oss-120b")
    assert groq_model is not None
    assert groq_model.stacks_cache_and_batch is False

    leg = _evaluate_caching_and_batch(
        model=groq_model,
        monthly_requests=Decimal("100000"),
        avg_input_tokens=4000,
        avg_output_tokens=500,
        repeated_prefix_pct=80,
        batch_eligible_pct=100,
    )
    # Exactly one of caching_saving or batch_saving must be zero!
    assert (leg.caching_saving == 0) ^ (leg.batch_saving == 0)
    assert "prohibits stacking" in leg.stacking_note.lower()


def test_edge_case_zero_requests():
    line = _line(monthly_requests=0)
    res = optimize_single_workload(line)
    assert res.current_monthly_cost_usd == 0.0
    assert res.optimized_monthly_cost_usd == 0.0
    assert res.monthly_savings_usd == 0.0
    assert res.savings_pct == 0.0


def test_edge_case_negative_tokens_rejected():
    with pytest.raises(ValidationError):
        _line(avg_input_tokens=-100)
    with pytest.raises(ValidationError):
        _line(avg_output_tokens=-5)
    with pytest.raises(ValidationError):
        _line(monthly_requests=-1)


def test_edge_case_missing_model_pricing_never_zero():
    """Unavailable pricing must return None, never $0."""
    unpriced = _line(provider="deepseek", model="deepseek-reasoner")
    res = optimize_single_workload(unpriced)
    assert res.pricing_available is False
    assert res.current_monthly_cost_usd is None
    assert res.optimized_monthly_cost_usd is None

    portfolio = optimize_workloads([unpriced])
    assert portfolio.has_unavailable_pricing is True
    assert portfolio.show_low_savings_alert_cta is False


def test_long_context_multiplier_applied():
    """OpenAI >272K input tokens doubles input rate ($8 -> $16/M) and 1.5x output ($40 -> $60/M)."""
    line = _line(
        provider="openai",
        model="gpt-6.3-astra",
        monthly_requests=100,
        avg_input_tokens=300_000,  # 30M input tokens * $16 = $480
        avg_output_tokens=1_000,   # 0.1M output tokens * $60 = $6
    )
    res = optimize_single_workload(line)
    assert res.current_monthly_cost_usd == 486.00


def test_multiple_workloads_and_meterline_cta_threshold():
    w1 = _line(id="w1", label="Support Bot", monthly_requests=40_000, task_type="chat")
    w2 = _line(
        id="w2",
        label="Nightly Classifier",
        monthly_requests=200_000,
        avg_input_tokens=1_000,
        avg_output_tokens=100,
        task_type="classification_extraction",
        quality_requirement="cheapest_that_works",
        batch_eligible_pct=100.0,
    )
    portfolio = optimize_workloads([w1, w2])
    assert len(portfolio.workloads) == 2
    assert portfolio.monthly_savings_usd > 1000.00
    assert portfolio.show_meterline_cta is True
    assert portfolio.show_low_savings_alert_cta is False
    assert portfolio.annual_savings_usd == pytest.approx(portfolio.monthly_savings_usd * 12, abs=0.05)


def test_low_savings_honest_alert_cta():
    """Already optimal workload must honestly show low savings and offer price-drop alerts."""
    already_cheap = _line(
        provider="mistral",
        model="ministral-3b-latest",
        monthly_requests=5_000,
        avg_input_tokens=500,
        avg_output_tokens=100,
        task_type="classification_extraction",
        quality_requirement="cheapest_that_works",
    )
    portfolio = optimize_workloads([already_cheap])
    assert portfolio.monthly_savings_usd < 50.00
    assert portfolio.show_low_savings_alert_cta is True
    assert portfolio.show_meterline_cta is False
