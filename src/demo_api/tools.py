"""Bộ công cụ backend (Tools) dành cho Trợ lý LLM gọi qua Function Calling.

Tuân thủ nghiêm ngặt Luật số 6 trong AGENTS.md:
- LLM không tự tính hay bịa số.
- Mọi số liệu được lấy trực tiếp từ backend code đã có kết quả kiểm chứng.
- Nếu không tìm thấy SKU hoặc dữ liệu, trả về thông báo 'không có dữ liệu' rõ ràng.
"""

from typing import Any, Dict, List, Optional
from src.demo_api.repository import repo


def get_sku_info(item_id: str) -> Dict[str, Any]:
    """Lấy thông tin định danh, ngành hàng và đặc tính bán của một SKU.

    Args:
        item_id: Mã SKU sản phẩm (ví dụ: 'FOODS_1_084', 'HOBBIES_1_004', 'HOUSEHOLD_1_002').

    Returns:
        Dictionary chứa item_id, dept_id, cat_id, zero_tier, mean_daily_sales hoặc thông báo lỗi nếu không tìm thấy.
    """
    detail = repo.get_sku_detail(item_id)
    if not detail:
        return {
            "error": "khong_co_du_lieu",
            "message": f"Không tìm thấy thông tin cho mã SKU '{item_id}'. Hãy kiểm tra lại mã sản phẩm.",
        }
    return detail


def get_inventory_policy_recommendation(
    item_id: str, scenario: str = "normal", policy: str = "baseline"
) -> Dict[str, Any]:
    """Lấy thông số tồn kho được tối ưu cho 1 SKU: Điểm đặt hàng lại (ROP), Tồn kho an toàn (SS), Lượng đặt (Q).

    Args:
        item_id: Mã SKU sản phẩm (ví dụ: 'FOODS_1_084').
        scenario: Kịch bản mô phỏng ('normal', 'demand_spike', 'lead_time_extended'). Mặc định 'normal'.
        policy: Chính sách tồn kho ('baseline', 'point_forecast', 'point_forecast_error_sigma'). Mặc định 'baseline'.

    Returns:
        Dictionary gồm rop, safety_stock, order_quantity, expected_fill_rate, lead_time_days.
    """
    rec = repo.get_sku_inventory_recommendation(item_id=item_id, scenario=scenario, policy=policy)
    if not rec:
        return {
            "error": "khong_co_du_lieu",
            "message": f"Không có dữ liệu tồn kho cho SKU '{item_id}' trong kịch bản '{scenario}' và chính sách '{policy}'.",
        }
    return rec


def get_model_comparison() -> List[Dict[str, Any]]:
    """Lấy bảng so sánh độ chính xác dự báo giữa các mô hình (LightGBM, Chronos Foundation Model, Baselines).

    Returns:
        Danh sách các mô hình cùng chỉ số sai số WAPE, MASE, MAE, RMSE, Bias qua 13 folds backtesting.
    """
    return repo.get_forecasting_comparison()


def get_simulation_summary(scenario: str = "normal") -> List[Dict[str, Any]]:
    """Lấy bảng tổng hợp chi phí và Fill Rate của các chính sách tồn kho trong kịch bản mô phỏng.

    Args:
        scenario: Kịch bản mô phỏng ('normal': điều kiện chuẩn, 'demand_spike': sốc nhu cầu, 'lead_time_extended': giao hàng trễ).

    Returns:
        Danh sách gồm model, policy, fill_rate_pooled, stockout_rate, cost_total, cost_holding, cost_shortage.
    """
    return repo.get_simulation_summary(scenario=scenario)


def check_stockout_risk_skus(scenario: str = "demand_spike", top_n: int = 5) -> List[Dict[str, Any]]:
    """Tìm danh sách các SKU có nguy cơ thiếu hàng cao nhất (Fill Rate thấp nhất) trong kịch bản stress-test.

    Args:
        scenario: Kịch bản stress test ('demand_spike' hoặc 'lead_time_extended'). Mặc định 'demand_spike'.
        top_n: Số lượng SKU rủi ro cần trả về (mặc định 5).

    Returns:
        Danh sách top N SKU có fill_rate thấp nhất cùng số lượng thiếu hụt.
    """
    file_map = {
        "demand_spike": "simulation_detail_demand_spike.csv",
        "lead_time_extended": "simulation_detail_lead_time_extended.csv",
        "normal": "simulation_detail_normal.csv",
    }
    filename = file_map.get(scenario, "simulation_detail_demand_spike.csv")
    csv_path = repo.results_dir / "inventory" / filename

    if not csv_path.exists():
        return []

    import pandas as pd
    try:
        df = pd.read_csv(csv_path)
        # Lọc theo chính sách baseline để đánh giá nguy cơ
        df_base = df[df["policy"] == "baseline"]
        if df_base.empty:
            df_base = df

        grouped = df_base.groupby("item_id").agg({
            "fill_rate": "mean",
            "stockout_rate": "mean",
            "total_short": "sum",
            "total_demand": "sum",
            "zero_tier": "first"
        }).reset_index()

        grouped = grouped.sort_values(by="fill_rate", ascending=True).head(top_n)

        results = []
        for _, row in grouped.iterrows():
            results.append({
                "item_id": str(row["item_id"]),
                "fill_rate": round(float(row["fill_rate"]), 4),
                "stockout_rate": round(float(row["stockout_rate"]), 4),
                "total_short": round(float(row["total_short"]), 1),
                "zero_tier": str(row["zero_tier"]),
                "risk_level": "Cao" if row["fill_rate"] < 0.85 else "Trung bình",
            })
        return results
    except Exception:
        return []


# Danh sách định nghĩa tool phục vụ Function Calling của LLM
AVAILABLE_TOOLS = {
    "get_sku_info": get_sku_info,
    "get_inventory_policy_recommendation": get_inventory_policy_recommendation,
    "get_model_comparison": get_model_comparison,
    "get_simulation_summary": get_simulation_summary,
    "check_stockout_risk_skus": check_stockout_risk_skus,
}
