"""Router quản lý danh mục SKU."""

from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from src.demo_api.repository import repo
from src.demo_api.schemas import SkuDetail, SkuSummary

router = APIRouter(prefix="/api/skus", tags=["SKUs"])


@router.get("", response_model=List[SkuSummary])
def list_skus(
    cat_id: Optional[str] = Query(None, description="Lọc theo ngành hàng: FOODS, HOBBIES, HOUSEHOLD"),
    dept_id: Optional[str] = Query(None, description="Lọc theo phân nhóm: FOODS_1, HOBBIES_1,..."),
    zero_tier: Optional[str] = Query(None, description="Lọc theo nhóm tần suất bán: smooth, medium, intermittent"),
):
    """Lấy danh sách 60 SKUs thuộc phạm vi nghiên cứu."""
    skus = repo.get_skus()
    if cat_id:
        skus = [s for s in skus if s["cat_id"] == cat_id.upper()]
    if dept_id:
        skus = [s for s in skus if s["dept_id"] == dept_id.upper()]
    if zero_tier:
        skus = [s for s in skus if s.get("zero_tier") == zero_tier.lower()]
    return skus


@router.get("/{item_id}", response_model=SkuDetail)
def get_sku_detail(item_id: str):
    """Lấy thông tin chi tiết một SKU cụ thể."""
    sku = repo.get_sku_detail(item_id)
    if not sku:
        raise HTTPException(status_code=404, detail=f"Không tìm thấy SKU {item_id}")
    return sku
