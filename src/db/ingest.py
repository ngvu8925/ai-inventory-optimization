"""Nạp dữ liệu đã xử lý và kết quả Phase 3-5 vào PostgreSQL.

Chạy:
    python -m src.db.ingest            # nạp lại toàn bộ (idempotent)
    python -m src.db.ingest --drop     # xóa bảng rồi nạp lại

Không nạp dữ liệu thô M5; chỉ nạp những gì API/dashboard đang dùng.
"""

from __future__ import annotations

import argparse
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence

import pandas as pd
from sqlalchemy import delete, insert
from sqlalchemy.engine import Engine

from src.db import sources
from src.db.schema import (
    ALL_TABLES,
    create_all,
    daily_sales,
    drop_all,
    forecast,
    forecast_error_sigma,
    get_engine,
    ingest_meta,
    model_metrics,
    quantile_availability,
    simulation_by_zero_tier,
    simulation_summary,
)

QUANTILE_FILE_TO_DB = {
    "q_0.1": "q_0_1",
    "q_0.5": "q_0_5",
    "q_0.9": "q_0_9",
    "q_0.95": "q_0_95",
}

QUANTILE_AVAILABILITY_FILE_TO_DB = {
    "has_q_0.1": "has_q_0_1",
    "has_q_0.5": "has_q_0_5",
    "has_q_0.9": "has_q_0_9",
    "has_q_0.95": "has_q_0_95",
}

MODEL_METRICS_FILE_TO_DB = {
    "WAPE": "wape",
    "MASE": "mase",
    "MAE": "mae",
    "RMSE": "rmse",
    "Bias": "bias",
    "Count": "count",
}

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

FORECAST_COLUMNS = [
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

QUANTILE_AVAILABILITY_COLUMNS = [
    "model",
    "has_q_0_1",
    "has_q_0_5",
    "has_q_0_9",
    "has_q_0_95",
    "share_q90_equal_q95",
    "quantile_policy_available",
    "reason",
]

ERROR_SIGMA_COLUMNS = [
    "model",
    "fold",
    "item_id",
    "sigma_error",
    "n_error_obs",
    "fallback_used",
]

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

MODEL_METRICS_COLUMNS = [
    "model",
    "wape",
    "mase",
    "mae",
    "rmse",
    "bias",
    "count",
    "wins_vs_ma_wape",
    "wins_vs_ma_mase",
    "wins_vs_lgbm_wape",
    "wins_vs_lgbm_mase",
]


def _to_rows(df: pd.DataFrame, columns: Sequence[str]) -> List[Dict[str, Any]]:
    """Đổi DataFrame sang list[dict] kiểu Python thuần để psycopg nạp được."""
    sub = df.loc[:, list(columns)].copy()
    for col in sub.columns:
        if pd.api.types.is_datetime64_any_dtype(sub[col]):
            sub[col] = sub[col].dt.date
    sub = sub.astype(object).where(pd.notna(sub), None)
    return sub.to_dict(orient="records")


def _insert(conn: Any, table: Any, rows: List[Dict[str, Any]], chunk: int = 5000) -> None:
    for start in range(0, len(rows), chunk):
        conn.execute(insert(table), rows[start : start + chunk])


def _read_daily() -> pd.DataFrame:
    if not sources.DAILY_PATH.exists():
        raise FileNotFoundError(
            f"Thiếu {sources.DAILY_PATH}. Chạy pipeline xử lý dữ liệu trước."
        )
    return pd.read_parquet(sources.DAILY_PATH)


def _read_forecasts() -> pd.DataFrame:
    frames = []
    for model, path in sources.MODEL_FILES.items():
        if not path.exists():
            raise FileNotFoundError(f"Thiếu file dự báo: {path}")
        df = pd.read_parquet(path)
        df = df.rename(columns=QUANTILE_FILE_TO_DB)
        for col in QUANTILE_FILE_TO_DB.values():
            if col not in df.columns:
                df[col] = pd.NA
        frames.append(df)
    return pd.concat(frames, ignore_index=True)


def _read_quantile_availability() -> pd.DataFrame:
    path = sources.QUANTILE_AVAILABILITY_PATH
    return pd.read_csv(path).rename(columns=QUANTILE_AVAILABILITY_FILE_TO_DB)


def _read_error_sigma() -> pd.DataFrame:
    return pd.read_csv(sources.ERROR_SIGMA_PATH)


def _read_simulation_summary() -> pd.DataFrame:
    frames = [
        pd.read_csv(sources.simulation_summary_path(scenario))
        for scenario in sources.SCENARIO_IDS
    ]
    return pd.concat(frames, ignore_index=True)


def _read_simulation_by_tier() -> pd.DataFrame:
    frames = [
        pd.read_csv(sources.simulation_by_tier_path(scenario))
        for scenario in sources.SCENARIO_IDS
    ]
    return pd.concat(frames, ignore_index=True)


def _read_model_metrics() -> pd.DataFrame:
    return pd.read_csv(sources.MODEL_METRICS_PATH).rename(
        columns=MODEL_METRICS_FILE_TO_DB
    )


def ingest(engine: Optional[Engine] = None, drop: bool = False) -> Dict[str, int]:
    """Nạp lại toàn bộ dữ liệu. Trả về số dòng đã nạp theo bảng."""
    engine = engine or get_engine()
    if drop:
        drop_all(engine)
    create_all(engine)

    datasets = {
        "daily_sales": (_read_daily(), daily_sales, DAILY_COLUMNS),
        "forecast": (_read_forecasts(), forecast, FORECAST_COLUMNS),
        "quantile_availability": (
            _read_quantile_availability(),
            quantile_availability,
            QUANTILE_AVAILABILITY_COLUMNS,
        ),
        "forecast_error_sigma": (
            _read_error_sigma(),
            forecast_error_sigma,
            ERROR_SIGMA_COLUMNS,
        ),
        "simulation_summary": (
            _read_simulation_summary(),
            simulation_summary,
            SIMULATION_SUMMARY_COLUMNS,
        ),
        "simulation_by_zero_tier": (
            _read_simulation_by_tier(),
            simulation_by_zero_tier,
            SIMULATION_BY_TIER_COLUMNS,
        ),
        "model_metrics": (_read_model_metrics(), model_metrics, MODEL_METRICS_COLUMNS),
    }

    counts: Dict[str, int] = {}
    with engine.begin() as conn:
        # Nạp lại toàn bộ: xóa sạch để chạy nhiều lần không bị trùng khóa.
        for table in reversed(ALL_TABLES):
            conn.execute(delete(table))
        for name, (df, table, columns) in datasets.items():
            rows = _to_rows(df, columns)
            _insert(conn, table, rows)
            counts[name] = len(rows)
        conn.execute(
            insert(ingest_meta),
            [
                {
                    "key": "ingested_at",
                    "value": datetime.now(timezone.utc).isoformat(timespec="seconds"),
                },
                {"key": "source", "value": "parquet+csv (results/, data/processed/)"},
            ],
        )
    return counts


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Nap du lieu da xu ly vao PostgreSQL (docker-compose)."
    )
    parser.add_argument(
        "--drop",
        action="store_true",
        help="Xoa va tao lai bang truoc khi nap",
    )
    args = parser.parse_args(argv)

    started = time.perf_counter()
    counts = ingest(drop=args.drop)
    elapsed = time.perf_counter() - started

    print("Da nap xong vao PostgreSQL:")
    for name, count in counts.items():
        print(f"  {name:<26} {count:>8} dong")
    print(f"  {'TONG THOI GIAN':<26} {elapsed:>8.2f} giay")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
