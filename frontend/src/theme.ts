// Bảng màu và layout dùng chung cho biểu đồ.

export const PALETTE = [
  "#0f766e",
  "#2563eb",
  "#d97706",
  "#9333ea",
  "#dc2626",
  "#0891b2",
  "#65a30d",
  "#db2777",
  "#475569",
  "#c2410c",
];

const MODEL_COLORS: Record<string, string> = {
  Baseline: "#0f766e",
  Baseline_full_history: "#14b8a6",
  Naive: "#94a3b8",
  SeasonalNaive: "#64748b",
  MovingAverage: "#2563eb",
  LightGBM: "#d97706",
  Chronos2_History: "#9333ea",
  Chronos2_Covariates: "#c026d3",
  Chronos_Bolt: "#dc2626",
  "Oracle (lower bound, not a model)": "#475569",
};

export function modelColor(model: string): string {
  return MODEL_COLORS[model] ?? "#0f172a";
}

export const SCENARIO_LABELS: Record<string, string> = {
  normal: "Cơ sở",
  demand_spike: "Nhu cầu tăng đột biến",
  lead_time_extended: "Lead time kéo dài",
};

export const MODEL_CHOICES = [
  "Naive",
  "SeasonalNaive",
  "MovingAverage",
  "LightGBM",
  "Chronos2_History",
  "Chronos2_Covariates",
  "Chronos_Bolt",
];

export const POLICY_CHOICES = [
  "baseline",
  "baseline_full_history",
  "point_forecast",
  "point_forecast_window_sigma",
  "point_forecast_error_sigma",
  "quantile_forecast",
  "quantile_forecast_history_sigma",
];

export const BASELINE_POLICIES = new Set(["baseline", "baseline_full_history"]);

export const POLICY_LABELS: Record<string, string> = {
  baseline: "Baseline (trung bình lịch sử)",
  baseline_full_history: "Baseline (toàn bộ lịch sử)",
  point_forecast: "Point forecast · σ toàn bộ lịch sử",
  point_forecast_window_sigma: "Point forecast · σ cửa sổ 91 ngày",
  point_forecast_error_sigma: "Point forecast · σ sai số fold trước",
  quantile_forecast: "Quantile forecast · σ từ q0.1–q0.9",
  quantile_forecast_history_sigma: "Quantile forecast · σ toàn bộ lịch sử",
};
