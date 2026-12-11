# API Phase 6 — Dự báo & Tồn kho

API đọc kết quả Phase 3–5, **không tự tính số riêng**. Mọi endpoint trả về số
lấy từ `results/` hoặc tính lại bằng chính hàm trong `src/forecasting`,
`src/inventory`.

Nguồn đọc cấu hình bằng `DATA_SOURCE` trong `.env`:

- `csv` (mặc định): đọc trực tiếp parquet/CSV trong repo, không cần Docker.
- `postgres`: đọc từ PostgreSQL (Docker). Xem `docs/DATABASE.md`.

Endpoint và số trả về giống nhau ở cả hai nguồn.

## Chạy

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m uvicorn src.api.main:app --reload --port 8000
```

- Swagger: <http://127.0.0.1:8000/docs>
- Health: <http://127.0.0.1:8000/health>

## Endpoint

| Method | Path | Mô tả |
|---|---|---|
| GET | `/health` | Kiểm tra service |
| GET | `/skus?q=` | Danh sách 60 SKU + `zero_tier` |
| GET | `/skus/{item_id}` | Thống kê mô tả SKU |
| GET | `/skus/{item_id}/forecast?model=&fold=` | Dự báo 28 ngày (+ phân vị nếu có) |
| GET | `/skus/{item_id}/policy?policy=&fold=&model=` | ROP / SS / Q của một chính sách |
| GET | `/simulation/scenarios` | 3 kịch bản mô phỏng |
| GET | `/simulation/summary?scenario=` | Bảng 22 chính sách |
| GET | `/simulation/compare?scenario=` | Xếp hạng theo `cost_total`, tách Oracle |
| GET | `/simulation/by-zero-tier?scenario=` | Tách theo smooth/medium/intermittent |
| GET | `/models/metrics` | WAPE/MASE/MAE/RMSE toàn bộ mô hình |
| GET | `/config/assumptions` | Giả định chi phí/vận hành (đánh dấu tạm) |
| GET | `/assistant/status` | Đã cấu hình API key LLM chưa |
| POST | `/assistant/ask` | Trợ lý LLM trả lời bằng tool calling |

`POST /assistant/ask` body: `{"question": "...", "max_tool_rounds": 6}` (trường
thứ hai tùy chọn). Xem `docs/LLM.md`.

### Giá trị hợp lệ

- `model`: `Naive`, `SeasonalNaive`, `MovingAverage`, `LightGBM`,
  `Chronos2_History`, `Chronos2_Covariates`, `Chronos_Bolt`.
- `policy`: `baseline`, `baseline_full_history`, `point_forecast`,
  `point_forecast_window_sigma`, `point_forecast_error_sigma`,
  `quantile_forecast`, `quantile_forecast_history_sigma`.
- `fold`: 0–12 (origin `d_1577 + 28×fold`).
- `scenario`: `normal`, `demand_spike`, `lead_time_extended`.

## Quy ước lỗi

| HTTP | Khi nào |
|---:|---|
| 404 | Không có SKU / không có dòng dự báo cho tổ hợp yêu cầu |
| 422 | Tham số sai (model/policy/fold/scenario) hoặc chính sách không khả dụng |
| 503 | Thiếu file kết quả (chưa chạy pipeline) |

Ví dụ chính sách quantile của `Chronos_Bolt` trả **422** kèm lý do
“q_0.95 là bản sao của q_0.9”, đúng như kết luận ở Phase 5.

## Test

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m pytest tests/test_api.py -q
```

`tests/test_api.py` so số API với `simulation_detail_normal.csv` cho ROP và Q,
nên nếu API lệch khỏi kết quả mô phỏng thì test fail.

## Frontend (Phase 7)

Dashboard React đọc trực tiếp các endpoint trên. Chạy dev:

```powershell
cd frontend
npm install
npm run dev   # http://localhost:5173, proxy /api -> 127.0.0.1:8000
```

Chi tiết cấu trúc, build và biến `VITE_API_BASE`: xem `frontend/README.md`.

## Chưa có trong phase này

- Lịch sử hội thoại cho trợ lý LLM (mỗi câu hỏi độc lập).
- Xác thực / phân quyền cho API và dashboard.
