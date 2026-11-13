"""Test tích hợp PostgreSQL: so sánh số DB với file CSV/parquet.

Chạy: pytest -m db
Tự skip nếu chưa có DATABASE_URL, Docker chưa chạy, hoặc chưa nạp dữ liệu.
"""

from __future__ import annotations

from typing import Iterable

import pandas as pd
import pytest
from sqlalchemy import func, inspect, select, text

from src.db import sources
from src.db.schema import (
    create_db_engine,
    daily_sales,
    forecast,
    forecast_error_sigma,
    model_metrics,
    quantile_availability,
    simulation_by_zero_tier,
    simulation_summary,
)

pytestmark = pytest.mark.db


@pytest.fixture(scope="module", autouse=True)
def db_ready() -> None:
    pytest.importorskip("sqlalchemy")
    from src.db.config import database_url

    try:
        url = database_url()
    except RuntimeError:
        pytest.skip("Chưa cấu hình DATABASE_URL")

    engine = create_db_engine(url)
    try:
        with engine.connect() as conn:
            conn.execute(text("select 1"))
        tables = set(inspect(engine).get_table_names())
    except Exception as exc:  # pragma: no cover - phụ thuộc môi trường
        pytest.skip(f"Không kết nối được PostgreSQL: {exc}")
    if "daily_sales" not in tables:
        pytest.skip("Chưa nạp dữ liệu: chạy python -m src.db.ingest --drop")
    engine.dispose()


@pytest.fixture()
def services_env(monkeypatch: pytest.MonkeyPatch):
    from src.api import services

    services.reset_caches()
    yield monkeypatch
    services.reset_caches()


def _sorted(df: pd.DataFrame, keys: Iterable[str]) -> pd.DataFrame:
    present = [key for key in keys if key in df.columns]
    return df.sort_values(present).reset_index(drop=True)


def _normalise_dates(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    for col in out.columns:
        if pd.api.types.is_datetime64_any_dtype(out[col]):
            out[col] = out[col].astype("datetime64[ns]")
    return out


def _assert_same(csv_df: pd.DataFrame, db_df: pd.DataFrame, keys: Iterable[str]) -> None:
    assert list(db_df.columns) == list(csv_df.columns)
    left = _normalise_dates(_sorted(csv_df, keys))
    right = _normalise_dates(_sorted(db_df, keys))
    pd.testing.assert_frame_equal(left, right, check_dtype=False)


def test_row_counts_match_files(db_ready: None) -> None:
    engine = create_db_engine()
    expected = {
        daily_sales: len(pd.read_parquet(sources.DAILY_PATH)),
        forecast: len(sources.MODEL_FILES) * 21840,
        quantile_availability: 5,
        forecast_error_sigma: len(pd.read_csv(sources.ERROR_SIGMA_PATH)),
        simulation_summary: sum(
            len(pd.read_csv(sources.simulation_summary_path(s)))
            for s in sources.SCENARIO_IDS
        ),
        simulation_by_zero_tier: sum(
            len(pd.read_csv(sources.simulation_by_tier_path(s)))
            for s in sources.SCENARIO_IDS
        ),
        model_metrics: len(pd.read_csv(sources.MODEL_METRICS_PATH)),
    }
    try:
        with engine.connect() as conn:
            for table, count in expected.items():
                actual = conn.execute(select(func.count()).select_from(table)).scalar_one()
                assert actual == count, f"{table.name}: DB {actual} != file {count}"
    finally:
        engine.dispose()


def test_daily_matches_file(services_env: pytest.MonkeyPatch) -> None:
    from src.api import services

    csv_df = pd.read_parquet(sources.DAILY_PATH)
    db_df = services._daily_for("postgres")
    assert len(db_df) == len(csv_df)

    core = ["date", "item_id", "d", "sales", "sell_price", "wday", "month", "year"]
    _assert_same(csv_df[core], db_df[core], ["item_id", "d"])

    expected_d = csv_df["d"].str.removeprefix("d_").astype("int32")
    assert str(db_df["d_num"].dtype) == "int32"
    assert sorted(db_df["d_num"].tolist()) == sorted(expected_d.tolist())


@pytest.mark.parametrize("model", sorted(sources.MODEL_FILES))
def test_predictions_match_file(services_env: pytest.MonkeyPatch, model: str) -> None:
    from src.api import services

    csv_df = pd.read_parquet(sources.MODEL_FILES[model])
    csv_df["date"] = pd.to_datetime(csv_df["date"])
    db_df = services._predictions_for("postgres", model)
    _assert_same(csv_df, db_df, ["fold", "item_id", "date"])


def test_quantile_availability_matches_file(services_env: pytest.MonkeyPatch) -> None:
    from src.api import services

    csv_df = pd.read_csv(sources.QUANTILE_AVAILABILITY_PATH).set_index("model")
    db_df = services._quantile_availability_for("postgres")
    _assert_same(csv_df.reset_index(), db_df.reset_index(), ["model"])


def test_error_sigma_matches_file(services_env: pytest.MonkeyPatch) -> None:
    from src.api import services

    csv_df = pd.read_csv(sources.ERROR_SIGMA_PATH)
    db_df = services._error_sigma_for("postgres")
    _assert_same(csv_df, db_df, ["model", "fold", "item_id"])


@pytest.mark.parametrize("scenario", sources.SCENARIO_IDS)
def test_simulation_summary_matches_file(
    services_env: pytest.MonkeyPatch, scenario: str
) -> None:
    from src.api import services

    csv_df = pd.read_csv(sources.simulation_summary_path(scenario))
    db_df = services._simulation_summary_for("postgres", scenario)
    _assert_same(csv_df, db_df, ["model", "policy"])


@pytest.mark.parametrize("scenario", sources.SCENARIO_IDS)
def test_simulation_by_tier_matches_file(
    services_env: pytest.MonkeyPatch, scenario: str
) -> None:
    from src.api import services

    csv_df = pd.read_csv(sources.simulation_by_tier_path(scenario))
    db_df = services._simulation_by_tier_for("postgres", scenario)
    _assert_same(csv_df, db_df, ["model", "policy", "zero_tier"])


def test_model_metrics_match_file(services_env: pytest.MonkeyPatch) -> None:
    from src.api import services

    csv_df = pd.read_csv(sources.MODEL_METRICS_PATH)
    db_df = services._model_metrics_for("postgres")
    _assert_same(csv_df, db_df, ["model"])


def test_policy_params_match_csv(services_env: pytest.MonkeyPatch) -> None:
    """Số ROP/Q qua DB phải khớp tuyệt đối với CSV."""
    from src.api import services

    cases = [
        ("baseline", None),
        ("point_forecast", "LightGBM"),
        ("point_forecast_error_sigma", "LightGBM"),
        ("quantile_forecast", "Chronos2_History"),
    ]
    for policy, model in cases:
        services_env.setenv("DATA_SOURCE", "csv")
        services.reset_caches()
        csv_result = services.get_policy_params("FOODS_1_067", policy, 0, model)

        services_env.setenv("DATA_SOURCE", "postgres")
        services.reset_caches()
        db_result = services.get_policy_params("FOODS_1_067", policy, 0, model)

        assert db_result["params"] == pytest.approx(csv_result["params"]), policy
        assert db_result["origin_day"] == csv_result["origin_day"]
        assert db_result["model"] == csv_result["model"]


def test_public_endpoints_match_csv(services_env: pytest.MonkeyPatch) -> None:
    from src.api import services

    assert services.get_policy_params("FOODS_1_067", "baseline", 0)["params"][
        "rop"
    ] == pytest.approx(32.4174, abs=1e-4)
    assert len(services.list_skus()) == 60

    services_env.setenv("DATA_SOURCE", "postgres")
    services.reset_caches()
    assert len(services.list_skus()) == 60
    assert services.get_policy_params("FOODS_1_067", "baseline", 0)["params"][
        "rop"
    ] == pytest.approx(32.4174, abs=1e-4)
    assert len(services.get_simulation_summary("normal")) == 22
    assert len(services.get_model_metrics()) == 7
