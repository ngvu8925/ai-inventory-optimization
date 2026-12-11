// Kiểu dữ liệu khớp đúng response của FastAPI (src/api/schemas.py).
// Không có phép tính nào ở đây — chỉ mô tả hình dạng JSON.

export interface SkuSummary {
  item_id: string;
  dept_id: string;
  cat_id: string;
  zero_tier: string;
}

export interface SkuProfile extends SkuSummary {
  date_min: string;
  date_max: string;
  n_days: number;
  total_sales: number;
  mean_daily_sales: number;
  zero_share: number;
}

export interface ForecastPoint {
  date: string;
  forecast: number;
  actual?: number | null;
  quantiles?: Record<string, number> | null;
}

export interface ForecastResponse {
  item_id: string;
  model: string;
  fold: number;
  origin_day: number;
  horizon: number;
  quantiles_available: boolean;
  points: ForecastPoint[];
}

export type PolicyParamValue = number | string;

export interface PolicyParamsResponse {
  item_id: string;
  model: string;
  policy: string;
  fold: number;
  origin_day: number;
  params: Record<string, PolicyParamValue>;
  assumptions: {
    lead_time_days: number;
    service_level: number;
    z: number;
    reorder_quantity_days: number;
    baseline_window_days: number;
    sigma_error_used: number | null;
  };
}

export interface SimulationSummaryRow {
  model: string;
  policy: string;
  scenario: string;
  fill_rate_pooled: number;
  fill_rate_mean_per_sku_fold: number;
  stockout_rate: number;
  cost_holding: number;
  cost_ordering: number;
  cost_shortage: number;
  cost_total: number;
  num_orders: number;
  total_demand: number;
  total_sold: number;
  total_short: number;
  count: number;
}

export interface CompareRankRow extends SimulationSummaryRow {
  rank: number;
  delta_cost_vs_baseline: number;
  pct_cost_vs_baseline: number;
}

export interface CompareResponse {
  scenario: string;
  scenario_label: string;
  baseline_cost_total: number;
  rankings: CompareRankRow[];
  oracle: Record<string, unknown> | null;
  note: string;
}

export interface ZeroTierRow {
  model: string;
  policy: string;
  scenario: string;
  zero_tier: string;
  fill_rate_pooled: number;
  fill_rate_mean_per_sku_fold: number;
  stockout_rate: number;
  cost_total: number;
  total_demand: number;
  total_sold: number;
  total_short: number;
  count: number;
}

export interface ModelMetricRow {
  model: string;
  WAPE: number;
  MASE: number;
  MAE: number;
  RMSE: number;
  Bias: number;
  Count: number;
}

export interface AssumptionsResponse {
  source: string;
  provisional: boolean;
  note: string;
  values: Record<string, unknown>;
}

export interface ScenarioInfo {
  id: string;
  label: string;
}

export interface AssistantStatus {
  provider: string;
  model: string;
  configured: boolean;
}

export interface ToolCallTrace {
  tool: string;
  arguments: Record<string, unknown>;
  status: string;
  reason?: string | null;
}

export interface AskResponse {
  answer: string;
  model: string;
  tool_calls: ToolCallTrace[];
  grounded: boolean;
  rounds: number;
  usage?: Record<string, number | null> | null;
}
