import type {
  AIIntakeResponse,
  CatalogResponse,
  CreateReportResponse,
  HealthResponse,
  LeadCaptureResponse,
  OptimizationResponse,
  PriceAlertResponse,
  ProviderId,
  PublicReportResponse,
  SpendBand,
  WorkloadLine,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "https://llm-cost-optimizer-api-kagk.onrender.com").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      "Could not reach the Meterline API server. Please ensure the backend is running and try again.",
      0
    );
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === "string") {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        detail = String(errBody.detail[0].msg);
      }
    } catch {
      // keep default detail
    }
    throw new ApiError(detail, response.status);
  }

  return (await response.json()) as T;
}

export const api = {
  getHealth: () => requestJson<HealthResponse>("/api/health"),
  getCatalog: () => requestJson<CatalogResponse>("/api/catalog"),
  optimize: (workloads: WorkloadLine[]) =>
    requestJson<OptimizationResponse>("/api/optimize", {
      method: "POST",
      body: JSON.stringify({ workloads }),
    }),
  aiIntake: (description: string) =>
    requestJson<AIIntakeResponse>("/api/intake", {
      method: "POST",
      body: JSON.stringify({ description }),
    }),
  createReport: (workloads: WorkloadLine[]) =>
    requestJson<CreateReportResponse>("/api/reports", {
      method: "POST",
      body: JSON.stringify({ workloads }),
    }),
  getPublicReport: (reportId: string) =>
    requestJson<PublicReportResponse>(`/api/reports/${encodeURIComponent(reportId)}`),
  captureLead: (payload: {
    email: string;
    company_name?: string;
    role?: string;
    monthly_spend_band?: SpendBand | "";
    workloads: WorkloadLine[];
    report_id?: string | null;
    website?: string;
  }) =>
    requestJson<LeadCaptureResponse>("/api/leads", {
      method: "POST",
      body: JSON.stringify({
        email: payload.email,
        company_name: payload.company_name?.trim() || null,
        role: payload.role?.trim() || null,
        monthly_spend_band: payload.monthly_spend_band || null,
        workloads: payload.workloads,
        report_id: payload.report_id || null,
        website: payload.website || "",
      }),
    }),
  createPriceAlert: (payload: {
    email: string;
    watched_providers: ProviderId[];
    current_monthly_spend_usd?: number | null;
    website?: string;
  }) =>
    requestJson<PriceAlertResponse>("/api/alerts", {
      method: "POST",
      body: JSON.stringify({
        email: payload.email,
        watched_providers: payload.watched_providers,
        current_monthly_spend_usd: payload.current_monthly_spend_usd ?? null,
        website: payload.website || "",
      }),
    }),
};
