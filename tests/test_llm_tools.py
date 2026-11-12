"""Test lớp tool calling — tool phải trả đúng số của backend, không tự bịa."""

from __future__ import annotations

import pandas as pd
import pytest

from src.api import services
from src.llm import tools


def test_every_declared_tool_has_implementation() -> None:
    assert sorted(tools.TOOL_NAMES) == sorted(tools.TOOL_REGISTRY)
    assert len(tools.TOOL_NAMES) == len(set(tools.TOOL_NAMES))


def test_unknown_tool_returns_invalid_argument() -> None:
    result = tools.dispatch("khong_ton_tai", {})
    assert result["status"] == "invalid_argument"


def test_policy_params_match_simulation_detail() -> None:
    detail = pd.read_csv("results/inventory/simulation_detail_normal.csv")
    row = detail[
        (detail["item_id"] == "FOODS_1_067")
        & (detail["model"] == "Baseline")
        & (detail["policy"] == "baseline")
        & (detail["fold"] == 0)
    ].iloc[0]

    result = tools.dispatch(
        "get_policy_params",
        {"item_id": "FOODS_1_067", "policy": "baseline", "fold": 0},
    )
    assert result["status"] == "ok"
    params = result["data"]["params"]
    assert params["rop"] == pytest.approx(float(row["rop_used"]), abs=1e-4)
    assert params["order_qty"] == pytest.approx(float(row["order_qty_used"]), abs=1e-4)


def test_policy_params_accepts_string_fold_from_llm() -> None:
    result = tools.dispatch(
        "get_policy_params",
        {"item_id": "FOODS_1_067", "policy": "baseline", "fold": "0"},
    )
    assert result["status"] == "ok"
    assert result["data"]["fold"] == 0


def test_unknown_sku_returns_no_data() -> None:
    result = tools.dispatch(
        "get_policy_params",
        {"item_id": "KHONG_CO", "policy": "baseline", "fold": 0},
    )
    assert result["status"] == "no_data"


def test_bad_fold_returns_invalid_argument() -> None:
    result = tools.dispatch(
        "get_policy_params",
        {"item_id": "FOODS_1_067", "policy": "baseline", "fold": 99},
    )
    assert result["status"] == "invalid_argument"


def test_quantile_policy_for_bolt_is_rejected_with_reason() -> None:
    result = tools.dispatch(
        "get_policy_params",
        {
            "item_id": "FOODS_1_067",
            "policy": "quantile_forecast",
            "fold": 0,
            "model": "Chronos_Bolt",
        },
    )
    assert result["status"] == "invalid_argument"
    assert "không khả dụng" in result["reason"]


def test_forecast_summary_aggregates_are_backend_computed() -> None:
    raw = services.get_sku_forecast("FOODS_1_067", "LightGBM", 0)
    values = [p["forecast"] for p in raw["points"]]

    result = tools.dispatch(
        "get_forecast_summary",
        {"item_id": "FOODS_1_067", "model": "LightGBM", "fold": 0, "n_days": 3},
    )
    assert result["status"] == "ok"
    data = result["data"]
    assert data["sum_forecast"] == pytest.approx(round(sum(values), 4))
    assert data["mean_forecast"] == pytest.approx(round(sum(values) / len(values), 4))
    assert data["min_forecast"] == pytest.approx(round(min(values), 4))
    assert data["max_forecast"] == pytest.approx(round(max(values), 4))
    assert len(data["first_days"]) == 3
    assert data["first_days"][0]["forecast"] == pytest.approx(values[0])


def test_compare_policies_top_and_baseline() -> None:
    result = tools.dispatch("compare_policies", {"scenario": "normal", "top_n": 3})
    assert result["status"] == "ok"
    data = result["data"]
    assert data["total_policies"] == 21
    assert len(data["top"]) == 3
    assert data["baseline"]["delta_cost_vs_baseline"] == pytest.approx(0.0)
    assert "Oracle" in data["oracle"]["model"]
    assert data["top"][0]["cost_total"] <= data["top"][-1]["cost_total"]


def test_zero_tier_and_metrics_and_assumptions() -> None:
    tiers = tools.dispatch("get_zero_tier_breakdown", {"scenario": "normal"})
    assert tiers["status"] == "ok"
    assert len(tiers["data"]["rows"]) == 66

    metrics = tools.dispatch("get_model_metrics", {})
    assert metrics["status"] == "ok"
    assert len(metrics["data"]["models"]) == 7

    assumptions = tools.dispatch("get_assumptions", {})
    assert assumptions["status"] == "ok"
    assert assumptions["data"]["provisional"] is True


def test_list_skus_filter() -> None:
    result = tools.dispatch("list_skus", {"query": "foods_1_067"})
    assert result["status"] == "ok"
    assert result["data"]["count"] == 1

    empty = tools.dispatch("list_skus", {"query": "khong_co_sku"})
    assert empty["status"] == "no_data"
