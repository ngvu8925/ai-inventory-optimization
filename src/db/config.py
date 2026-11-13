"""Cấu hình nguồn dữ liệu: `DATA_SOURCE` và `DATABASE_URL`.

Không hard-code mật khẩu. Mọi giá trị đọc từ biến môi trường hoặc file `.env`
(đã gitignore).
"""

from __future__ import annotations

import os

from src.config import load_env_file

VALID_SOURCES = ("csv", "postgres")
DEFAULT_SOURCE = "csv"


def data_source() -> str:
    """Trả về nguồn dữ liệu đang dùng: 'csv' hoặc 'postgres'."""
    load_env_file()
    value = os.environ.get("DATA_SOURCE", DEFAULT_SOURCE).strip().lower()
    if value not in VALID_SOURCES:
        raise ValueError(
            f"DATA_SOURCE không hợp lệ: '{value}'. Chọn một trong: {VALID_SOURCES}"
        )
    return value


def database_url() -> str:
    """Trả về DATABASE_URL; báo lỗi rõ nếu chưa cấu hình."""
    load_env_file()
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        raise RuntimeError(
            "Chưa có DATABASE_URL. Sao chép .env.example thành .env và điền "
            "DATABASE_URL (xem docs/DATABASE.md)."
        )
    return url
