"""Router truy vấn kết quả tối ưu tồn kho và mô phỏng."""

from typing import Any, Dict, List
from fastapi import APIRouter, HTTPException, Query
from src.demo_api.repository import repo
from src.demo_api.schemas import SimulationSummary, SkuInventoryRecommendation
from src.demo_api.tools import check_stockout_risk_skus

router = APIRouter(prefix="/api/inventory", tags=["Inventory"])


@router.get("/assumptions", response_model=Dict[str, Any])
def get_inventory_assumptions():
    """Lấy danh sách các giả định chi phí và vận hành từ file cấu hình configs/assumptions.yaml."""
    return repo.get_assumptions()


@router.get("/simulation/summary", response_model=List[SimulationSummary])
def get_simulation_summary(
    scenario: str = Query("normal", description="Kịch bản mô phỏng: normal, demand_spike, lead_time_extended")
):
    """Lấy tổng hợp kết quả mô phỏng (tổng chi phí, Fill Rate, stockout rate) theo kịch bản."""
    return repo.get_simulation_summary(scenario=scenario)


@router.get("/recommendation/{item_id}", response_model=SkuInventoryRecommendation)
def get_sku_recommendation(
    item_id: str,
    scenario: str = Query("normal", description="Kịch bản: normal, demand_spike, lead_time_extended"),
    policy: str = Query("baseline", description="Chính sách tồn kho: baseline, point_forecast, point_forecast_error_sigma"),
):
    """Tính toán / lấy thông số đặt hàng tối ưu (ROP, SS, Q) cho một SKU cụ thể."""
    rec = repo.get_sku_inventory_recommendation(item_id=item_id, scenario=scenario, policy=policy)
    if not rec:
        raise HTTPException(
            status_code=404,
            detail=f"Không tìm thấy thông số tồn kho cho SKU {item_id} (kịch bản: {scenario}, chính sách: {policy})",
        )
    return rec


@router.get("/risks", response_model=List[Dict[str, Any]])
def get_shortage_risks(
    scenario: str = Query("demand_spike", description="Kịch bản stress test"),
    top_n: int = Query(5, description="Số lượng SKU cần lấy"),
):
    """Lấy danh sách các SKU có nguy cơ thiếu hàng cao nhất (Fill Rate thấp nhất) trong kịch bản stress-test."""
    return check_stockout_risk_skus(scenario=scenario, top_n=top_n)
