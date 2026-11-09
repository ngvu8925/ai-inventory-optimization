# Hệ thống Dự báo Nhu cầu & Tối ưu Tồn kho Bán lẻ (ML + TSFM + LLM)

> **Đề tài Nghiên cứu Khoa học Sinh viên / Đồ án Chuyên ngành**  
> **Trường Đại học Đông Á — Khoa Công nghệ Thông tin**  
> **Nhóm thực hiện:** Nhóm ST23D  
> **Sinh viên:** Đặng Công Vũ — Mã sinh viên: 105135  
> **Đà Nẵng, Tháng 11/2026**

---

## 1. Giới thiệu Đề tài

Dự án nghiên cứu và phát triển hệ thống web nguyên mẫu hỗ trợ ra quyết định chuỗi cung ứng bán lẻ với 3 khối chức năng liên kết:
1. **Dự báo Nhu cầu (Forecasting):** So sánh công bằng qua 13 chu kỳ lăn (*13-fold rolling-origin backtest*, horizon 28 ngày) giữa Baselines (Naive, Seasonal Naive, Moving Average), Machine Learning đa biến (LightGBM với 25 đặc trưng) và Time-Series Foundation Model (Amazon Chronos Zero-shot).
2. **Tối ưu Tồn kho & Mô phỏng Chính sách (Inventory Optimization & Simulation):** Tính toán Điểm đặt hàng lại ($ROP$), Tồn kho an toàn ($SS$) và Lượng bổ sung ($Q$). Mô phỏng vận hành hàng ngày theo mô hình Lost Sales dưới 3 kịch bản: Chuẩn (*Normal*), Sốc nhu cầu (*Demand Spike*), và Giao trễ (*Lead Time Extended*).
3. **Trợ lý AI Copilot (LLM Assistant):** Tích hợp Google Gemini Function Calling với 5 công cụ backend (Tools). Tuân thủ nghiêm ngặt **Luật số 6**: *LLM không tự tính hay bịa số, mọi số liệu trả về đều được truy vấn từ backend đã kiểm chứng.*

---

## 2. Kết quả Thực nghiệm Nổi bật

### 2.1 Bảng xếp hạng Mô hình Dự báo (21,840 quan sát)

| Thứ hạng | Mô hình | WAPE (%) | MASE | MAE | RMSE | Bias | Điểm nổi bật |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 🥇 | **Chronos-Bolt** | **62.69%** | **0.785** | **1.534** | 4.743 | -0.563 | Foundation Model Zero-shot tốt nhất |
| 🥈 | **LightGBM** | **64.76%** | **0.918** | **1.585** | **4.506** | **-0.142** | Bias cân bằng nhất nhờ biến ngoại sinh (giá, SNAP) |
| 🥉 | **Moving Average** | 73.06% | 0.918 | 1.788 | 5.561 | -0.008 | Baseline tốt nhất |
| 4 | **Seasonal Naive** | 79.08% | 1.027 | 1.935 | 5.608 | -0.128 | Bắt tính mùa vụ tuần (lag-7) |
| 5 | **Naive** | 88.43% | 1.138 | 2.164 | 6.465 | +0.287 | Ngày cuối cùng trước origin |

### 2.2 Hiệu năng Vận hành Tồn kho (Kịch bản Chuẩn Normal)

| Chính sách Tồn kho | Mô hình Nguồn | Fill Rate Gộp (%) | Tỷ lệ Đứt hàng (%) | Chi phí Lưu kho ($) | Chi phí Đặt hàng ($) | Phạt Thiếu hàng ($) | Tổng Chi phí ($) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| *Oracle Reference* | *Nhu cầu thực* | *94.88%* | *2.93%* | *629.47* | *6,740.00* | *5,476.00* | *12,845.47* |
| **Baseline (91 ngày)** | Lịch sử | **93.07%** | 4.44% | 1,022.13 | 10,700.00 | 7,409.15 | **19,131.28** |
| **Point Forecast (Error $\sigma$)**| LightGBM | 91.05% | **4.39%** | **937.22** | 10,765.00 | 9,566.93 | 21,269.15 |
| **Point Forecast (Window $\sigma$)**| LightGBM | 91.16% | 4.38% | 952.84 | 10,655.00 | 9,449.02 | 21,056.86 |

---

## 3. Cấu trúc Dự án

```text
.
├── AGENTS.md                          # Bộ luật bất khả xâm phạm & lộ trình 16 tuần
├── README.md                          # Tài liệu hướng dẫn sử dụng & tổng quan đề tài
├── configs/
│   ├── assumptions.yaml               # Giả định chi phí (K, h, p), lead time, service level
│   ├── selected_skus.csv              # Danh mục 60 SKUs Walmart CA_1
│   └── demo_store.json                # Dữ liệu 12 mặt hàng Siêu thị An Nhiên Mart
├── docs/
│   ├── BAO_CAO_NGHIEN_CUU_KHOA_HOC_UDA.md # Báo cáo chi tiết NCKH chuẩn ĐH Đông Á
│   ├── Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.docx # Báo cáo Word định dạng chuẩn
│   ├── Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.html # Báo cáo Web HTML
│   ├── SLIDE_THUYET_TRINH_UDA.md      # Nội dung 12 slide thuyết trình bảo vệ
│   ├── Slide_Thuyet_Trinh_UDA.html    # Slide trình chiếu tương tác 16:9
│   ├── Slide_Thuyet_Trinh_UDA.pptx    # Slide PowerPoint Microsoft PPTX
│   └── INVENTORY_POLICIES.md          # Đặc tả chi tiết chính sách tồn kho
├── src/
│   ├── data/                          # Pipeline làm sạch và xử lý dữ liệu
│   ├── forecasting/                   # Baselines, LightGBM, Chronos, Backtest, Metrics
│   ├── inventory/                     # ROP/SS policies, Lost Sales simulator, Sensitivity
│   ├── llm/                           # Backend tools, Prompts, Assistant orchestrator
│   └── api/                           # FastAPI routers, Schemas, Data repository
├── frontend/                          # Giao diện ReactJS + Plotly Dashboard
├── results/                           # Toàn bộ kết quả thực nghiệm và biểu đồ CSV/PNG
└── tests/                             # Bộ kiểm thử tự động pytest (19/19 PASSED)
```

---

## 4. Hướng dẫn Khởi chạy Hệ thống

### 4.1 Cài đặt môi trường
Yêu cầu: Python 3.11+, Node.js 18+.

```bash
# Cài đặt thư viện Python
pip install -r requirements.txt

# Cài đặt thư viện Frontend
cd frontend && npm install && cd ..
```

### 4.2 Chạy bộ kiểm thử tự động (Unit Tests)
```bash
pytest tests/test_api.py tests/test_llm.py -v
```
*(Kết quả mong đợi: 19/19 tests PASSED)*

### 4.3 Khởi động Nền tảng Chính (FastAPI Backend + React Dashboard)
```bash
python3 -m uvicorn src.api.main:app --host 0.0.0.0 --port 8000
```
Truy cập:
* **Giao diện Quản trị Enterprise**: 👉 **http://localhost:8000**
* **Tài liệu API Swagger**: 👉 **http://localhost:8000/docs**

### 4.4 Khởi động Giao diện Siêu thị Mini An Nhiên Mart
```bash
cd frontend && npm run dev
```
Truy cập:
* **Demo Siêu thị An Nhiên Mart**: 👉 **http://localhost:4174** (hoặc http://localhost:3000)

---

## 5. Tài liệu Báo cáo & Slide Thuyết trình

Tất cả các tài liệu chuẩn theo quy định của Trường Đại học Đông Á đã được tạo sẵn trong thư mục `docs/`:
- **Báo cáo Khoa học (Word):** `docs/Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.docx`
- **Slide Thuyết trình (PowerPoint):** `docs/Slide_Thuyet_Trinh_UDA.pptx`
- **Slide Trình chiếu Trực tuyến (HTML 16:9):** `docs/Slide_Thuyet_Trinh_UDA.html`
- **Báo cáo Khoa học Trực quan (HTML):** `docs/Bao_Cao_Nghien_Cuu_Khoa_Hoc_UDA.html`
