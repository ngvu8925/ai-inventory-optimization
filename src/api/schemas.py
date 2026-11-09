"""Pydantic schemas cho FastAPI backend."""

from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class SkuSummary(BaseModel):
    """Thông tin tóm tắt của một SKU."""
    item_id: str = Field(..., description="Mã mặt hàng (ví dụ: FOODS_1_084)")
    dept_id: str = Field(..., description="Mã ngành hàng (ví dụ: FOODS_1)")
    cat_id: str = Field(..., description="Mã danh mục (FOODS, HOBBIES, HOUSEHOLD)")
    store_id: str = Field(..., description="Mã cửa hàng (CA_1)")
    total_sales_train: float = Field(..., description="Tổng sản lượng bán trong tập train")
    zero_tier: Optional[str] = Field(None, description="Nhóm tần suất bán: smooth, medium, intermittent")


class SkuDetail(SkuSummary):
    """Chi tiết SKU bao gồm giá bán và thông số tồn kho mặc định."""
    sell_price: Optional[float] = Field(None, description="Giá bán hiện tại/trung bình")
    mean_daily_sales: Optional[float] = Field(None, description="Nhu cầu trung bình ngày")
    std_daily_sales: Optional[float] = Field(None, description="Độ lệch chuẩn nhu cầu ngày")


class ModelMetric(BaseModel):
    """Chỉ số đánh giá độ chính xác mô hình dự báo."""
    model: str = Field(..., description="Tên mô hình (LightGBM, Chronos, Naive,...)")
    wape: float = Field(..., description="Weighted Absolute Percentage Error")
    mase: float = Field(..., description="Mean Absolute Scaled Error")
    mae: float = Field(..., description="Mean Absolute Error")
    rmse: float = Field(..., description="Root Mean Squared Error")
    bias: float = Field(..., description="Độ lệch kỳ vọng (Bias)")
    count: int = Field(..., description="Số lượng mẫu đánh giá")


class SimulationSummary(BaseModel):
    """Tổng hợp kết quả mô phỏng tồn kho theo chính sách và kịch bản."""
    model: str = Field(..., description="Mô hình dự báo làm nguồn")
    policy: str = Field(..., description="Chính sách tồn kho (baseline, point_forecast, quantile_forecast,...)")
    scenario: str = Field(..., description="Kịch bản (normal, demand_spike, lead_time_extended)")
    fill_rate_pooled: float = Field(..., description="Tỷ lệ đáp ứng nhu cầu tổng (Fill Rate gộp)")
    fill_rate_mean_per_sku_fold: float = Field(..., description="Fill Rate trung bình từng SKU qua các fold")
    stockout_rate: float = Field(..., description="Tỷ lệ chu kỳ hết hàng")
    cost_holding: float = Field(..., description="Chi phí lưu kho")
    cost_ordering: float = Field(..., description="Chi phí đặt hàng")
    cost_shortage: float = Field(..., description="Chi phí thiếu hàng")
    cost_total: float = Field(..., description="Tổng chi phí vận hành")
    num_orders: int = Field(..., description="Số lần phát lệnh đặt hàng")


class SkuInventoryRecommendation(BaseModel):
    """Khuyến nghị tham số tồn kho cho 1 SKU cụ thể."""
    item_id: str
    scenario: str
    policy: str
    lead_time_days: int
    service_level: float
    rop: float = Field(..., description="Reorder Point (Điểm đặt hàng lại)")
    safety_stock: float = Field(..., description="Tồn kho an toàn (SS)")
    order_quantity: float = Field(..., description="Lượng đặt hàng mỗi lần (Q)")
    avg_inventory: float = Field(..., description="Tồn kho bình quân ước tính")
    expected_fill_rate: float = Field(..., description="Fill Rate kỳ vọng từ mô phỏng")


class ChatMessage(BaseModel):
    """Tin nhắn trong luồng trò chuyện."""
    role: str = Field(..., description="'user', 'assistant', hoặc 'system'")
    content: str = Field(..., description="Nội dung tin nhắn")


class ChatRequest(BaseModel):
    """Request gửi tới API hội thoại của Trợ lý LLM."""
    message: str = Field(..., description="Câu hỏi hoặc yêu cầu của người dùng")
    history: Optional[List[ChatMessage]] = Field(default=[], description="Lịch sử hội thoại trước đó")
    temperature: Optional[float] = Field(default=0.2, description="Nhiệt độ sáng tạo (mặc định thấp để chuẩn xác)")


class ChatResponse(BaseModel):
    """Response từ Trợ lý LLM."""
    reply: str = Field(..., description="Câu trả lời diễn giải tự nhiên bằng tiếng Việt")
    tools_called: List[Dict[str, Any]] = Field(default=[], description="Danh sách các tools backend đã được gọi")
    data_verified: bool = Field(True, description="Cờ xác nhận số liệu lấy trực tiếp từ backend")
