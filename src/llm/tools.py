"""Tool calling cho trợ lý LLM (Phase 6).

Nguyên tắc bắt buộc: **LLM không tự tính số**. Mỗi tool ở đây chỉ gọi lại
`src.api.services` (nguồn số liệu đã kiểm chứng ở Phase 3–5) rồi trả JSON.

Mọi tool trả về một envelope thống nhất:

    {"status": "ok" | "no_data" | "invalid_argument" | "error", ...}

`status != "ok"` là tín hiệu để LLM trả lời "không có dữ liệu" thay vì đoán.
"""

from __future__ import annotations

from typing import Any, Callable, Dict, List, Optional

from src.api import services

# ---------------------------------------------------------------------------
# Khai báo tool (JSON schema độc lập provider, backend Gemini tự chuyển đổi)
# ---------------------------------------------------------------------------

_POLICY_NAMES = sorted(set(services.BASELINE_POLICIES) | services.MODEL_POLICIES)
_MODEL_NAMES = sorted(services.MODEL_FILES)
_SCENARIO_NAMES = sorted(services.SCENARIOS)

TOOL_DECLARATIONS: List[Dict[str, Any]] = [
    {
        "name": "list_skus",
        "description": (
            "Liệt kê SKU trong phạm vi nghiên cứu (60 SKU của store CA_1). "
            "Dùng để tìm item_id khi người dùng chỉ nêu tên gần đúng."
        ),
        "parameters_json_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "Chuỗi con của item_id, ví dụ 'FOODS_1_067'. Bỏ trống để lấy hết.",
                }
            },
            "required": [],
        },
    },
    {
        "name": "get_sku_profile",
        "description": "Thống kê mô tả một SKU: khoảng ngày, tổng bán, bán trung bình/ngày, tỷ lệ ngày bán = 0.",
        "parameters_json_schema": {
            "type": "object",
            "properties": {
                "item_id": {"type": "string", "description": "Mã SKU, ví dụ FOODS_1_067"}
            },
            "required": ["item_id"],
        },
    },
    {
        "name": "get_forecast_summary",
        "description": (
            "Tóm tắt dự báo 28 ngày của một SKU trong một fold backtest: tổng, "
            "trung bình, nhỏ nhất, lớn nhất, và vài ngày đầu. Số do backend tính."
        ),
        "parameters_json_schema": {
            "type": "object",
            "properties": {
                "item_id": {"type": "string"},
                "model": {"type": "string", "enum": _MODEL_NAMES},
                "fold": {"type": "integer", "minimum": 0, "maximum": 12},
                "n_days": {
                    "type": "integer",
                    "description": "Số ngày đầu muốn xem chi tiết (0..14). Mặc định 5.",
                },
            },
            "required": ["item_id", "model", "fold"],
        },
    },
    {
        "name": "get_policy_params",
        "description": (
            "Tham số chính sách tồn kho do backend tính cho một SKU/fold: "
            "d_bar, sigma_d, safety_stock (SS), rop, order_qty (Q). "
            "Với policy baseline/baseline_full_history thì không cần model."
        ),
        "parameters_json_schema": {
            "type": "object",
            "properties": {
                "item_id": {"type": "string"},
                "policy": {"type": "string", "enum": _POLICY_NAMES},
                "fold": {"type": "integer", "minimum": 0, "maximum": 12},
                "model": {
                    "type": "string",
                    "enum": _MODEL_NAMES,
                    "description": "Bắt buộc với chính sách dựa trên mô hình.",
                },
            },
            "required": ["item_id", "policy", "fold"],
        },
    },
    {
        "name": "compare_policies",
        "description": (
            "Bảng xếp hạng chính sách theo tổng chi phí mô phỏng trong một kịch bản. "
            "Trả top_n dòng, dòng Baseline, và cận dưới Oracle (không phải mô hình)."
        ),
        "parameters_json_schema": {
            "type": "object",
            "properties": {
                "scenario": {"type": "string", "enum": _SCENARIO_NAMES},
                "top_n": {"type": "integer", "minimum": 1, "maximum": 21},
            },
            "required": ["scenario"],
        },
    },
    {
        "name": "get_zero_tier_breakdown",
        "description": "Kết quả mô phỏng tách theo mức độ gián đoạn nhu cầu: smooth / medium / intermittent.",
        "parameters_json_schema": {
            "type": "object",
            "properties": {"scenario": {"type": "string", "enum": _SCENARIO_NAMES}},
            "required": ["scenario"],
        },
    },
    {
        "name": "get_model_metrics",
        "description": "Sai số dự báo tổng thể của 7 mô hình: WAPE, MASE, MAE, RMSE, Bias.",
        "parameters_json_schema": {"type": "object", "properties": {}, "required": []},
    },
    {
        "name": "get_assumptions",
        "description": "Giả định chi phí, lead time, service level đang dùng (đánh dấu là tạm, chưa duyệt).",
        "parameters_json_schema": {"type": "object", "properties": {}, "required": []},
    },
]


TOOL_NAMES = [d["name"] for d in TOOL_DECLARATIONS]


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------


def _ok(data: Any) -> Dict[str, Any]:
    return {"status": "ok", "data": data}


def _no_data(reason: str) -> Dict[str, Any]:
    return {"status": "no_data", "reason": reason}


def _invalid(reason: str) -> Dict[str, Any]:
    return {"status": "invalid_argument", "reason": reason}


def _as_int(value: Any, name: str) -> int:
    """Ép int chặt chẽ: LLM hay gửi '0' hoặc 0.0 thay vì 0."""
    if isinstance(value, bool):
        raise ValueError(f"'{name}' phải là số nguyên")
    try:
        number = int(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"'{name}' phải là số nguyên, nhận: {value!r}") from exc
    if isinstance(value, float) and not value.is_integer():
        raise ValueError(f"'{name}' phải là số nguyên, nhận: {value!r}")
    return number


def _as_str(value: Any, name: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"'{name}' phải là chuỗi khác rỗng")
    return value.strip()


def _forecast_aggregate(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Tổng hợp dự báo bằng code backend (KHÔNG để LLM tự cộng)."""
    points = payload["points"]
    values = [float(p["forecast"]) for p in points]
    if not values:
        return {
            "item_id": payload["item_id"],
            "model": payload["model"],
            "fold": payload["fold"],
            "empty": True,
        }
    return {
        "item_id": payload["item_id"],
        "model": payload["model"],
        "fold": payload["fold"],
        "origin_day": payload["origin_day"],
        "horizon": payload["horizon"],
        "quantiles_available": payload["quantiles_available"],
        "sum_forecast": round(sum(values), 4),
        "mean_forecast": round(sum(values) / len(values), 4),
        "min_forecast": round(min(values), 4),
        "max_forecast": round(max(values), 4),
        "n_days": len(values),
        "date_min": points[0]["date"],
        "date_max": points[-1]["date"],
    }


# ---------------------------------------------------------------------------
# Implement từng tool
# ---------------------------------------------------------------------------


def tool_list_skus(args: Dict[str, Any]) -> Dict[str, Any]:
    query = args.get("query")
    if query is not None and not isinstance(query, str):
        raise ValueError("'query' phải là chuỗi")
    rows = services.list_skus(query)
    if not rows:
        return _no_data(f"Không có SKU nào khớp '{query}'")
    return _ok({"count": len(rows), "skus": rows})


def tool_get_sku_profile(args: Dict[str, Any]) -> Dict[str, Any]:
    item_id = _as_str(args.get("item_id"), "item_id")
    return _ok(services.get_sku_profile(item_id))


def tool_get_forecast_summary(args: Dict[str, Any]) -> Dict[str, Any]:
    item_id = _as_str(args.get("item_id"), "item_id")
    model = _as_str(args.get("model"), "model")
    fold = _as_int(args.get("fold"), "fold")
    n_days = _as_int(args.get("n_days", 5), "n_days")
    if not 0 <= n_days <= 14:
        raise ValueError("'n_days' phải trong 0..14")

    payload = services.get_sku_forecast(item_id, model, fold)
    out = _forecast_aggregate(payload)
    out["first_days"] = payload["points"][:n_days] if n_days else []
    return _ok(out)


def tool_get_policy_params(args: Dict[str, Any]) -> Dict[str, Any]:
    item_id = _as_str(args.get("item_id"), "item_id")
    policy = _as_str(args.get("policy"), "policy")
    fold = _as_int(args.get("fold"), "fold")
    model = args.get("model")
    if model is not None:
        model = _as_str(model, "model")
    return _ok(services.get_policy_params(item_id, policy, fold, model))


def tool_compare_policies(args: Dict[str, Any]) -> Dict[str, Any]:
    scenario = _as_str(args.get("scenario"), "scenario")
    top_n = _as_int(args.get("top_n", 5), "top_n")
    if not 1 <= top_n <= 21:
        raise ValueError("'top_n' phải trong 1..21")

    payload = services.compare_policies(scenario)
    rankings = payload["rankings"]
    baseline = next(
        (r for r in rankings if r["model"] == "Baseline" and r["policy"] == "baseline"),
        None,
    )
    return _ok(
        {
            "scenario": payload["scenario"],
            "scenario_label": payload["scenario_label"],
            "baseline_cost_total": payload["baseline_cost_total"],
            "total_policies": len(rankings),
            "top": rankings[:top_n],
            "baseline": baseline,
            "oracle": payload["oracle"],
            "note": payload["note"],
        }
    )


def tool_get_zero_tier_breakdown(args: Dict[str, Any]) -> Dict[str, Any]:
    scenario = _as_str(args.get("scenario"), "scenario")
    return _ok({"rows": services.get_zero_tier_breakdown(scenario)})


def tool_get_model_metrics(args: Dict[str, Any]) -> Dict[str, Any]:
    return _ok({"models": services.get_model_metrics()})


def tool_get_assumptions(args: Dict[str, Any]) -> Dict[str, Any]:
    return _ok(services.get_assumptions())


TOOL_REGISTRY: Dict[str, Callable[[Dict[str, Any]], Dict[str, Any]]] = {
    "list_skus": tool_list_skus,
    "get_sku_profile": tool_get_sku_profile,
    "get_forecast_summary": tool_get_forecast_summary,
    "get_policy_params": tool_get_policy_params,
    "compare_policies": tool_compare_policies,
    "get_zero_tier_breakdown": tool_get_zero_tier_breakdown,
    "get_model_metrics": tool_get_model_metrics,
    "get_assumptions": tool_get_assumptions,
}


def dispatch(name: str, args: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Gọi một tool theo tên. Không bao giờ raise ra ngoài.

    Lỗi được chuyển thành envelope để LLM đọc và trả lời "không có dữ liệu".
    """
    if name not in TOOL_REGISTRY:
        return _invalid(f"Không có tool tên '{name}'")
    args = dict(args or {})
    try:
        return TOOL_REGISTRY[name](args)
    except KeyError as exc:
        return _no_data(str(exc).strip("'"))
    except ValueError as exc:
        return _invalid(str(exc))
    except FileNotFoundError as exc:
        return {
            "status": "error",
            "reason": f"Thiếu file kết quả: {exc}",
        }
    except Exception as exc:  # pragma: no cover - phòng hờ lỗi lạ
        return {"status": "error", "reason": f"Lỗi backend: {type(exc).__name__}"}
