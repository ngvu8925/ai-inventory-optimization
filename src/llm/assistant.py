"""Trợ lý LLM có tool calling (Phase 6).

Luồng:

    câu hỏi
      -> backend (Gemini) gửi kèm khai báo tool
      -> model yêu cầu gọi tool
      -> `src.llm.tools.dispatch` lấy số từ backend FastAPI (services.py)
      -> gửi kết quả tool lại cho model
      -> model diễn giải, KHÔNG tự tính

Backend được tách thành interface nhỏ (`LLMBackend`) để test bằng backend giả,
không cần API key và không gọi mạng.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from src.llm import tools
from src.llm.config import get_api_key, load_llm_config
from src.llm.prompts import SYSTEM_PROMPT, tool_missing_message


class LLMNotConfigured(RuntimeError):
    """Chưa có API key hoặc chưa cài SDK."""


@dataclass
class ToolCall:
    name: str
    arguments: Dict[str, Any] = field(default_factory=dict)


@dataclass
class Turn:
    """Một lượt phản hồi của model, đã chuẩn hoá khỏi SDK."""

    text: Optional[str] = None
    tool_calls: List[ToolCall] = field(default_factory=list)
    raw: Any = None  # nội dung gốc để gửi lại (opaque với vòng lặp)
    usage: Optional[Dict[str, Any]] = None


class LLMBackend:
    """Interface tối thiểu để vòng lặp assistant không phụ thuộc provider."""

    model: str = "unknown"

    def build_contents(self, question: str) -> List[Any]:
        raise NotImplementedError

    def send(self, contents: List[Any]) -> Turn:
        raise NotImplementedError

    def add_tool_results(
        self,
        contents: List[Any],
        turn: Turn,
        results: List[Tuple[ToolCall, Dict[str, Any]]],
    ) -> None:
        raise NotImplementedError


class GeminiBackend(LLMBackend):
    """Backend Gemini dùng `google-genai` với tool calling thủ công."""

    def __init__(
        self,
        api_key: str,
        model: str,
        temperature: float = 0.0,
        max_output_tokens: int = 2048,
    ) -> None:
        try:
            from google import genai
            from google.genai import types
        except ImportError as exc:  # pragma: no cover
            raise LLMNotConfigured(
                "Chưa cài google-genai. Chạy: "
                "pip install -i https://pypi.org/simple google-genai"
            ) from exc

        self._types = types
        self._client = genai.Client(api_key=api_key)
        self.model = model
        self._config = types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            tools=[
                types.Tool(
                    function_declarations=[
                        types.FunctionDeclaration(
                            name=decl["name"],
                            description=decl["description"],
                            parameters_json_schema=decl["parameters_json_schema"],
                        )
                        for decl in tools.TOOL_DECLARATIONS
                    ]
                )
            ],
            temperature=temperature,
            max_output_tokens=max_output_tokens,
            # Tự xử lý vòng lặp để ghi trace và kiểm soát guardrail.
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        )

    def build_contents(self, question: str) -> List[Any]:
        return [
            self._types.Content(
                role="user",
                parts=[self._types.Part.from_text(text=question)],
            )
        ]

    def send(self, contents: List[Any]) -> Turn:
        response = self._client.models.generate_content(
            model=self.model,
            contents=contents,
            config=self._config,
        )

        calls: List[ToolCall] = []
        for call in getattr(response, "function_calls", None) or []:
            calls.append(ToolCall(name=call.name, arguments=dict(call.args or {})))

        text: Optional[str]
        try:
            text = response.text
        except Exception:  # pragma: no cover - SDK đôi khi raise khi không có text
            text = None

        raw = None
        candidates = getattr(response, "candidates", None) or []
        if candidates:
            raw = getattr(candidates[0], "content", None)

        usage = None
        meta = getattr(response, "usage_metadata", None)
        if meta is not None:
            usage = {
                "prompt_tokens": getattr(meta, "prompt_token_count", None),
                "output_tokens": getattr(meta, "candidates_token_count", None),
                "total_tokens": getattr(meta, "total_token_count", None),
            }

        return Turn(text=text, tool_calls=calls, raw=raw, usage=usage)

    def add_tool_results(
        self,
        contents: List[Any],
        turn: Turn,
        results: List[Tuple[ToolCall, Dict[str, Any]]],
    ) -> None:
        if turn.raw is not None:
            contents.append(turn.raw)
        contents.append(
            self._types.Content(
                role="user",
                parts=[
                    self._types.Part.from_function_response(
                        name=call.name,
                        response=result,
                    )
                    for call, result in results
                ],
            )
        )


def build_backend() -> LLMBackend:
    """Tạo backend Gemini từ config + biến môi trường."""
    cfg = load_llm_config()
    api_key = get_api_key(cfg)
    if not api_key:
        raise LLMNotConfigured(
            f"Chưa có API key. Đặt {cfg['api_key_env']} trong file .env "
            "(copy từ .env.example) hoặc biến môi trường."
        )
    return GeminiBackend(
        api_key=api_key,
        model=cfg["model"],
        temperature=cfg["temperature"],
        max_output_tokens=cfg["max_output_tokens"],
    )


def _clean_args(args: Dict[str, Any]) -> Dict[str, Any]:
    """Bỏ tham số None để tool không nhận giá trị rỗng."""
    return {k: v for k, v in args.items() if v is not None}


def ask(
    question: str,
    backend: Optional[LLMBackend] = None,
    max_tool_rounds: Optional[int] = None,
) -> Dict[str, Any]:
    """Trả lời câu hỏi bằng tool calling.

    Args:
        question: Câu hỏi tiếng Việt của người dùng.
        backend: Backend LLM; mặc định tạo Gemini từ config.
        max_tool_rounds: Số vòng gọi tool tối đa; mặc định lấy từ config.

    Returns:
        dict gồm answer, model, tool_calls (trace), grounded, rounds.
    """
    text = (question or "").strip()
    if not text:
        raise ValueError("Câu hỏi rỗng")

    cfg = load_llm_config()
    backend = backend or build_backend()
    limit = int(max_tool_rounds if max_tool_rounds is not None else cfg["max_tool_rounds"])
    if limit < 1:
        raise ValueError("max_tool_rounds phải >= 1")

    contents = backend.build_contents(text)
    trace: List[Dict[str, Any]] = []
    answer: Optional[str] = None
    rounds = 0
    usage: Optional[Dict[str, Any]] = None

    for _ in range(limit + 1):
        turn = backend.send(contents)
        rounds += 1
        usage = turn.usage or usage

        if not turn.tool_calls:
            answer = (turn.text or "").strip()
            break

        results: List[Tuple[ToolCall, Dict[str, Any]]] = []
        for call in turn.tool_calls:
            args = _clean_args(call.arguments or {})
            result = tools.dispatch(call.name, args)
            trace.append(
                {
                    "tool": call.name,
                    "arguments": args,
                    "status": result.get("status", "error"),
                    **(
                        {"reason": result.get("reason")}
                        if result.get("status") != "ok" and result.get("reason")
                        else {}
                    ),
                }
            )
            results.append((call, result))
        backend.add_tool_results(contents, turn, results)
    else:  # pragma: no cover - chỉ xảy ra khi backend giả không kết thúc
        raise RuntimeError(
            f"Vượt quá {limit} vòng gọi tool mà model chưa trả lời. "
            "Kiểm tra lại câu hỏi hoặc tool."
        )

    if not answer:
        answer = tool_missing_message([])

    ok_count = sum(1 for item in trace if item["status"] == "ok")
    # Guardrail tầng code: mọi tool đều thất bại thì không cho model "chữa cháy".
    if trace and ok_count == 0:
        answer = tool_missing_message(
            [item["reason"] for item in trace if item.get("reason")]
        )

    return {
        "answer": answer,
        "model": backend.model,
        "tool_calls": trace,
        "grounded": ok_count > 0,
        "rounds": rounds,
        "usage": usage,
    }
