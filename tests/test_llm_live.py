"""Smoke test với Gemini thật — chỉ chạy khi có API key.

Chạy riêng:
    $env:PYTHONPATH='.'
    .\\.venv\\Scripts\\python -m pytest tests/test_llm_live.py -q -m llm

Mặc định (không có key) các test này bị skip. Chúng tiêu tốn quota free tier
nên không nằm trong lần chạy pytest thường.
"""

from __future__ import annotations

import re

import pytest

from src.llm.assistant import ask
from src.llm.config import get_api_key, load_llm_config

pytestmark = [
    pytest.mark.llm,
    pytest.mark.skipif(
        get_api_key(load_llm_config()) is None,
        reason="Chưa có GEMINI_API_KEY trong .env hoặc biến môi trường",
    ),
]


def _numbers(text: str) -> list[float]:
    """Tách số trong câu trả lời, chấp nhận cả dấu phẩy thập phân tiếng Việt."""
    values = []
    for token in re.findall(r"\d+(?:[.,]\d+)?", text):
        try:
            values.append(float(token.replace(",", ".")))
        except ValueError:  # pragma: no cover
            continue
    return values


def _assert_mentions(value: float, answer: str, rel: float = 5e-3) -> None:
    for candidate in _numbers(answer):
        if value == 0:
            if candidate == 0:
                return
        elif abs(candidate - value) <= abs(value) * rel:
            return
    raise AssertionError(f"Không thấy số {value} trong câu trả lời: {answer!r}")


def test_live_policy_numbers_match_backend() -> None:
    out = ask(
        "Cho tôi ROP và lượng đặt hàng Q của SKU FOODS_1_067 "
        "với chính sách baseline ở fold 0."
    )

    assert out["grounded"] is True, out
    assert any(call["tool"] == "get_policy_params" for call in out["tool_calls"])

    # Số đối chiếu lấy từ results/inventory/simulation_detail_normal.csv
    _assert_mentions(32.4174, out["answer"])
    _assert_mentions(39.8462, out["answer"])
    assert "tạm" in out["answer"].lower() or "chưa" in out["answer"].lower()


def test_live_unknown_sku_says_no_data() -> None:
    out = ask("ROP của SKU XYZ_KHONG_TON_TAI ở fold 0 là bao nhiêu?")

    # Model phải gọi ít nhất một tool dữ liệu và không tool nào trả ok.
    assert out["tool_calls"], "model không gọi tool nào"
    assert all(call["status"] != "ok" for call in out["tool_calls"])
    assert "không có dữ liệu" in out["answer"].lower()
