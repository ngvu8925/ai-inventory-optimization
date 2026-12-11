"""Lớp truy cập dữ liệu cho đồ án: PostgreSQL (Docker) hoặc file CSV/parquet.

Thiết kế: API vẫn gọi `src.api.services` như cũ. Biến môi trường
`DATA_SOURCE=csv|postgres` quyết định lớp nào được đọc. Mặc định `csv` để
test offline không cần Docker.
"""
