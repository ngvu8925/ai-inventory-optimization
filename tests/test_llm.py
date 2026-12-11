"""Unit tests cho module Trợ lý LLM (Tools, Prompts, Assistant) và kiểm chứng Luật số 6 (AGENTS.md)."""

import pytest
from src.demo_api.assistant import assistant
from src.demo_api.tools import (
    check_stockout_risk_skus,
    get_inventory_policy_recommendation,
    get_model_comparison,
    get_simulation_summary,
    get_sku_info,
)


def test_tools_get_sku_info_valid():
    """Kiểm tra tool get_sku_info trả đúng dữ liệu từ configs/."""
    info = get_sku_info("FOODS_1_084")
    assert info["item_id"] == "FOODS_1_084"
    assert info["cat_id"] == "FOODS"
    assert info["store_id"] == "CA_1"


def test_tools_get_sku_info_invalid():
    """Kiểm tra tool get_sku_info trả về mã lỗi khi không có dữ liệu (Luật 6)."""
    info = get_sku_info("INVALID_ITEM_999")
    assert info.get("error") == "khong_co_du_lieu"
    assert "Không tìm thấy" in info.get("message", "")


def test_tools_get_inventory_recommendation():
    """Kiểm tra tool get_inventory_policy_recommendation tính ROP, SS, Q chính xác."""
    rec = get_inventory_policy_recommendation("FOODS_1_084", scenario="normal", policy="baseline")
    assert rec["item_id"] == "FOODS_1_084"
    assert rec["lead_time_days"] == 7
    assert rec["service_level"] == 0.95
    assert rec["rop"] > 0
    assert rec["safety_stock"] >= 0
    assert rec["order_quantity"] > 0


def test_tools_get_model_comparison():
    """Kiểm tra tool get_model_comparison trả đủ các mô hình đã đánh giá."""
    comp = get_model_comparison()
    assert isinstance(comp, list)
    assert len(comp) >= 4
    models = {item["model"] for item in comp}
    assert "LightGBM" in models
    assert "MovingAverage" in models
    for m in comp:
        assert 0 < m["wape"] < 2.0
        assert "mase" in m
        assert "mae" in m


def test_tools_check_stockout_risk_skus():
    """Kiểm tra tool check_stockout_risk_skus sắp xếp đúng thứ tự rủi ro."""
    risks = check_stockout_risk_skus(scenario="demand_spike", top_n=3)
    assert len(risks) <= 3
    if len(risks) >= 2:
        # SKU đầu tiên phải có fill_rate thấp hơn hoặc bằng SKU tiếp theo
        assert risks[0]["fill_rate"] <= risks[1]["fill_rate"]


def test_assistant_chat_answers_match_backend_numbers():
    """Kiểm chứng Luật 6: Các con số ROP, SS trong câu trả lời của Trợ lý khớp 100% với backend."""
    target_sku = "FOODS_1_084"
    # Lấy số gốc từ backend tool
    backend_rec = get_inventory_policy_recommendation(target_sku, scenario="normal")
    rop_backend_str = str(backend_rec["rop"])
    ss_backend_str = str(backend_rec["safety_stock"])
    q_backend_str = str(backend_rec["order_quantity"])

    # Hỏi trợ lý
    chat_resp = assistant.chat(f"Tư vấn ROP và SS cho {target_sku}")

    assert chat_resp.data_verified is True
    # Đảm bảo các con số ROP, SS, Q xuất hiện chính xác trong chuỗi văn bản trả lời
    assert rop_backend_str in chat_resp.reply
    assert ss_backend_str in chat_resp.reply
    assert q_backend_str in chat_resp.reply


def test_assistant_chat_unknown_sku_reports_no_data():
    """Kiểm chứng Luật 6: Khi hỏi SKU không có trong dữ liệu, trợ lý phải nói rõ 'không có dữ liệu'."""
    unknown_sku = "FOODS_3_999"
    chat_resp = assistant.chat(f"Cho tôi biết ROP của {unknown_sku}")

    assert "không có dữ liệu" in chat_resp.reply.lower() or "không tìm thấy" in chat_resp.reply.lower()


def test_assistant_chat_model_comparison():
    """Kiểm tra trợ lý trả lời câu hỏi so sánh mô hình kèm số đo thực nghiệm."""
    chat_resp = assistant.chat("So sánh mô hình LightGBM và Chronos")
    assert "WAPE" in chat_resp.reply
    assert "LightGBM" in chat_resp.reply
    assert any(tc["tool"] == "get_model_comparison" for tc in chat_resp.tools_called)


def test_assistant_chat_risk_alert():
    """Kiểm tra trợ lý cảnh báo rủi ro thiếu hàng khi người dùng hỏi."""
    chat_resp = assistant.chat("Những mặt hàng nào có nguy cơ thiếu hàng cao nhất?")
    assert "Fill Rate" in chat_resp.reply or "thiếu hàng" in chat_resp.reply
    assert any(tc["tool"] == "check_stockout_risk_skus" for tc in chat_resp.tools_called)
