"""FastAPI app — Phase 6.

Chạy dev:
    $env:PYTHONPATH='.'
    .\\.venv\\Scripts\\python -m uvicorn src.api.main:app --reload --port 8000
Swagger: http://127.0.0.1:8000/docs

API đọc số liệu đã tính ở Phase 3–5 (xem `services.py`). Trợ lý lấy
số liệu từ backend qua tool calling.
"""

from __future__ import annotations

from typing import Any, Callable, List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from src.api import services
from src.api.schemas import (
    AskRequest,
    AskResponse,
    AssistantStatus,
    AssumptionsResponse,
    CompareResponse,
    ForecastResponse,
    ModelMetricRow,
    PolicyParamsResponse,
    ScenarioInfo,
    SimulationSummaryRow,
    SkuProfile,
    SkuSummary,
    ZeroTierRow,
)
from src.config import PROJECT_ROOT
from src.demo_api.routes import router as demo_router
from src.llm.assistant import LLMNotConfigured, LLMUpstreamError, ask as assistant_ask
from src.llm.config import get_api_key, load_llm_config

app = FastAPI(
    title="Demand Forecasting & Inventory API",
    version="0.1.0",
    description=(
        "API đọc kết quả dự báo (Phase 3–4) và mô phỏng tồn kho (Phase 5). "
        "Mọi số liệu do backend tính; không có giá trị nào do LLM sinh ra."
    ),
)

# Cho phép frontend React (Vite) gọi khi dev.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _call(fn: Callable[..., Any], *args: Any, **kwargs: Any) -> Any:
    """Chuyển lỗi nghiệp vụ sang HTTP status phù hợp."""
    try:
        return fn(*args, **kwargs)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc).strip("'")) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/", tags=["meta"])
def root() -> dict:
    return {
        "service": "demand-forecasting-inventory-api",
        "phase": 6,
        "docs": "/docs",
    }


@app.get("/health", tags=["meta"])
def health() -> dict:
    return {"status": "ok", "phase": 6}


@app.get("/skus", response_model=List[SkuSummary], tags=["skus"])
def list_skus(q: str | None = Query(None, description="Lọc theo một phần item_id")) -> Any:
    return _call(services.list_skus, q)


@app.get("/skus/{item_id}", response_model=SkuProfile, tags=["skus"])
def get_sku(item_id: str) -> Any:
    return _call(services.get_sku_profile, item_id)


@app.get(
    "/skus/{item_id}/forecast",
    response_model=ForecastResponse,
    tags=["forecast"],
)
def get_forecast(
    item_id: str,
    model: str = Query(..., description="Ví dụ: LightGBM, Chronos2_History"),
    fold: int = Query(0, ge=0, description="Fold backtest 0..12"),
) -> Any:
    return _call(services.get_sku_forecast, item_id, model, fold)


@app.get(
    "/skus/{item_id}/policy",
    response_model=PolicyParamsResponse,
    tags=["inventory"],
)
def get_policy(
    item_id: str,
    policy: str = Query(
        ...,
        description=(
            "baseline | baseline_full_history | point_forecast | "
            "point_forecast_window_sigma | point_forecast_error_sigma | "
            "quantile_forecast | quantile_forecast_history_sigma"
        ),
    ),
    fold: int = Query(0, ge=0),
    model: str | None = Query(None, description="Bỏ qua với chính sách baseline"),
) -> Any:
    return _call(services.get_policy_params, item_id, policy, fold, model)


@app.get("/simulation/scenarios", response_model=List[ScenarioInfo], tags=["simulation"])
def list_scenarios() -> List[dict]:
    return [
        {"id": sid, "label": label} for sid, label in services.SCENARIOS.items()
    ]


@app.get(
    "/simulation/summary",
    response_model=List[SimulationSummaryRow],
    tags=["simulation"],
)
def simulation_summary(
    scenario: str = Query("normal", description="normal | demand_spike | lead_time_extended")
) -> Any:
    return _call(services.get_simulation_summary, scenario)


@app.get(
    "/simulation/compare",
    response_model=CompareResponse,
    tags=["simulation"],
)
def simulation_compare(
    scenario: str = Query("normal", description="normal | demand_spike | lead_time_extended")
) -> Any:
    return _call(services.compare_policies, scenario)


@app.get(
    "/simulation/by-zero-tier",
    response_model=List[ZeroTierRow],
    tags=["simulation"],
)
def simulation_by_zero_tier(
    scenario: str = Query("normal", description="normal | demand_spike | lead_time_extended")
) -> Any:
    return _call(services.get_zero_tier_breakdown, scenario)


@app.get("/models/metrics", response_model=List[ModelMetricRow], tags=["forecast"])
def model_metrics() -> Any:
    return _call(services.get_model_metrics)


@app.get("/config/assumptions", response_model=AssumptionsResponse, tags=["meta"])
def assumptions() -> Any:
    return _call(services.get_assumptions)


# ---------------------------------------------------------------------------
# Trợ lý LLM (tool calling) — mọi số vẫn do services.py cung cấp
# ---------------------------------------------------------------------------


@app.get("/assistant/status", response_model=AssistantStatus, tags=["assistant"])
def assistant_status() -> dict:
    cfg = load_llm_config()
    return {
        "provider": cfg["provider"],
        "model": cfg["model"],
        "configured": bool(get_api_key(cfg)),
    }


@app.post("/assistant/ask", response_model=AskResponse, tags=["assistant"])
def assistant_question(payload: AskRequest) -> Any:
    try:
        return assistant_ask(
            payload.question, max_tool_rounds=payload.max_tool_rounds
        )
    except LLMNotConfigured as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except LLMUpstreamError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Provider LLM tạm thời không khả dụng: {exc}",
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


app.include_router(demo_router)
app.mount(
    "/docs-assets", StaticFiles(directory=PROJECT_ROOT / "docs" / "assets"),
    name="docs_assets",
)

demo_dist = PROJECT_ROOT / "frontend-demo" / "dist"
if (demo_dist / "index.html").is_file():
    app.mount("/demo", StaticFiles(directory=demo_dist, html=True), name="store_demo")
