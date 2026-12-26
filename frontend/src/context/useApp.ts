import { createContext, useContext } from "react";
import type { CatalogResponse, DraftState, OptimizationResponse, WorkloadLine } from "../types/api";

export type DataSourceMode = "api" | "local_snapshot";

export interface AppContextValue {
  catalog: CatalogResponse | null;
  catalogLoading: boolean;
  catalogError: string | null;
  catalogSource: DataSourceMode;
  reloadCatalog: () => void;
  draft: DraftState;
  lastSavedAt: string | null;
  setWorkloads: (workloads: WorkloadLine[], source?: "manual" | "ai") => void;
  applyAIDraft: (payload: {
    workloads: WorkloadLine[];
    inferredMap: Record<string, string[]>;
    inferenceNotesMap: Record<string, string>;
    assumptionsSummary: string;
  }) => void;
  updateWorkload: (id: string, patch: Partial<WorkloadLine>, clearInferredField?: string) => void;
  addWorkload: (workload: WorkloadLine) => void;
  removeWorkload: (id: string) => void;
  confirmReview: () => void;
  resetDraft: () => void;
  startFreshAudit: () => void;
  calculatorResetCount: number;
  lastResult: OptimizationResponse | null;
  calculationSource: DataSourceMode | null;
  setLastResult: (res: OptimizationResponse | null, source?: DataSourceMode) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
