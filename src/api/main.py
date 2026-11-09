"""FastAPI Application Entrypoint cho Hệ thống Dự báo & Tối ưu Tồn kho."""

from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from src.api.routers import chat, forecasting, inventory, skus

app = FastAPI(
    title="AI Inventory Optimization API",
    description="Hệ thống Backend cung cấp dữ liệu dự báo nhu cầu, tối ưu tồn kho và trợ lý LLM (Đề tài NCKH ĐH Đông Á)",
    version="1.0.0",
)

# Cấu hình CORS để phục vụ Frontend React kết nối
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Đăng ký các Router chức năng API
app.include_router(skus.router)
app.include_router(forecasting.router)
app.include_router(inventory.router)
app.include_router(chat.router)


@app.get("/health", tags=["Health"])
def health_check():
    """Kiểm tra tình trạng hoạt động của API server."""
    return {
        "status": "healthy",
        "service": "ai-inventory-optimization-api",
        "version": "1.0.0",
    }


# Tích hợp phục vụ Frontend React (Single Page Application) nếu thư mục dist tồn tại
dist_dir = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if dist_dir.exists():
    app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="frontend")
