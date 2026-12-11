"""Unit tests cho FastAPI endpoints."""

from fastapi.testclient import TestClient
import pytest
from src.api.main import app

client = TestClient(app)


def test_health_check():
    """Kiểm tra endpoint /demo/health trả về status 200 và healthy."""
    response = client.get("/demo/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data


def test_list_skus():
    """Kiểm tra danh sách 60 SKUs được trả về đúng định dạng."""
    response = client.get("/demo/api/skus")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 60
    first = data[0]
    assert "item_id" in first
    assert "cat_id" in first
    assert "dept_id" in first


def test_list_skus_filtered_by_cat():
    """Kiểm tra filter theo ngành hàng."""
    response = client.get("/demo/api/skus?cat_id=FOODS")
    assert response.status_code == 200
    data = response.json()
    assert len(data) > 0
    assert all(item["cat_id"] == "FOODS" for item in data)


def test_get_sku_detail_valid():
    """Kiểm tra lấy chi tiết 1 SKU hợp lệ."""
    response = client.get("/demo/api/skus/FOODS_1_084")
    assert response.status_code == 200
    data = response.json()
    assert data["item_id"] == "FOODS_1_084"
    assert data["cat_id"] == "FOODS"
    assert "mean_daily_sales" in data


def test_get_sku_detail_not_found():
    """Kiểm tra SKU không tồn tại trả về lỗi 404."""
    response = client.get("/demo/api/skus/NON_EXISTENT_SKU")
    assert response.status_code == 404


def test_forecasting_comparison():
    """Kiểm tra endpoint so sánh mô hình dự báo."""
    response = client.get("/demo/api/forecasting/comparison")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 4
    models = [item["model"] for item in data]
    assert "LightGBM" in models
    assert "MovingAverage" in models


def test_inventory_assumptions():
    """Kiểm tra đọc cấu hình assumptions.yaml."""
    response = client.get("/demo/api/inventory/assumptions")
    assert response.status_code == 200
    data = response.json()
    assert "lead_time_days" in data
    assert "service_level" in data
    assert data["lead_time_days"] == 7
    assert data["service_level"] == 0.95


def test_inventory_simulation_summary():
    """Kiểm tra lấy kết quả mô phỏng kịch bản normal."""
    response = client.get("/demo/api/inventory/simulation/summary?scenario=normal")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "fill_rate_pooled" in data[0]
    assert "cost_total" in data[0]


def test_inventory_recommendation():
    """Kiểm tra tính toán thông số ROP/SS/Q cho SKU cụ thể."""
    response = client.get("/demo/api/inventory/recommendation/FOODS_1_084?scenario=normal&policy=baseline")
    assert response.status_code == 200
    data = response.json()
    assert data["item_id"] == "FOODS_1_084"
    assert data["rop"] > 0
    assert data["safety_stock"] >= 0
    assert data["order_quantity"] > 0
    assert 0 <= data["expected_fill_rate"] <= 1.0


def test_chat_endpoint_sku_query():
    """Kiểm tra endpoint chat trả lời câu hỏi về SKU."""
    response = client.post("/demo/api/chat", json={"message": "Cho tôi biết ROP và SS của FOODS_1_084"})
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert "FOODS_1_084" in data["reply"]
    assert "ROP" in data["reply"]
    assert data["data_verified"] is True
    assert len(data["tools_called"]) > 0


@pytest.mark.parametrize(
    ("path", "content_type"),
    [
        ("/report", "text/html"),
        ("/slides", "text/html"),
        ("/docs-assets/uda_logo.png", "image/png"),
        ("/download/docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        ("/download/pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"),
        ("/download/drawio", "application/xml"),
    ],
)
def test_research_artifacts_are_served(path, content_type):
    response = client.get(path)
    assert response.status_code == 200
    assert response.headers["content-type"].startswith(content_type)
    assert response.content
