# Dự báo nhu cầu & tối ưu tồn kho (ML + TSFM + LLM)

Đồ án NCKH — nguyên mẫu hệ thống dự báo nhu cầu bán lẻ (M5 Walmart) và mô phỏng
chính sách tồn kho, kèm trợ lý LLM giải thích số liệu. Kết quả phục vụ nghiên
cứu, **không phải sản phẩm thương mại**.

## Thành phần

1. **Dự báo nhu cầu**: baseline (naive, seasonal naive), LightGBM, Time-Series
   Foundation Model (Chronos), đánh giá bằng backtesting rolling origin.
2. **Tối ưu tồn kho**: ROP, safety stock, lượng đặt hàng, mô phỏng ≥2 chính sách
   dưới cùng bộ giả định chi phí.
3. **Trợ lý LLM**: chỉ diễn giải số do backend tính qua tool calling; không tự
   tính, không bịa số.

## Dữ liệu

- Nguồn: [M5 Forecasting — Accuracy](https://www.kaggle.com/competitions/m5-forecasting-accuracy)
  (Walmart, Kaggle). Dữ liệu thô **không commit** vào repo.
- Phạm vi nghiên cứu: store `CA_1`, 60 SKU chọn theo quy tắc phân vị đều trong
  `configs/data_config.yaml`; danh sách ở `configs/selected_skus.csv`.
- Chi tiết nguồn, license, giới hạn: `data/DATA_CARD.md`.

Đặt các file CSV của M5 vào `data/raw/` trước khi chạy pipeline.

## Cài đặt

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
```

Nếu dùng Chronos/TimesFM, cài thêm theo `requirements-tsfm.txt` trong môi trường
riêng (`.venv-tsfm`) — xem `docs/MODELS.md`.

## Chạy nhanh

**Backend API (Phase 6):**

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m uvicorn src.api.main:app --reload --port 8000
```

Swagger: <http://127.0.0.1:8000/docs>. Chi tiết endpoint: `docs/API.md`.

**Frontend dashboard (Phase 7):**

```powershell
cd frontend
npm install
npm run dev
```

Mở <http://localhost:5173>. Frontend gọi API qua proxy `/api`; chi tiết:
`frontend/README.md`.

**Trợ lý LLM:** tạo `.env` từ `.env.example`, điền `GEMINI_API_KEY`, rồi khởi
động lại backend. Không commit `.env`. Chi tiết: `docs/LLM.md`.

**PostgreSQL (tuỳ chọn, cho demo):**

```powershell
docker compose up -d
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m src.db.ingest --drop
```

Đặt `DATA_SOURCE=postgres` trong `.env` để API đọc từ DB, hoặc `csv` để đọc file
(mặc định, dùng cho test offline). Chi tiết: `docs/DATABASE.md`.

**Demo An Nhiên Mart, báo cáo và slide:**

```bash
cd frontend-demo
npm ci
npm run build
```

Khởi động lại backend sau khi build. Mở <http://localhost:8000/demo/> hoặc
chọn **Cửa hàng demo** từ dashboard. Demo dùng bộ dữ liệu minh họa trong
`configs/demo_store.json`. Các tab nghiên cứu M5 của demo gọi API
`/demo/api/` và hiển thị kết quả thực nghiệm đã lưu, tách biệt với các giao
dịch trong cửa hàng. Có thể dùng `npm run dev` trong `frontend-demo/` và mở
<http://localhost:3000/demo/> khi phát triển.

Báo cáo và slide xem tại <http://localhost:8000/report> và
<http://localhost:8000/slides>. Mỗi trang có nút tải bản Word hoặc PowerPoint.

## Kiểm thử

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m pytest -q              # offline, bỏ test slow/llm/db
.\.venv\Scripts\python -m pytest -q -m llm       # cần GEMINI_API_KEY
.\.venv\Scripts\python -m pytest -q -m db        # cần Docker + đã ingest
```

Test bao gồm metrics, ROP/safety stock, simulator, API, guardrail chống bịa số
của trợ lý LLM, và so sánh số liệu PostgreSQL với file CSV.

## Cấu trúc

```text
configs/        giả định chi phí, lead time, horizon, seed, LLM
data/           raw/ (không commit), processed/, DATA_CARD.md
notebooks/      EDA và thử nghiệm
src/
  data/         load, clean, aggregate
  forecasting/  baselines, LightGBM, Chronos, backtest, metrics
  inventory/    policies, simulator, costs, sensitivity
  llm/          tools, prompts, assistant
  api/          FastAPI routers + schemas
  db/           PostgreSQL schema, ingest, lớp đọc thay thế CSV
  demo_api/     API cho An Nhiên Mart và tài liệu nghiên cứu
frontend/       React + TypeScript + Plotly dashboard
frontend-demo/  Demo An Nhiên Mart
results/        bảng/biểu đồ thực nghiệm kèm config
tests/          pytest
docs/           API, LLM, mô hình, chính sách tồn kho, UML
```

## Lưu ý nghiên cứu

- Chia dữ liệu theo thời gian, không random split; feature không dùng thông tin
  tương lai.
- Không dùng MAPE khi nhu cầu có ngày bằng 0; dùng MAE, RMSE, WAPE, MASE.
- Chi phí đặt hàng / lưu kho / thiếu hàng và service level trong
  `configs/assumptions.yaml` là **giả định tạm, chưa được nhóm duyệt**.
- Báo cáo chỉ nêu số đo thực tế kèm giả định, không kết luận sẵn mô hình nào
  "tốt hơn" hay "tiết kiệm Y%".

## Tài liệu

| File | Nội dung |
|---|---|
| `data/DATA_CARD.md` | Nguồn, license, phạm vi, quy tắc chọn SKU |
| `docs/MODELS.md` | Baseline, LightGBM, Chronos |
| `docs/backtest_protocol.md` | Quy trình backtesting, metric |
| `docs/INVENTORY_POLICIES.md` | Công thức ROP/SS, các chính sách |
| `docs/API.md` | Endpoint FastAPI |
| `docs/LLM.md` | Tool calling và guardrail |
| `docs/DATABASE.md` | PostgreSQL Docker, nạp dữ liệu, đổi nguồn đọc |
| `docs/UML_CLASS.md` | Sơ đồ lớp |
| `frontend/README.md` | Chạy và cấu trúc dashboard |
| `docs/BAO_CAO_NGHIEN_CUU_KHOA_HOC_UDA.md` | Báo cáo nghiên cứu ĐH Đông Á |
| `docs/SLIDE_THUYET_TRINH_UDA.md` | Slide thuyết trình |
