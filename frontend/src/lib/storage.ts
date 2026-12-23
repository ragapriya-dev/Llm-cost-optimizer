import type { DraftState } from "../types/api";
import { createDefaultWorkload } from "./constants";

const DRAFT_KEY = "meterline_workload_draft_v1";

export function getInitialDraft(): DraftState {
  return {
    workloads: [createDefaultWorkload(1)],
    inferredMap: {},
    inferenceNotesMap: {},
    assumptionsSummary: "",
    source: "manual",
    reviewedConfirmed: false,
  };
}

export function loadDraft(): DraftState {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return getInitialDraft();
    const parsed = JSON.parse(raw) as Partial<DraftState>;
    if (!Array.isArray(parsed.workloads) || parsed.workloads.length === 0) {
      return getInitialDraft();
    }
    return {
      workloads: parsed.workloads,
      inferredMap: parsed.inferredMap ?? {},
      inferenceNotesMap: parsed.inferenceNotesMap ?? {},
      assumptionsSummary: parsed.assumptionsSummary ?? "",
      source: parsed.source === "ai" ? "ai" : "manual",
      reviewedConfirmed: Boolean(parsed.reviewedConfirmed),
    };
  } catch {
    return getInitialDraft();
  }
}

export function saveDraft(draft: DraftState): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore
  }
}
