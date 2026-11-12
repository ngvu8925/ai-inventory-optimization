// Lớp gọi API. Dev dùng proxy /api (xem vite.config.ts); production có thể đặt
// VITE_API_BASE=http://127.0.0.1:8000 khi build.

import type {
  AskResponse,
  AssistantStatus,
  AssumptionsResponse,
  CompareResponse,
  ForecastResponse,
  ModelMetricRow,
  PolicyParamsResponse,
  SimulationSummaryRow,
  SkuProfile,
  SkuSummary,
  ZeroTierRow,
} from "./types";

const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (typeof body?.detail === "string") detail = body.detail;
    } catch {
      // giữ message mặc định
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export const api = {
  skus: (q?: string) =>
    request<SkuSummary[]>(`/skus${query({ q })}`),
  skuProfile: (itemId: string) =>
    request<SkuProfile>(`/skus/${encodeURIComponent(itemId)}`),
  forecast: (itemId: string, model: string, fold: number) =>
    request<ForecastResponse>(
      `/skus/${encodeURIComponent(itemId)}/forecast${query({ model, fold })}`,
    ),
  policy: (
    itemId: string,
    policy: string,
    fold: number,
    model?: string,
  ) =>
    request<PolicyParamsResponse>(
      `/skus/${encodeURIComponent(itemId)}/policy${query({ policy, fold, model })}`,
    ),
  scenarios: () => request<{ id: string; label: string }[]>("/simulation/scenarios"),
  summary: (scenario: string) =>
    request<SimulationSummaryRow[]>(`/simulation/summary${query({ scenario })}`),
  compare: (scenario: string) =>
    request<CompareResponse>(`/simulation/compare${query({ scenario })}`),
  zeroTier: (scenario: string) =>
    request<ZeroTierRow[]>(`/simulation/by-zero-tier${query({ scenario })}`),
  metrics: () => request<ModelMetricRow[]>("/models/metrics"),
  assumptions: () => request<AssumptionsResponse>("/config/assumptions"),
  assistantStatus: () => request<AssistantStatus>("/assistant/status"),
  ask: (question: string) =>
    request<AskResponse>("/assistant/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    }),
};
