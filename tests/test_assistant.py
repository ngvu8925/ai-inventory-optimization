"""Test vòng lặp assistant bằng backend giả — không cần API key, không gọi mạng.

Mục tiêu: chứng minh mọi con số trong câu trả lời đến từ tool, và guardrail
"không có dữ liệu" hoạt động ở tầng code (không phụ thuộc model có ngoan không).
"""

from __future__ import annotations

from typing import Any, Dict, List, Tuple

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from src.api import main as api_main
from src.llm.assistant import (
    LLMBackend,
    LLMNotConfigured,
    LLMUpstreamError,
    ToolCall,
    Turn,
    ask,
)


class FakeBackend(LLMBackend):
    """Backend giả: mỗi lượt gọi `responder(index, contents)`."""

    model = "fake-gemini"

    def __init__(self, responder) -> None:
        self.responder = responder
        self.index = 0
        self.contents: List[Any] = []
        self.tool_rounds: List[List[Tuple[str, Dict[str, Any]]]] = []

    def build_contents(self, question: str) -> List[Any]:
        self.contents = [{"question": question}]
        return self.contents

    def send(self, contents: List[Any]) -> Turn:
        turn = self.responder(self.index, contents)
        self.index += 1
        return turn

    def add_tool_results(self, contents, turn, results) -> None:
        self.tool_rounds.append([(call.name, result) for call, result in results])
        contents.append({"tool_results": [result for _, result in results]})

    def add_nudge(self, contents, turn) -> None:
        self.contents.append({"nudge": True})


def _policy_responder(fold: int = 0):
    def responder(index: int, contents: List[Any]) -> Turn:
        if index == 0:
            return Turn(
                tool_calls=[
                    ToolCall(
                        name="get_policy_params",
                        arguments={
                            "item_id": "FOODS_1_067",
                            "policy": "baseline",
                            "fold": fold,
                        },
                    )
                ]
            )
        result = contents[-1]["tool_results"][0]
        params = result["data"]["params"]
        return Turn(
            text=(
                f"ROP = {params['rop']:.4f}, Q = {params['order_qty']:.4f}, "
                f"SS = {params['safety_stock']:.4f} "
                f"(Baseline, fold {fold}, giả định tạm)."
            )
        )

    return responder


def test_assistant_numbers_match_backend() -> None:
    backend = FakeBackend(_policy_responder(fold=0))
    out = ask("ROP của FOODS_1_067 fold 0 là bao nhiêu?", backend=backend)

    row = pd.read_csv("results/inventory/simulation_detail_normal.csv").query(
        "item_id == 'FOODS_1_067' and model == 'Baseline' "
        "and policy == 'baseline' and fold == 0"
    ).iloc[0]

    assert out["grounded"] is True
    assert out["rounds"] == 2
    assert [t["tool"] for t in out["tool_calls"]] == ["get_policy_params"]
    assert out["tool_calls"][0]["status"] == "ok"
    assert f"{float(row['rop_used']):.4f}" in out["answer"]
    assert f"{float(row['order_qty_used']):.4f}" in out["answer"]


def test_guardrail_replaces_invented_numbers_when_all_tools_fail() -> None:
    def responder(index: int, contents: List[Any]) -> Turn:
        if index == 0:
            return Turn(
                tool_calls=[
                    ToolCall(
                        name="get_policy_params",
                        arguments={"item_id": "KHONG_CO", "policy": "baseline", "fold": 0},
                    )
                ]
            )
        # Model "bịa" số bất chấp tool báo no_data.
        return Turn(text="ROP là 9999 và Q là 1234.")

    backend = FakeBackend(responder)
    out = ask("ROP của KHONG_CO?", backend=backend)

    assert out["grounded"] is False
    assert "Không có dữ liệu" in out["answer"]
    assert "9999" not in out["answer"]
    assert out["tool_calls"][0]["status"] == "no_data"


def test_assistant_reports_invalid_argument_to_model() -> None:
    def responder(index: int, contents: List[Any]) -> Turn:
        if index == 0:
            return Turn(
                tool_calls=[
                    ToolCall(
                        name="get_policy_params",
                        arguments={
                            "item_id": "FOODS_1_067",
                            "policy": "quantile_forecast",
                            "fold": 0,
                            "model": "Chronos_Bolt",
                        },
                    )
                ]
            )
        return Turn(text="Không có dữ liệu vì chính sách quantile không khả dụng.")

    out = ask("Quantile của Bolt?", backend=FakeBackend(responder))
    assert out["tool_calls"][0]["status"] == "invalid_argument"
    assert "không khả dụng" in out["tool_calls"][0]["reason"]
    assert out["grounded"] is False
    assert "Không có dữ liệu" in out["answer"]


def test_nudge_forces_tool_call_when_model_answers_without_data() -> None:
    def responder(index: int, contents: List[Any]) -> Turn:
        if index == 0:
            # Model trả lời chay, chưa gọi tool.
            return Turn(text="ROP là 123.")
        if index == 1:
            assert contents[-1] == {"nudge": True}, "phải có lời nhắc gọi tool"
            return Turn(
                tool_calls=[
                    ToolCall(
                        name="get_policy_params",
                        arguments={"item_id": "FOODS_1_067", "policy": "baseline", "fold": 0},
                    )
                ]
            )
        rop = contents[-1]["tool_results"][0]["data"]["params"]["rop"]
        return Turn(text=f"ROP = {rop:.4f}")

    out = ask("ROP của FOODS_1_067 là bao nhiêu?", backend=FakeBackend(responder))
    assert out["rounds"] == 3
    assert out["grounded"] is True
    assert "32.4174" in out["answer"]
    assert "123" not in out["answer"]


def test_nudge_not_applied_to_greeting() -> None:
    backend = FakeBackend(lambda index, contents: Turn(text="Chào bạn!"))
    out = ask("Xin chào", backend=backend)
    assert out["rounds"] == 1
    assert backend.contents == [{"question": "Xin chào"}]


def test_assistant_stops_after_max_tool_rounds() -> None:
    def responder(index: int, contents: List[Any]) -> Turn:
        return Turn(
            tool_calls=[
                ToolCall(name="get_model_metrics", arguments={}),
            ]
        )

    with pytest.raises(RuntimeError, match="Vượt quá"):
        ask("loop", backend=FakeBackend(responder), max_tool_rounds=2)


def test_empty_question_rejected() -> None:
    with pytest.raises(ValueError):
        ask("   ", backend=FakeBackend(_policy_responder()))


# ---------------------------------------------------------------------------
# API endpoints
# ---------------------------------------------------------------------------

client = TestClient(api_main.app)


def test_assistant_status_endpoint() -> None:
    r = client.get("/assistant/status")
    assert r.status_code == 200
    body = r.json()
    assert body["provider"] == "gemini"
    assert isinstance(body["configured"], bool)


def test_ask_endpoint_returns_trace(monkeypatch: pytest.MonkeyPatch) -> None:
    def fake_ask(question: str, max_tool_rounds=None):
        assert question == "ROP?"
        return {
            "answer": "ROP = 32.4174",
            "model": "fake-gemini",
            "tool_calls": [
                {
                    "tool": "get_policy_params",
                    "arguments": {"item_id": "FOODS_1_067"},
                    "status": "ok",
                }
            ],
            "grounded": True,
            "rounds": 2,
            "usage": None,
        }

    monkeypatch.setattr(api_main, "assistant_ask", fake_ask)
    r = client.post("/assistant/ask", json={"question": "ROP?"})
    assert r.status_code == 200
    body = r.json()
    assert body["answer"] == "ROP = 32.4174"
    assert body["tool_calls"][0]["tool"] == "get_policy_params"


def test_ask_endpoint_503_without_key(monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(*args, **kwargs):
        raise LLMNotConfigured("Chưa có API key")

    monkeypatch.setattr(api_main, "assistant_ask", boom)
    r = client.post("/assistant/ask", json={"question": "ROP?"})
    assert r.status_code == 503
    assert "API key" in r.json()["detail"]


def test_ask_endpoint_503_when_gemini_unavailable(monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(*args, **kwargs):
        raise LLMUpstreamError("503 UNAVAILABLE")

    monkeypatch.setattr(api_main, "assistant_ask", boom)
    r = client.post("/assistant/ask", json={"question": "ROP?"})
    assert r.status_code == 503
    assert "tạm thời không khả dụng" in r.json()["detail"]


def test_ask_endpoint_rejects_empty_question() -> None:
    r = client.post("/assistant/ask", json={"question": ""})
    assert r.status_code == 422
