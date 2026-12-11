"""Endpoints dùng cho demo An Nhiên Mart và tài liệu nghiên cứu."""

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from src.config import PROJECT_ROOT
from src.demo_api.routers import chat, forecasting, inventory, skus

router = APIRouter()
router.include_router(skus.router, prefix="/demo")
router.include_router(forecasting.router, prefix="/demo")
router.include_router(inventory.router, prefix="/demo")
router.include_router(chat.router, prefix="/demo")

DOCS_DIR = PROJECT_ROOT / "docs"


@router.get("/demo/health", tags=["Health"])
def health_check():
    """Kiểm tra tình trạng hoạt động của API server."""
    return {
        "status": "healthy",
        "service": "ai-inventory-optimization-api",
        "version": "1.0.0",
    }


@router.get("/slides", tags=["Reports & Slides"])
def view_presentation_slides():
    """Trình chiếu trực tuyến bộ 12 slide báo cáo NCKH (ĐH Đông Á) trên trình duyệt."""
    slide_file = DOCS_DIR / "Slide_Thuyet_Trinh_UDA.html"
    if not slide_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file slide HTML")
    return FileResponse(slide_file, media_type="text/html")


@router.get("/report", tags=["Reports & Slides"])
def view_full_academic_report():
    """Xem trực tuyến toàn văn Báo cáo NCKH (ĐH Đông Á) trên trình duyệt."""
    report_file = DOCS_DIR / "Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.html"
    if not report_file.exists():
        raise HTTPException(status_code=404, detail="Không tìm thấy file báo cáo HTML")
    return FileResponse(report_file, media_type="text/html")


@router.get("/download/docx", tags=["Reports & Slides"])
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


@router.get("/download/pptx", tags=["Reports & Slides"])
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


@router.get("/download/drawio", tags=["Reports & Slides"])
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
