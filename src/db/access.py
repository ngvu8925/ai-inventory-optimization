"""Đọc dữ liệu từ PostgreSQL, trả về DataFrame giống hệt khi đọc file.

Mục tiêu: `src.api.services` chỉ cần đổi nguồn, không đổi logic tính toán.
Vì vậy tên cột, thứ tự cột và kiểu ngày được giữ như file gốc.
"""

from __future__ import annotations

from typing import Any, List

import pandas as pd
from sqlalchemy import select
from sqlalchemy.sql import Select

from src.db.schema import (
    daily_sales,
    forecast,
    forecast_error_sigma,
    get_engine,
    model_metrics,
    quantile_availability,
    simulation_by_zero_tier,
    simulation_summary,
)

DAILY_COLUMNS = [
    "date",
    "item_id",
    "dept_id",
    "cat_id",
    "store_id",
    "state_id",
    "d",
    "sales",
    "sell_price",
    "wm_yr_wk",
    "weekday",
    "wday",
    "month",
    "year",
    "event_name_1",
    "event_type_1",
    "event_name_2",
    "event_type_2",
    "snap_CA",
]

PREDICTION_COLUMNS = [
    "date",
    "item_id",
    "cat_id",
    "dept_id",
    "actual",
    "forecast",
    "q_0.1",
    "q_0.5",
    "q_0.9",
    "q_0.95",
    "fold",
    "origin_day",
    "model",
]

QUANTILE_DB_TO_FILE = {
    "q_0_1": "q_0.1",
    "q_0_5": "q_0.5",
    "q_0_9": "q_0.9",
    "q_0_95": "q_0.95",
}

QUANTILE_AVAILABILITY_DB_TO_FILE = {
    "has_q_0_1": "has_q_0.1",
    "has_q_0_5": "has_q_0.5",
    "has_q_0_9": "has_q_0.9",
    "has_q_0_95": "has_q_0.95",
}

SIMULATION_SUMMARY_COLUMNS = [
    "model",
    "policy",
    "scenario",
    "fill_rate_pooled",
    "fill_rate_mean_per_sku_fold",
    "stockout_rate",
    "cost_holding",
    "cost_ordering",
    "cost_shortage",
    "cost_total",
    "num_orders",
    "total_demand",
    "total_sold",
    "total_short",
    "count",
]

SIMULATION_BY_TIER_COLUMNS = [
    "model",
    "policy",
    "scenario",
    "zero_tier",
    "fill_rate_pooled",
    "fill_rate_mean_per_sku_fold",
    "stockout_rate",
    "cost_total",
    "total_demand",
    "total_sold",
    "total_short",
    "count",
]

MODEL_METRICS_COLUMNS = {
    "model": "model",
    "wape": "WAPE",
    "mase": "MASE",
    "mae": "MAE",
    "rmse": "RMSE",
    "bias": "Bias",
    "count": "Count",
    "wins_vs_ma_wape": "wins_vs_ma_wape",
    "wins_vs_ma_mase": "wins_vs_ma_mase",
    "wins_vs_lgbm_wape": "wins_vs_lgbm_wape",
    "wins_vs_lgbm_mase": "wins_vs_lgbm_mase",
}


def _read(statement: Select) -> pd.DataFrame:
    with get_engine().connect() as conn:
        return pd.read_sql(statement, conn)


def _select(table: Any, columns: List[str]) -> Select:
    return select(*[table.c[name] for name in columns])


def load_daily() -> pd.DataFrame:
    """Toàn bộ lịch sử bán hàng ngày (116.460 dòng)."""
    df = _read(_select(daily_sales, DAILY_COLUMNS))
    df["date"] = pd.to_datetime(df["date"])
    return df


def load_predictions(model: str) -> pd.DataFrame:
    """Dự báo 28 ngày của một mô hình cho 13 fold."""
    db_columns = [
        "date",
        "item_id",
        "cat_id",
        "dept_id",
        "actual",
        "forecast",
        "q_0_1",
        "q_0_5",
        "q_0_9",
        "q_0_95",
        "fold",
        "origin_day",
        "model",
    ]
    stmt = _select(forecast, db_columns).where(forecast.c.model == model)
    df = _read(stmt)
    df = df.rename(columns=QUANTILE_DB_TO_FILE)
    df["date"] = pd.to_datetime(df["date"])
    # Giống file gốc: mô hình không có phân vị thì không có cột q_*.
    for col in QUANTILE_DB_TO_FILE.values():
        if col in df.columns and df[col].isna().all():
            df = df.drop(columns=[col])
    return df[[c for c in PREDICTION_COLUMNS if c in df.columns]]


def load_quantile_availability() -> pd.DataFrame:
    df = _read(select(quantile_availability))
    df = df.rename(columns=QUANTILE_AVAILABILITY_DB_TO_FILE)
    return df.set_index("model")


def load_error_sigma() -> pd.DataFrame:
    columns = [
        "model",
        "fold",
        "item_id",
        "sigma_error",
        "n_error_obs",
        "fallback_used",
    ]
    return _read(_select(forecast_error_sigma, columns))


def load_simulation_summary(scenario: str) -> pd.DataFrame:
    stmt = _select(simulation_summary, SIMULATION_SUMMARY_COLUMNS).where(
        simulation_summary.c.scenario == scenario
    )
    return _read(stmt)


def load_simulation_by_tier(scenario: str) -> pd.DataFrame:
    stmt = _select(simulation_by_zero_tier, SIMULATION_BY_TIER_COLUMNS).where(
        simulation_by_zero_tier.c.scenario == scenario
    )
    return _read(stmt)


def load_model_metrics() -> pd.DataFrame:
    db_columns = list(MODEL_METRICS_COLUMNS)
    df = _read(_select(model_metrics, db_columns))
    return df.rename(columns=MODEL_METRICS_COLUMNS)
