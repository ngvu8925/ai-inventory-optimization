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

import re
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

from src.llm import tools
from src.llm.config import get_api_key, load_llm_config
from src.llm.prompts import NUDGE_PROMPT, SYSTEM_PROMPT, tool_missing_message

# Câu hỏi có khả năng cần số liệu → bắt buộc phải gọi tool.
_DATA_INTENT = re.compile(
    r"(rop|safety|tồn kho|ton kho|stock|fill\s*rate|dự báo|du bao|forecast|"
    r"chi phí|chi phi|wape|mase|mae|rmse|bias|đặt hàng|dat hang|"
    r"order\s*qty|fold|[A-Za-z]+_\d+_\d+)",
    re.IGNORECASE,
)


def _looks_like_data_question(text: str) -> bool:
    return bool(_DATA_INTENT.search(text))


class LLMNotConfigured(RuntimeError):
    """Chưa có API key hoặc chưa cài SDK."""


class LLMUpstreamError(RuntimeError):
    """Provider LLM trả lỗi (quota, quá tải, mạng...)."""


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

    def add_nudge(self, contents: List[Any], turn: Turn) -> None:
        """Nhắc model gọi tool khi nó trả lời chay cho câu hỏi cần số liệu."""
        raise NotImplementedError


class GeminiBackend(LLMBackend):
    """Backend Gemini dùng `google-genai` với tool calling thủ công."""

    def __init__(
        self,
        api_key: str,
        model: str,
        temperature: float = 0.0,
        max_output_tokens: int = 2048,
        api_version: str = "v1beta",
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
        # Function calling chỉ có trên v1beta (SDK 3.x mặc định v1).
        # Free tier hay gặp 429/503 → để SDK tự retry có backoff.
        self._client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                api_version=api_version,
                retry_options=types.HttpRetryOptions(
                    attempts=4,
                    initial_delay=1.0,
                    max_delay=8.0,
                    exp_base=2.0,
                    jitter=1.0,
                    http_status_codes=[429, 500, 502, 503, 504],
                ),
            ),
        )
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

        raw = None
        candidates = getattr(response, "candidates", None) or []
        if candidates:
            raw = getattr(candidates[0], "content", None)

        # Tự ghép text từ parts để tránh warning của SDK khi response có
        # lẫn function_call parts.
        text_chunks: List[str] = []
        for part in getattr(raw, "parts", None) or []:
            chunk = getattr(part, "text", None)
            if chunk:
                text_chunks.append(chunk)
        text = "".join(text_chunks).strip() or None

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

    def add_nudge(self, contents: List[Any], turn: Turn) -> None:
        if turn.raw is not None:
            contents.append(turn.raw)
        contents.append(
            self._types.Content(
                role="user",
                parts=[self._types.Part.from_text(text=NUDGE_PROMPT)],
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
        api_version=cfg["api_version"],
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
    nudged = False

    for _ in range(limit + 1):
        try:
            turn = backend.send(contents)
        except Exception as exc:
            if type(exc).__module__.startswith("google.genai"):
                raise LLMUpstreamError(
                    f"Lỗi gọi Gemini ({type(exc).__name__}): {exc}"
                ) from exc
            raise
        rounds += 1
        usage = turn.usage or usage

        if not turn.tool_calls:
            if (
                not nudged
                and not trace
                and cfg["require_tool_for_numbers"]
                and _looks_like_data_question(text)
            ):
                nudged = True
                backend.add_nudge(contents, turn)
                continue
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
