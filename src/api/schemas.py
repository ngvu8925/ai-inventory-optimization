"""Pydantic schemas cho API Phase 6.

Schema chỉ mô tả **hình dạng** dữ liệu; mọi giá trị do `src/api/services.py`
cung cấp. Không có phép tính nào ở đây.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class SkuSummary(BaseModel):
    item_id: str
    dept_id: str
    cat_id: str
    zero_tier: str


class SkuProfile(SkuSummary):
    date_min: str
    date_max: str
    n_days: int
    total_sales: float
    mean_daily_sales: float
    zero_share: float


class ForecastPoint(BaseModel):
    date: str
    forecast: float
    actual: Optional[float] = None
    quantiles: Optional[Dict[str, float]] = None


class ForecastResponse(BaseModel):
    item_id: str
    model: str
    fold: int
    origin_day: int
    horizon: int
    quantiles_available: bool
    points: List[ForecastPoint]


class PolicyParamsResponse(BaseModel):
    item_id: str
    model: str
    policy: str
    fold: int
    origin_day: int
    params: Dict[str, Any] = Field(
        description="d_bar, sigma_d, safety_stock, rop, order_qty, ... do backend tính"
    )
    assumptions: Dict[str, Any]


class SimulationSummaryRow(BaseModel):
    model: str
    policy: str
    scenario: str
    fill_rate_pooled: float
    fill_rate_mean_per_sku_fold: float
    stockout_rate: float
    cost_holding: float
    cost_ordering: float
    cost_shortage: float
    cost_total: float
    num_orders: int
    total_demand: float
    total_sold: float
    total_short: float
    count: int


class CompareRankRow(SimulationSummaryRow):
    rank: int
    delta_cost_vs_baseline: float
    pct_cost_vs_baseline: float


class CompareResponse(BaseModel):
    scenario: str
    scenario_label: str
    baseline_cost_total: float
    rankings: List[CompareRankRow]
    oracle: Optional[Dict[str, Any]] = None
    note: str


class ZeroTierRow(BaseModel):
    model: str
    policy: str
    scenario: str
    zero_tier: str
    fill_rate_pooled: float
    fill_rate_mean_per_sku_fold: float
    stockout_rate: float
    cost_total: float
    total_demand: float
    total_sold: float
    total_short: float
    count: int


class ModelMetricRow(BaseModel):
    model: str
    WAPE: float
    MASE: float
    MAE: float
    RMSE: float
    Bias: float
    Count: int
    wins_vs_ma_wape: Optional[str] = None
    wins_vs_ma_mase: Optional[str] = None
    wins_vs_lgbm_wape: Optional[str] = None
    wins_vs_lgbm_mase: Optional[str] = None


class AssumptionsResponse(BaseModel):
    source: str
    provisional: bool
    note: str
    values: Dict[str, Any]


class ScenarioInfo(BaseModel):
    id: str
    label: str


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    max_tool_rounds: Optional[int] = Field(
        None, ge=1, le=10, description="Số vòng gọi tool tối đa (mặc định theo config)"
    )


class ToolCallTrace(BaseModel):
    tool: str
    arguments: Dict[str, Any]
    status: str
    reason: Optional[str] = None


class AskResponse(BaseModel):
    answer: str
    model: str
    tool_calls: List[ToolCallTrace]
    grounded: bool = Field(
        description="True nếu có ít nhất một tool trả status=ok (câu trả lời có số thật)"
    )
    rounds: int
    usage: Optional[Dict[str, Any]] = None


class AssistantStatus(BaseModel):
    provider: str
    model: str
    configured: bool
