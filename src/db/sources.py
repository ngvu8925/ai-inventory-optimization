"""Đường dẫn nguồn dữ liệu dùng chung cho ingest và lớp đọc file."""

from __future__ import annotations

from pathlib import Path
from typing import Dict

PROJECT_ROOT = Path(__file__).resolve().parents[2]

DAILY_PATH = PROJECT_ROOT / "data" / "processed" / "sales_daily.parquet"

RESULTS_DIR = PROJECT_ROOT / "results"
PRED_DIR = RESULTS_DIR / "predictions"
INV_DIR = RESULTS_DIR / "inventory"
FC_DIR = RESULTS_DIR / "forecasting"

# Mô hình được expose qua API. Không gồm bản Chronos-T5 cũ (đã bị thay thế).
MODEL_FILES: Dict[str, Path] = {
    "Naive": PRED_DIR / "naive_predictions.parquet",
    "SeasonalNaive": PRED_DIR / "seasonalnaive_predictions.parquet",
    "MovingAverage": PRED_DIR / "movingaverage_predictions.parquet",
    "LightGBM": PRED_DIR / "lightgbm_predictions.parquet",
    "Chronos2_History": PRED_DIR / "chronos2_history_predictions.parquet",
    "Chronos2_Covariates": PRED_DIR / "chronos2_covariates_predictions.parquet",
    "Chronos_Bolt": PRED_DIR / "chronos_bolt_predictions.parquet",
}

SCENARIO_IDS = ("normal", "demand_spike", "lead_time_extended")


def simulation_summary_path(scenario: str) -> Path:
    return INV_DIR / f"simulation_summary_{scenario}.csv"


def simulation_by_tier_path(scenario: str) -> Path:
    return INV_DIR / f"simulation_by_zero_tier_{scenario}.csv"


QUANTILE_AVAILABILITY_PATH = INV_DIR / "quantile_availability.csv"
ERROR_SIGMA_PATH = INV_DIR / "forecast_error_sigma.csv"
MODEL_METRICS_PATH = FC_DIR / "model_comparison_overall.csv"
