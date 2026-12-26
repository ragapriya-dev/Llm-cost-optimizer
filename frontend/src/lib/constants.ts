import type { QualityRequirement, SpendBand, TaskType, WorkloadLine } from "../types/api";

export const TASK_TYPE_OPTIONS: { value: TaskType; label: string; help: string }[] = [
  { value: "chat", label: "Chat", help: "Interactive support, copilots, or multi-turn conversation." },
  { value: "classification_extraction", label: "Classification / extraction", help: "Tagging, routing, sentiment, JSON field extraction." },
  { value: "summarisation", label: "Summarisation", help: "Digests, meeting notes, article or ticket summaries." },
  { value: "code_generation", label: "Code generation", help: "Autocomplete, PR reviews, refactors, SQL or scripts." },
  { value: "rag_qa", label: "RAG / Q&A", help: "Grounded answers over retrieved documents or knowledge bases." },
  { value: "agentic_multistep", label: "Agentic / multi-step", help: "Tool-calling loops, planning, and autonomous workflows." },
];

export const QUALITY_OPTIONS: { value: QualityRequirement; label: string; help: string }[] = [
  { value: "must_stay_frontier", label: "Must stay frontier", help: "Only frontier-tier models for this task type." },
  { value: "good_enough", label: "Good enough is fine", help: "Allow strong mid-tier models with conservative routing." },
  { value: "cheapest_that_works", label: "Cheapest that works", help: "Allow compact budget-tier models to minimize spend." },
];

export const SPEND_BAND_OPTIONS: { value: SpendBand; label: string }[] = [
  { value: "under_500", label: "Under $500 / mo" },
  { value: "500_to_2000", label: "$500 – $2,000 / mo" },
  { value: "2000_to_10000", label: "$2,000 – $10,000 / mo" },
  { value: "10000_to_50000", label: "$10,000 – $50,000 / mo" },
  { value: "over_50000", label: "Over $50,000 / mo" },
];

export function formatTaskType(taskType: TaskType): string {
  return TASK_TYPE_OPTIONS.find((t) => t.value === taskType)?.label ?? taskType;
}

export function formatQuality(q: QualityRequirement): string {
  return QUALITY_OPTIONS.find((item) => item.value === q)?.label ?? q;
}

export function formatUsd(amount: number | null | undefined, digits = 2): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "Unavailable";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function createBlankWorkload(): WorkloadLine {
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: "",
    provider: "openai",
    model: "gpt-6.3-astra",
    monthly_requests: 0,
    avg_input_tokens: 0,
    avg_output_tokens: 0,
    task_type: "chat",
    quality_requirement: "good_enough",
    repeated_prefix_pct: 0,
    batch_eligible_pct: 0,
  };
}

export function createDefaultWorkload(index = 1): WorkloadLine {
  return {
    id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: index === 1 ? "Customer Support Bot" : `Workload ${index}`,
    provider: "openai",
    model: "gpt-6.3-astra",
    monthly_requests: index === 1 ? 40000 : 10000,
    avg_input_tokens: index === 1 ? 2500 : 1000,
    avg_output_tokens: index === 1 ? 450 : 300,
    task_type: index === 1 ? "chat" : "classification_extraction",
    quality_requirement: index === 1 ? "good_enough" : "cheapest_that_works",
    repeated_prefix_pct: index === 1 ? 60 : 0,
    batch_eligible_pct: 0,
  };
}

export const AI_EXAMPLE_PROMPTS = [
  "We run a customer support bot on a frontier model, around 40,000 chats monthly, with long system prompts. We also run a nightly ticket classification job processing 200,000 tickets.",
  "Our engineering team uses Claude Opus 5.6 for 25,000 code reviews per month averaging 6,000 input tokens and 800 output tokens. Quality must stay frontier.",
  "We summarize 80,000 sales call transcripts overnight on Gemini 4 Carbon (~4,000 input tokens, 500 output tokens). All of them can wait up to 24 hours.",
];
