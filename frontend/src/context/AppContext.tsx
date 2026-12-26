import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CatalogResponse, DraftState, OptimizationResponse, WorkloadLine } from "../types/api";
import { api } from "../lib/api";
import { clearDraft, getInitialDraft, loadDraft, saveDraft } from "../lib/storage";
import { createBlankWorkload } from "../lib/constants";
import { VERIFIED_CATALOG } from "../data/verifiedCatalog";

export type DataSourceMode = "api" | "local_snapshot";

interface AppContextValue {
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

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogSource, setCatalogSource] = useState<DataSourceMode>("api");
  const [draft, setDraft] = useState<DraftState>(() => loadDraft());
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [lastResult, setLastResultState] = useState<OptimizationResponse | null>(null);
  const [calculationSource, setCalculationSource] = useState<DataSourceMode | null>(null);
  const [calculatorResetCount, setCalculatorResetCount] = useState<number>(0);

  const setLastResult = useCallback((res: OptimizationResponse | null, source?: DataSourceMode) => {
    setLastResultState(res);
    setCalculationSource(res ? source ?? "api" : null);
  }, []);

  const reloadCatalog = useCallback(() => {
    setCatalogLoading(true);
    setCatalogError(null);
    api
      .getCatalog()
      .then((data) => {
        setCatalog(data);
        setCatalogSource("api");
        setCatalogLoading(false);
      })
      .catch(() => {
        // Honest fallback: use verified bundled snapshot so Phase 2 calculator remains functional offline.
        setCatalog(VERIFIED_CATALOG);
        setCatalogSource("local_snapshot");
        setCatalogError(null);
        setCatalogLoading(false);
      });
  }, []);

  useEffect(() => {
    reloadCatalog();
  }, [reloadCatalog]);

  useEffect(() => {
    saveDraft(draft);
    setLastSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  }, [draft]);

  const setWorkloads = useCallback((workloads: WorkloadLine[], source: "manual" | "ai" = "manual") => {
    setDraft((prev) => ({
      ...prev,
      workloads,
      source,
      reviewedConfirmed: false,
    }));
  }, []);

  const applyAIDraft = useCallback(
    (payload: {
      workloads: WorkloadLine[];
      inferredMap: Record<string, string[]>;
      inferenceNotesMap: Record<string, string>;
      assumptionsSummary: string;
    }) => {
      setDraft({
        workloads: payload.workloads,
        inferredMap: payload.inferredMap,
        inferenceNotesMap: payload.inferenceNotesMap,
        assumptionsSummary: payload.assumptionsSummary,
        source: "ai",
        reviewedConfirmed: false,
      });
      setLastResult(null);
    },
    [setLastResult]
  );

  const updateWorkload = useCallback(
    (id: string, patch: Partial<WorkloadLine>, clearInferredField?: string) => {
      setDraft((prev) => {
        const nextWorkloads = prev.workloads.map((w) => (w.id === id ? { ...w, ...patch } : w));
        const nextInferred = { ...prev.inferredMap };
        if (clearInferredField && nextInferred[id]) {
          nextInferred[id] = nextInferred[id].filter((f) => f !== clearInferredField);
        }
        return {
          ...prev,
          workloads: nextWorkloads,
          inferredMap: nextInferred,
          reviewedConfirmed: false,
        };
      });
    },
    []
  );

  const addWorkload = useCallback((workload: WorkloadLine) => {
    setDraft((prev) => ({
      ...prev,
      workloads: [...prev.workloads, workload],
      reviewedConfirmed: false,
    }));
  }, []);

  const removeWorkload = useCallback((id: string) => {
    setDraft((prev) => {
      const next = prev.workloads.filter((w) => w.id !== id);
      const nextInferred = { ...prev.inferredMap };
      delete nextInferred[id];
      const nextNotes = { ...prev.inferenceNotesMap };
      delete nextNotes[id];
      return {
        ...prev,
        workloads: next,
        inferredMap: nextInferred,
        inferenceNotesMap: nextNotes,
        reviewedConfirmed: false,
      };
    });
  }, []);

  const confirmReview = useCallback(() => {
    setDraft((prev) => ({ ...prev, reviewedConfirmed: true }));
  }, []);

  const resetDraft = useCallback(() => {
    clearDraft();
    setDraft(getInitialDraft());
    setLastResult(null);
    setCalculatorResetCount((c) => c + 1);
  }, [setLastResult]);

  const startFreshAudit = useCallback(() => {
    clearDraft();
    setDraft({
      workloads: [createBlankWorkload()],
      inferredMap: {},
      inferenceNotesMap: {},
      assumptionsSummary: "",
      source: "manual",
      reviewedConfirmed: false,
    });
    setLastResult(null);
    setCalculatorResetCount((c) => c + 1);
  }, [setLastResult]);

  return (
    <AppContext.Provider
      value={{
        catalog,
        catalogLoading,
        catalogError,
        catalogSource,
        reloadCatalog,
        draft,
        lastSavedAt,
        setWorkloads,
        applyAIDraft,
        updateWorkload,
        addWorkload,
        removeWorkload,
        confirmReview,
        resetDraft,
        startFreshAudit,
        calculatorResetCount,
        lastResult,
        calculationSource,
        setLastResult,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
