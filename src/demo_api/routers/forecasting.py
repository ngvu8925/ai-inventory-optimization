"""Router truy vấn kết quả dự báo nhu cầu."""

from typing import List
from fastapi import APIRouter
from src.demo_api.repository import repo
from src.demo_api.schemas import ModelMetric

router = APIRouter(prefix="/api/forecasting", tags=["Forecasting"])


@router.get("/comparison", response_model=List[ModelMetric])
def get_model_comparison():
    """Lấy bảng so sánh độ chính xác tổng hợp (WAPE, MASE, MAE, RMSE, Bias) qua 13 folds backtesting."""
    return repo.get_forecasting_comparison()
