"""Router tiếp nhận yêu cầu trò chuyện với Trợ lý LLM."""

from fastapi import APIRouter
from src.demo_api.schemas import ChatRequest, ChatResponse
from src.demo_api.assistant import assistant

router = APIRouter(prefix="/api/chat", tags=["LLM Assistant"])


@router.post("", response_model=ChatResponse)
def chat_with_assistant(req: ChatRequest):
    """Gửi câu hỏi tới Trợ lý LLM để nhận giải thích tự nhiên kèm số liệu xác thực từ backend."""
    return assistant.chat(
        message=req.message,
        history=req.history,
        temperature=req.temperature or 0.2,
    )
