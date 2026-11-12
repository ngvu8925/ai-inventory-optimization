"""Đọc cấu hình LLM và nạp `.env` (không cần thư viện ngoài)."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict

import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[2]
LLM_CFG_PATH = PROJECT_ROOT / "configs" / "llm.yaml"
ENV_PATH = PROJECT_ROOT / ".env"


def load_env_file(path: Path = ENV_PATH) -> None:
    """Nạp KEY=VALUE từ .env vào os.environ nếu biến chưa tồn tại.

    Không ghi đè biến môi trường thật (ưu tiên biến hệ thống).
    """
    if not path.exists():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and value and key not in os.environ:
            os.environ[key] = value


@lru_cache(maxsize=1)
def load_llm_config(path: str | Path = LLM_CFG_PATH) -> Dict[str, Any]:
    cfg = yaml.safe_load(Path(path).read_text(encoding="utf-8")) or {}
    return {
        "provider": str(cfg.get("provider", "gemini")),
        "model": os.environ.get("GEMINI_MODEL", str(cfg.get("model", "gemini-3.5-flash-lite"))),
        "api_key_env": str(cfg.get("api_key_env", "GEMINI_API_KEY")),
        "temperature": float(cfg.get("temperature", 0.0)),
        "max_output_tokens": int(cfg.get("max_output_tokens", 2048)),
        "max_tool_rounds": int(cfg.get("max_tool_rounds", 6)),
        "require_tool_for_numbers": bool(cfg.get("require_tool_for_numbers", True)),
        "api_version": str(cfg.get("api_version", "v1beta")),
    }


def get_api_key(cfg: Dict[str, Any] | None = None) -> str | None:
    """Lấy API key từ biến môi trường (đã nạp .env). Trả None nếu chưa có."""
    load_env_file()
    cfg = cfg or load_llm_config()
    value = os.environ.get(cfg["api_key_env"], "").strip()
    if not value or value.startswith("dan_api_key"):
        return None
    return value
