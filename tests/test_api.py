"""Test API Phase 6 — số liệu phải khớp kết quả backend đã lưu.

Điểm quan trọng: các test so sánh trực tiếp output API với
`results/inventory/simulation_detail_normal.csv`. Nếu API tính sai hoặc tự
bịa số, test sẽ fail.
"""

from __future__ import annotations

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from src.api.main import app

client = TestClient(app)

DETAIL_PATH = "results/inventory/simulation_detail_normal.csv"


def _detail_row(item_id: str, model: str, policy: str, fold: int) -> pd.Series:
    detail = pd.read_csv(DETAIL_PATH)
    row = detail[
        (detail["item_id"] == item_id)
        & (detail["model"] == model)
        & (detail["policy"] == policy)
        & (detail["fold"] == fold)
    ]
    assert len(row) == 1, "Thiếu dòng đối chiếu trong simulation_detail"
    return row.iloc[0]


def test_health() -> None:
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_list_skus_returns_all_and_filters() -> None:
    r = client.get("/skus")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 60
    assert {"item_id", "dept_id", "cat_id", "zero_tier"} <= set(data[0])

    r2 = client.get("/skus", params={"q": "foods_1_067"})
    assert r2.status_code == 200
    assert [row["item_id"] for row in r2.json()] == ["FOODS_1_067"]


def test_sku_profile_matches_parquet() -> None:
    daily = pd.read_parquet("data/processed/sales_daily.parquet")
    sales = daily.loc[daily["item_id"] == "FOODS_1_067", "sales"].astype(float)

    r = client.get("/skus/FOODS_1_067")
    assert r.status_code == 200
    body = r.json()
    assert body["n_days"] == len(sales)
    assert body["total_sales"] == pytest.approx(float(sales.sum()), rel=1e-9)
    assert body["mean_daily_sales"] == pytest.approx(float(sales.mean()), rel=1e-9)


def test_unknown_sku_is_404() -> None:
    assert client.get("/skus/KHONG_CO").status_code == 404
    assert (
        client.get("/skus/KHONG_CO/forecast", params={"model": "LightGBM"}).status_code
        == 404
    )


def test_forecast_shape_and_dates() -> None:
    r = client.get(
        "/skus/FOODS_1_067/forecast", params={"model": "LightGBM", "fold": 0}
    )
    assert r.status_code == 200
    body = r.json()
    assert body["item_id"] == "FOODS_1_067"
    assert body["horizon"] == 28
    assert len(body["points"]) == 28
    assert body["points"][0]["date"] == "2015-05-25"  # origin d_1577 = 2015-05-24
    assert all(p["forecast"] >= 0 for p in body["points"])


def test_forecast_quantiles_only_for_models_that_have_them() -> None:
    lgbm = client.get(
        "/skus/FOODS_1_067/forecast", params={"model": "LightGBM", "fold": 0}
    ).json()
    assert lgbm["quantiles_available"] is False
    assert lgbm["points"][0].get("quantiles") is None

    chronos = client.get(
        "/skus/FOODS_1_067/forecast",
        params={"model": "Chronos2_History", "fold": 0},
    ).json()
    assert chronos["quantiles_available"] is True
    assert set(chronos["points"][0]["quantiles"]) == {"q_0.1", "q_0.5", "q_0.9", "q_0.95"}


@pytest.mark.parametrize(
    ("policy", "model", "fold", "detail_model", "detail_policy"),
    [
        ("baseline", "Baseline", 0, "Baseline", "baseline"),
        (
            "point_forecast_error_sigma",
            "LightGBM",
            1,
            "LightGBM",
            "point_forecast_error_sigma",
        ),
        (
            "point_forecast_window_sigma",
            "LightGBM",
            0,
            "LightGBM",
            "point_forecast_window_sigma",
        ),
    ],
)
def test_policy_params_match_simulation_detail(
    policy: str,
    model: str,
    fold: int,
    detail_model: str,
    detail_policy: str,
) -> None:
    r = client.get(
        f"/skus/FOODS_1_067/policy",
        params={"policy": policy, "model": model, "fold": fold},
    )
    assert r.status_code == 200, r.text
    params = r.json()["params"]
    expected = _detail_row("FOODS_1_067", detail_model, detail_policy, fold)

    assert params["rop"] == pytest.approx(float(expected["rop_used"]), abs=1e-4)
    assert params["order_qty"] == pytest.approx(
        float(expected["order_qty_used"]), abs=1e-4
    )
    assert params["safety_stock"] >= 0


def test_quantile_policy_rejected_for_unavailable_models() -> None:
    for model in ("Chronos_Bolt", "LightGBM"):
        r = client.get(
            "/skus/FOODS_1_067/policy",
            params={"policy": "quantile_forecast", "model": model, "fold": 0},
        )
        assert r.status_code == 422
        assert "không khả dụng" in r.json()["detail"]


def test_point_policy_requires_model() -> None:
    r = client.get(
        "/skus/FOODS_1_067/policy",
        params={"policy": "point_forecast", "fold": 0},
    )
    assert r.status_code == 422


def test_fold_out_of_range() -> None:
    r = client.get(
        "/skus/FOODS_1_067/forecast", params={"model": "LightGBM", "fold": 99}
    )
    assert r.status_code == 422


def test_simulation_summary_has_22_policies() -> None:
    r = client.get("/simulation/summary", params={"scenario": "normal"})
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) == 22
    assert len({(row["model"], row["policy"]) for row in rows}) == 22


def test_compare_excludes_oracle_from_rankings() -> None:
    r = client.get("/simulation/compare", params={"scenario": "normal"})
    assert r.status_code == 200
    body = r.json()

    assert len(body["rankings"]) == 21
    assert all(row["model"] != "Oracle (lower bound, not a model)" for row in body["rankings"])
    assert body["oracle"]["model"] == "Oracle (lower bound, not a model)"

    baseline = next(row for row in body["rankings"] if row["policy"] == "baseline")
    assert baseline["delta_cost_vs_baseline"] == pytest.approx(0.0)
    assert body["rankings"][0]["rank"] == 1
    assert body["rankings"][0]["cost_total"] <= body["rankings"][-1]["cost_total"]


def test_compare_matches_summary_costs() -> None:
    summary = client.get(
        "/simulation/summary", params={"scenario": "demand_spike"}
    ).json()
    compare = client.get(
        "/simulation/compare", params={"scenario": "demand_spike"}
    ).json()
    real_summary = {
        (row["model"], row["policy"]): row["cost_total"]
        for row in summary
        if row["policy"] != "oracle_reference"
    }
    for row in compare["rankings"]:
        assert row["cost_total"] == pytest.approx(real_summary[(row["model"], row["policy"])])


def test_invalid_scenario_is_422() -> None:
    r = client.get("/simulation/summary", params={"scenario": "khong_ton_tai"})
    assert r.status_code == 422


def test_zero_tier_breakdown() -> None:
    r = client.get("/simulation/by-zero-tier", params={"scenario": "normal"})
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) == 66  # 22 policies x 3 tiers
    assert {row["zero_tier"] for row in rows} == {"smooth", "medium", "intermittent"}


def test_model_metrics() -> None:
    r = client.get("/models/metrics")
    assert r.status_code == 200
    rows = r.json()
    assert len(rows) == 7
    assert {"WAPE", "MASE", "MAE", "RMSE"} <= set(rows[0])


def test_assumptions_are_flagged_provisional() -> None:
    r = client.get("/config/assumptions")
    assert r.status_code == 200
    body = r.json()
    assert body["provisional"] is True
    assert body["values"]["service_level"] == pytest.approx(0.95)
    assert body["values"]["lead_time_days"] == 7
