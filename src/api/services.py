"""Tầng số liệu dùng chung cho API (Phase 6).

Nguyên tắc: API **không tự tính lại bằng công thức riêng**. Mọi con số lấy từ
kết quả Phase 3–5 đã lưu, hoặc tính lại bằng chính các hàm trong
`src.forecasting` / `src.inventory`. Nhờ vậy số API trả về khớp với báo cáo.

Các hàm ở đây là hàm thuần (trừ cache đọc file), không phụ thuộc FastAPI,
để test được độc lập và để LLM tool calling gọi lại sau này.
"""

from __future__ import annotations

import numbers
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

import pandas as pd

from src.data.loader import load_processed_daily
from src.db import sources
from src.db.config import data_source
from src.forecasting.backtest import get_sku_zero_tiers, load_backtest_config
from src.forecasting.features import _ensure_d_num
from src.inventory.policies import (
    compute_policy_params,
    load_assumptions,
    z_from_service_level,
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]

BACKTEST_CFG_PATH = PROJECT_ROOT / "configs" / "backtest.yaml"
ASSUMPTIONS_PATH = PROJECT_ROOT / "configs" / "assumptions.yaml"

# Mô hình được expose qua API. Không gồm bản Chronos-T5 cũ (đã bị thay thế).
MODEL_FILES: Dict[str, Path] = sources.MODEL_FILES

BASELINE_POLICIES = {
    "baseline": "Baseline",
    "baseline_full_history": "Baseline_full_history",
}
MODEL_POLICIES = {
    "point_forecast",
    "point_forecast_window_sigma",
    "point_forecast_error_sigma",
    "quantile_forecast",
    "quantile_forecast_history_sigma",
}
QUANTILE_POLICIES = {"quantile_forecast", "quantile_forecast_history_sigma"}

SCENARIOS = {
    "normal": "Kịch bản cơ sở (không stress)",
    "demand_spike": "Nhu cầu tăng đột biến (×2)",
    "lead_time_extended": "Lead time kéo dài 14 ngày",
}


# ---------------------------------------------------------------------------
# Cache đọc dữ liệu (tách theo nguồn csv/postgres)
# ---------------------------------------------------------------------------


@lru_cache(maxsize=2)
def _daily_for(source: str) -> pd.DataFrame:
    if source == "postgres":
        from src.db.access import load_daily

        return _ensure_d_num(load_daily())
    return _ensure_d_num(load_processed_daily(str(sources.DAILY_PATH)))


def _daily() -> pd.DataFrame:
    return _daily_for(data_source())


@lru_cache(maxsize=1)
def _backtest_cfg() -> Dict[str, Any]:
    return load_backtest_config(str(BACKTEST_CFG_PATH))


@lru_cache(maxsize=1)
def _assumptions() -> Dict[str, Any]:
    return load_assumptions(str(ASSUMPTIONS_PATH))


@lru_cache(maxsize=2)
def _zero_tiers_for(source: str) -> Dict[str, str]:
    cfg = _backtest_cfg()
    return get_sku_zero_tiers(
        _daily_for(source), last_train_day=int(cfg["initial_origin"])
    )


def _zero_tiers() -> Dict[str, str]:
    return _zero_tiers_for(data_source())


@lru_cache(maxsize=None)
def _predictions_for(source: str, model: str) -> pd.DataFrame:
    if source == "postgres":
        from src.db.access import load_predictions

        return load_predictions(model)
    path = MODEL_FILES[model]
    if not path.exists():
        raise FileNotFoundError(f"Thiếu file dự báo: {path}")
    df = pd.read_parquet(path)
    df["date"] = pd.to_datetime(df["date"])
    return df


def _predictions(model: str) -> pd.DataFrame:
    return _predictions_for(data_source(), model)


@lru_cache(maxsize=2)
def _quantile_availability_for(source: str) -> pd.DataFrame:
    if source == "postgres":
        from src.db.access import load_quantile_availability

        return load_quantile_availability()
    return pd.read_csv(sources.QUANTILE_AVAILABILITY_PATH).set_index("model")


def _quantile_availability() -> pd.DataFrame:
    return _quantile_availability_for(data_source())


@lru_cache(maxsize=2)
def _error_sigma_for(source: str) -> pd.DataFrame:
    if source == "postgres":
        from src.db.access import load_error_sigma

        return load_error_sigma()
    return pd.read_csv(sources.ERROR_SIGMA_PATH)


def _error_sigma() -> pd.DataFrame:
    return _error_sigma_for(data_source())


@lru_cache(maxsize=None)
def _simulation_summary_for(source: str, scenario: str) -> pd.DataFrame:
    _validate_scenario(scenario)
    if source == "postgres":
        from src.db.access import load_simulation_summary

        return load_simulation_summary(scenario)
    return pd.read_csv(sources.simulation_summary_path(scenario))


def _simulation_summary(scenario: str) -> pd.DataFrame:
    return _simulation_summary_for(data_source(), scenario)


@lru_cache(maxsize=None)
def _simulation_by_tier_for(source: str, scenario: str) -> pd.DataFrame:
    _validate_scenario(scenario)
    if source == "postgres":
        from src.db.access import load_simulation_by_tier

        return load_simulation_by_tier(scenario)
    return pd.read_csv(sources.simulation_by_tier_path(scenario))


def _simulation_by_tier(scenario: str) -> pd.DataFrame:
    return _simulation_by_tier_for(data_source(), scenario)


@lru_cache(maxsize=2)
def _model_metrics_for(source: str) -> pd.DataFrame:
    if source == "postgres":
        from src.db.access import load_model_metrics

        return load_model_metrics()
    return pd.read_csv(sources.MODEL_METRICS_PATH)


def _model_metrics() -> pd.DataFrame:
    return _model_metrics_for(data_source())


def reset_caches() -> None:
    """Xóa cache dữ liệu (dùng trong test khi đổi DATA_SOURCE)."""
    _daily_for.cache_clear()
    _backtest_cfg.cache_clear()
    _assumptions.cache_clear()
    _zero_tiers_for.cache_clear()
    _predictions_for.cache_clear()
    _quantile_availability_for.cache_clear()
    _error_sigma_for.cache_clear()
    _simulation_summary_for.cache_clear()
    _simulation_by_tier_for.cache_clear()
    _model_metrics_for.cache_clear()


# ---------------------------------------------------------------------------
# Validate
# ---------------------------------------------------------------------------


def _json_scalar(value: Any) -> Any:
    """Chuyển numpy scalar sang kiểu JSON-safe, giữ nguyên chuỗi."""
    if isinstance(value, numbers.Real) and not isinstance(value, bool):
        return float(value)
    return value


def _records(df: pd.DataFrame) -> List[Dict[str, Any]]:
    """Đổi DataFrame sang list[dict] với kiểu Python thuần (JSON-safe)."""
    out: List[Dict[str, Any]] = []
    for rec in df.to_dict(orient="records"):
        clean: Dict[str, Any] = {}
        for key, value in rec.items():
            if value is None or isinstance(value, bool):
                clean[key] = value
            elif isinstance(value, numbers.Integral):
                clean[key] = int(value)
            elif isinstance(value, numbers.Real):
                clean[key] = None if pd.isna(value) else float(value)
            else:
                clean[key] = value
        out.append(clean)
    return out


def _validate_scenario(scenario: str) -> str:
    if scenario not in SCENARIOS:
        raise ValueError(
            f"Kịch bản không hợp lệ: '{scenario}'. "
            f"Chọn một trong: {sorted(SCENARIOS)}"
        )
    return scenario


def _validate_model(model: str) -> str:
    if model not in MODEL_FILES:
        raise ValueError(
            f"Mô hình không hợp lệ: '{model}'. Chọn một trong: {sorted(MODEL_FILES)}"
        )
    return model


def _validate_fold(fold: int) -> int:
    cfg = _backtest_cfg()
    num_folds = int(cfg["num_folds"])
    if not 0 <= int(fold) < num_folds:
        raise ValueError(f"fold phải nằm trong 0..{num_folds - 1}, nhận: {fold}")
    return int(fold)


def _origin_day(fold: int) -> int:
    cfg = _backtest_cfg()
    return int(cfg["initial_origin"]) + int(fold) * int(cfg["step_size"])


# ---------------------------------------------------------------------------
# SKU
# ---------------------------------------------------------------------------


def list_skus(query: Optional[str] = None) -> List[Dict[str, Any]]:
    """Danh sách 60 SKU kèm dept/cat và zero_tier."""
    daily = _daily()
    tiers = _zero_tiers()
    meta = daily.groupby("item_id", as_index=False).agg(
        dept_id=("dept_id", "first"),
        cat_id=("cat_id", "first"),
    )
    if query:
        q = query.strip().upper()
        meta = meta[meta["item_id"].str.upper().str.contains(q, regex=False)]
    records = meta.sort_values("item_id").to_dict(orient="records")
    for r in records:
        r["zero_tier"] = tiers.get(r["item_id"], "unknown")
    return records


def get_sku_profile(item_id: str) -> Dict[str, Any]:
    """Thống kê mô tả một SKU trên toàn bộ lịch sử đã có."""
    daily = _daily()
    sub = daily[daily["item_id"] == item_id].sort_values("date")
    if sub.empty:
        raise KeyError(f"Không tìm thấy SKU '{item_id}'")

    sales = sub["sales"].astype(float)
    return {
        "item_id": item_id,
        "dept_id": str(sub["dept_id"].iloc[0]),
        "cat_id": str(sub["cat_id"].iloc[0]),
        "zero_tier": _zero_tiers().get(item_id, "unknown"),
        "date_min": sub["date"].iloc[0].date().isoformat(),
        "date_max": sub["date"].iloc[-1].date().isoformat(),
        "n_days": int(len(sub)),
        "total_sales": float(sales.sum()),
        "mean_daily_sales": float(sales.mean()),
        "zero_share": float((sales == 0).mean()),
    }


# ---------------------------------------------------------------------------
# Dự báo
# ---------------------------------------------------------------------------


def get_sku_forecast(item_id: str, model: str, fold: int) -> Dict[str, Any]:
    """Dự báo 28 ngày của một SKU trong một fold (kèm phân vị nếu có)."""
    _validate_model(model)
    _validate_fold(fold)
    df = _predictions(model)
    sub = df[(df["item_id"] == item_id) & (df["fold"] == int(fold))]
    if sub.empty:
        raise KeyError(
            f"Không có dự báo cho SKU '{item_id}', model '{model}', fold {fold}"
        )
    sub = sub.sort_values("date")

    quantile_cols = [c for c in ("q_0.1", "q_0.5", "q_0.9", "q_0.95") if c in sub.columns]
    points = []
    for _, row in sub.iterrows():
        rec: Dict[str, Any] = {
            "date": row["date"].date().isoformat(),
            "forecast": float(row["forecast"]),
        }
        if "actual" in sub.columns and pd.notna(row["actual"]):
            rec["actual"] = float(row["actual"])
        if quantile_cols:
            rec["quantiles"] = {
                c: float(row[c]) for c in quantile_cols if pd.notna(row[c])
            }
        points.append(rec)

    return {
        "item_id": item_id,
        "model": model,
        "fold": int(fold),
        "origin_day": _origin_day(fold),
        "horizon": int(_backtest_cfg()["horizon"]),
        "quantiles_available": bool(quantile_cols),
        "points": points,
    }


# ---------------------------------------------------------------------------
# Tham số chính sách tồn kho
# ---------------------------------------------------------------------------


def _sigma_error_for(model: str, fold: int, item_id: str) -> float:
    df = _error_sigma()
    sub = df[(df["model"] == model) & (df["fold"] == int(fold)) & (df["item_id"] == item_id)]
    if sub.empty:
        raise KeyError(
            f"Không có sigma sai số cho model '{model}', fold {fold}, SKU '{item_id}'"
        )
    return float(sub["sigma_error"].iloc[0])


def _check_quantile_available(model: str) -> None:
    qa = _quantile_availability()
    if model not in qa.index:
        raise ValueError(
            f"Chính sách quantile không khả dụng cho '{model}': "
            "mô hình không xuất q_0.1/q_0.9."
        )
    row = qa.loc[model]
    if not bool(row["quantile_policy_available"]):
        raise ValueError(
            f"Chính sách quantile không khả dụng cho '{model}': {row['reason']}"
        )


def get_policy_params(
    item_id: str,
    policy: str,
    fold: int,
    model: Optional[str] = None,
) -> Dict[str, Any]:
    """Tính ROP / SS / Q cho một SKU, fold, chính sách.

    Với `baseline` và `baseline_full_history`, tham số `model` bị bỏ qua vì
    baseline không phụ thuộc mô hình dự báo.
    """
    _validate_fold(fold)
    if policy not in BASELINE_POLICIES and policy not in MODEL_POLICIES:
        raise ValueError(
            f"Chính sách không hợp lệ: '{policy}'. "
            f"Chọn: {sorted(BASELINE_POLICIES | MODEL_POLICIES)}"
        )

    daily = _daily()
    origin = _origin_day(fold)
    history = daily[daily["d_num"] <= origin]
    cfg = _assumptions()

    sigma_error = None
    forecast_df = None
    effective_model = model

    if policy in BASELINE_POLICIES:
        effective_model = BASELINE_POLICIES[policy]
    else:
        if not model:
            raise ValueError(f"Chính sách '{policy}' cần tham số model")
        _validate_model(model)
        if policy in QUANTILE_POLICIES:
            _check_quantile_available(model)
        forecast_df = _predictions(model)
        forecast_df = forecast_df[forecast_df["fold"] == int(fold)]
        if policy == "point_forecast_error_sigma":
            sigma_error = _sigma_error_for(model, fold, item_id)

    try:
        params = compute_policy_params(
            item_id=item_id,
            fold=int(fold),
            history_df=history,
            forecast_df=forecast_df,
            policy_name=policy,
            cfg=cfg,
            sigma_error=sigma_error,
        )
    except ValueError as exc:
        # compute_policy_params báo thiếu lịch sử / thiếu dự báo cho SKU.
        raise KeyError(str(exc)) from exc

    return {
        "item_id": item_id,
        "model": effective_model,
        "policy": policy,
        "fold": int(fold),
        "origin_day": origin,
        "params": {k: _json_scalar(v) for k, v in params.items()},
        "assumptions": {
            "lead_time_days": int(cfg["lead_time_days"]),
            "service_level": float(cfg["service_level"]),
            "z": float(z_from_service_level(float(cfg["service_level"]))),
            "reorder_quantity_days": int(cfg["reorder_quantity_days"]),
            "baseline_window_days": int(cfg["baseline_window_days"]),
            "sigma_error_used": sigma_error,
        },
    }


# ---------------------------------------------------------------------------
# Kết quả mô phỏng & so sánh chính sách
# ---------------------------------------------------------------------------


def get_simulation_summary(scenario: str) -> List[Dict[str, Any]]:
    _validate_scenario(scenario)
    return _records(_simulation_summary(scenario))


def compare_policies(scenario: str) -> Dict[str, Any]:
    """Xếp hạng chính sách theo cost_total, tách Oracle khỏi bảng xếp hạng."""
    _validate_scenario(scenario)
    df = _simulation_summary(scenario).copy()

    oracle_mask = df["policy"] == "oracle_reference"
    oracle_rows = df[oracle_mask]
    real = df[~oracle_mask].copy()

    base = real[(real["model"] == "Baseline") & (real["policy"] == "baseline")]
    if base.empty:
        raise ValueError(f"Thiếu dòng Baseline trong kịch bản '{scenario}'")
    base_cost = float(base["cost_total"].iloc[0])

    real["rank"] = real["cost_total"].rank(method="min").astype(int)
    real["delta_cost_vs_baseline"] = real["cost_total"] - base_cost
    real["pct_cost_vs_baseline"] = real["delta_cost_vs_baseline"] / base_cost * 100.0

    rows = _records(real.sort_values(["rank", "model", "policy"]))
    oracle = _records(oracle_rows)[0] if not oracle_rows.empty else None
    return {
        "scenario": scenario,
        "scenario_label": SCENARIOS[scenario],
        "baseline_cost_total": base_cost,
        "rankings": rows,
        "oracle": oracle,
        "note": "Oracle là cận dưới chi phí (perfect foresight), không phải mô hình.",
    }


def get_zero_tier_breakdown(scenario: str) -> List[Dict[str, Any]]:
    _validate_scenario(scenario)
    return _records(_simulation_by_tier(scenario))


def get_model_metrics() -> List[Dict[str, Any]]:
    """Bảng so sánh sai số dự báo tổng thể (Phase 3–4)."""
    return _records(_model_metrics())


def get_assumptions() -> Dict[str, Any]:
    """Giả định chi phí/vận hành đang dùng + cảnh báo chưa được duyệt."""
    cfg = _assumptions()
    return {
        "source": "configs/assumptions.yaml",
        "provisional": True,
        "note": "Giả định tạm, chưa được nhóm duyệt — xem docs/INVENTORY_POLICIES.md.",
        "values": cfg,
    }
