"""Định nghĩa bảng PostgreSQL bằng SQLAlchemy Core.

Dữ liệu nguồn vẫn là file parquet/CSV trong repo; DB chỉ là lớp đọc thay thế.
Tên cột giữ giống file gốc, trừ vài cột có dấu chấm (`q_0.1`, `has_q_0.1`)
được đổi thành dấu gạch dưới và lớp `access` đổi lại khi đọc.
"""

from __future__ import annotations

from functools import lru_cache

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    func,
)
from sqlalchemy.engine import Engine

from src.db.config import database_url

metadata = MetaData()


daily_sales = Table(
    "daily_sales",
    metadata,
    Column("item_id", String(32), primary_key=True),
    Column("d", String(16), primary_key=True),
    Column("date", Date, nullable=False),
    Column("dept_id", String(32)),
    Column("cat_id", String(32)),
    Column("store_id", String(16)),
    Column("state_id", String(8)),
    Column("sales", Integer, nullable=False),
    Column("sell_price", Float),
    Column("wm_yr_wk", Integer),
    Column("weekday", String(16)),
    Column("wday", Integer),
    Column("month", Integer),
    Column("year", Integer),
    Column("event_name_1", String(64)),
    Column("event_type_1", String(32)),
    Column("event_name_2", String(64)),
    Column("event_type_2", String(32)),
    Column("snap_CA", Integer),
)
Index("ix_daily_sales_date", daily_sales.c.date)
Index("ix_daily_sales_dept", daily_sales.c.dept_id, daily_sales.c.cat_id)


forecast = Table(
    "forecast",
    metadata,
    Column("model", String(64), primary_key=True),
    Column("item_id", String(32), primary_key=True),
    Column("fold", Integer, primary_key=True),
    Column("date", Date, primary_key=True),
    Column("origin_day", Integer, nullable=False),
    Column("cat_id", String(32)),
    Column("dept_id", String(32)),
    Column("actual", Float),
    Column("forecast", Float),
    Column("q_0_1", Float),
    Column("q_0_5", Float),
    Column("q_0_9", Float),
    Column("q_0_95", Float),
)
Index("ix_forecast_model_fold", forecast.c.model, forecast.c.fold)
Index("ix_forecast_item", forecast.c.item_id)


quantile_availability = Table(
    "quantile_availability",
    metadata,
    Column("model", String(64), primary_key=True),
    Column("has_q_0_1", Boolean, nullable=False),
    Column("has_q_0_5", Boolean, nullable=False),
    Column("has_q_0_9", Boolean, nullable=False),
    Column("has_q_0_95", Boolean, nullable=False),
    Column("share_q90_equal_q95", Float),
    Column("quantile_policy_available", Boolean, nullable=False),
    Column("reason", String(255)),
)


forecast_error_sigma = Table(
    "forecast_error_sigma",
    metadata,
    Column("model", String(64), primary_key=True),
    Column("fold", Integer, primary_key=True),
    Column("item_id", String(32), primary_key=True),
    Column("sigma_error", Float, nullable=False),
    Column("n_error_obs", Integer, nullable=False),
    Column("fallback_used", Boolean, nullable=False),
)


simulation_summary = Table(
    "simulation_summary",
    metadata,
    Column("scenario", String(32), primary_key=True),
    Column("model", String(64), primary_key=True),
    Column("policy", String(64), primary_key=True),
    Column("fill_rate_pooled", Float),
    Column("fill_rate_mean_per_sku_fold", Float),
    Column("stockout_rate", Float),
    Column("cost_holding", Float),
    Column("cost_ordering", Float),
    Column("cost_shortage", Float),
    Column("cost_total", Float),
    Column("num_orders", Integer),
    Column("total_demand", Float),
    Column("total_sold", Float),
    Column("total_short", Float),
    Column("count", Integer),
)


simulation_by_zero_tier = Table(
    "simulation_by_zero_tier",
    metadata,
    Column("scenario", String(32), primary_key=True),
    Column("model", String(64), primary_key=True),
    Column("policy", String(64), primary_key=True),
    Column("zero_tier", String(16), primary_key=True),
    Column("fill_rate_pooled", Float),
    Column("fill_rate_mean_per_sku_fold", Float),
    Column("stockout_rate", Float),
    Column("cost_total", Float),
    Column("total_demand", Float),
    Column("total_sold", Float),
    Column("total_short", Float),
    Column("count", Integer),
)


model_metrics = Table(
    "model_metrics",
    metadata,
    Column("model", String(64), primary_key=True),
    Column("wape", Float),
    Column("mase", Float),
    Column("mae", Float),
    Column("rmse", Float),
    Column("bias", Float),
    Column("count", Integer),
    Column("wins_vs_ma_wape", String(16)),
    Column("wins_vs_ma_mase", String(16)),
    Column("wins_vs_lgbm_wape", String(16)),
    Column("wins_vs_lgbm_mase", String(16)),
)


ingest_meta = Table(
    "ingest_meta",
    metadata,
    Column("key", String(64), primary_key=True),
    Column("value", String(255)),
    Column("updated_at", DateTime(timezone=True), server_default=func.now()),
)


# Thứ tự xóa/ngược lại với thứ tự tạo (không có FK nên chỉ để đọc dễ hiểu).
ALL_TABLES = (
    daily_sales,
    forecast,
    quantile_availability,
    forecast_error_sigma,
    simulation_summary,
    simulation_by_zero_tier,
    model_metrics,
    ingest_meta,
)


def create_db_engine(url: str | None = None) -> Engine:
    """Tạo engine mới. Truyền `url` khi cần test với DB tạm."""
    return create_engine(url or database_url(), pool_pre_ping=True, future=True)


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    """Engine dùng chung cho tiến trình hiện tại."""
    return create_db_engine()


def reset_engine_cache() -> None:
    """Xóa cache engine (dùng trong test hoặc khi đổi DATABASE_URL)."""
    get_engine.cache_clear()


def create_all(engine: Engine | None = None) -> None:
    metadata.create_all(engine or get_engine())


def drop_all(engine: Engine | None = None) -> None:
    metadata.drop_all(engine or get_engine())
