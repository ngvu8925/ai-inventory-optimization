"""FastAPI Application Entrypoint cho Hệ thống Dự báo & Tối ưu Tồn kho."""

from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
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

DOCS_DIR = Path(__file__).resolve().parent.parent.parent / "docs"


@app.get("/health", tags=["Health"])
def health_check():
    """Kiểm tra tình trạng hoạt động của API server."""
    return {
        "status": "healthy",
        "service": "ai-inventory-optimization-api",
        "version": "1.0.0",
    }


@app.get("/slides", tags=["Reports & Slides"])
def view_presentation_slides():
    """Trình chiếu trực tuyến bộ 12 slide báo cáo NCKH (ĐH Đông Á) trên trình duyệt."""
    slide_file = DOCS_DIR / "Slide_Thuyet_Trinh_UDA.html"
    if not slide_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file slide HTML")
    return FileResponse(slide_file, media_type="text/html")


@app.get("/report", tags=["Reports & Slides"])
def view_full_academic_report():
    """Xem trực tuyến toàn văn Báo cáo NCKH (ĐH Đông Á) trên trình duyệt."""
    report_file = DOCS_DIR / "Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.html"
    if not report_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file báo cáo HTML")
    return FileResponse(report_file, media_type="text/html")


@app.get("/download/docx", tags=["Reports & Slides"])
def download_report_word():
    """Tải về file Báo cáo NCKH định dạng Microsoft Word (.docx)."""
    docx_file = DOCS_DIR / "Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.docx"
    if not docx_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file báo cáo Word")
    return FileResponse(
        docx_file,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        filename="Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.docx",
    )


@app.get("/download/pptx", tags=["Reports & Slides"])
def download_slides_powerpoint():
    """Tải về bộ Slide thuyết trình định dạng Microsoft PowerPoint (.pptx)."""
    pptx_file = DOCS_DIR / "Slide_Thuyet_Trinh_UDA.pptx"
    if not pptx_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file slide PowerPoint")
    return FileResponse(
        pptx_file,
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
        filename="Slide_Thuyet_Trinh_UDA.pptx",
    )


@app.get("/download/drawio", tags=["Reports & Slides"])
def download_drawio_diagram():
    """Tải về file nguồn Biểu đồ lớp chuẩn Draw.io (.drawio)."""
    drawio_file = DOCS_DIR / "assets" / "class_diagram.drawio"
    if not drawio_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file class_diagram.drawio")
    return FileResponse(
        drawio_file,
        media_type="application/xml",
        filename="class_diagram.drawio",
    )


# Mount thư mục assets của báo cáo để hiển thị hình ảnh trực tuyến
assets_dir = DOCS_DIR / "assets"
if assets_dir.exists():
    app.mount("/docs-assets", StaticFiles(directory=str(assets_dir)), name="docs_assets")


# Tích hợp phục vụ Frontend React (Single Page Application) nếu thư mục dist tồn tại
dist_dir = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if dist_dir.exists():
    app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="frontend")
