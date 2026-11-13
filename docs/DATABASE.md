# Database (PostgreSQL qua Docker)

Mục đích: thêm một lớp đọc dữ liệu bằng PostgreSQL cho phần demo, **không thay
đổi kết quả nghiên cứu**. Toàn bộ số liệu vẫn được tính từ Phase 3–5 và lưu sẵn;
DB chỉ là nơi đọc lại các bảng kết quả.

- Container: `cnpm_inventory_db` (image `postgres:18-alpine`)
- Cổng: `127.0.0.1:5433` → tránh đụng PostgreSQL cài sẵn trên Windows ở cổng 5432
- Database/user: `cnpm_inventory` / `cnpm`
- Volume: `cnpm_pgdata`

## 1. Chuẩn bị

Sao chép `.env.example` thành `.env` rồi điền mật khẩu mạnh:

```dotenv
POSTGRES_DB=cnpm_inventory
POSTGRES_USER=cnpm
POSTGRES_PASSWORD=<mat_khau_manh>
DATABASE_URL=postgresql+psycopg://cnpm:<mat_khau_manh>@127.0.0.1:5433/cnpm_inventory
DATA_SOURCE=csv
```

Không commit `.env`. Nếu mật khẩu có ký tự đặc biệt (`@`, `:`, `/`), phải
URL-encode trong `DATABASE_URL`.

## 2. Bật PostgreSQL

```powershell
docker compose up -d
docker compose ps
```

Chờ cột `STATUS` hiện `healthy` (khoảng 10–20 giây). Kiểm tra nhanh:

```powershell
docker exec cnpm_inventory_db psql -U cnpm -d cnpm_inventory -c "select version();"
```

## 3. Nạp dữ liệu

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m src.db.ingest --drop
```

Kết quả mong đợi:

| Bảng | Số dòng |
|---|---:|
| `daily_sales` | 116.460 |
| `forecast` | 152.880 (7 mô hình × 21.840) |
| `quantile_availability` | 5 |
| `forecast_error_sigma` | 3.900 |
| `simulation_summary` | 66 (22 chính sách × 3 kịch bản) |
| `simulation_by_zero_tier` | 198 |
| `model_metrics` | 7 |

`ingest` **idempotent**: chạy lại sẽ xóa sạch bảng rồi nạp lại, không bị trùng
khóa. `--drop` xóa và tạo lại bảng trước khi nạp.

## 4. Chuyển API sang đọc DB

Sửa `.env`:

```dotenv
DATA_SOURCE=postgres
```

Khởi động lại backend (nếu đang chạy `--reload`, uvicorn tự nạp lại):

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m uvicorn src.api.main:app --reload --port 8000
```

Mọi endpoint giữ nguyên. Kiểm tra số khớp với CSV:

```powershell
curl "http://127.0.0.1:8000/skus/FOODS_1_067/policy?policy=baseline&fold=0"
```

`rop` phải là `32.4174`, `order_qty` là `39.8462` — giống chế độ CSV.

Quay lại CSV: đặt `DATA_SOURCE=csv` và khởi động lại backend.

## 5. Test

```powershell
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m pytest -q        # mặc định bỏ test db
.\.venv\Scripts\python -m pytest -m db -q  # cần Docker + đã ingest
```

Test `db` tự skip nếu thiếu `DATABASE_URL`, không kết nối được PostgreSQL, hoặc
chưa nạp dữ liệu. Test so sánh trực tiếp DataFrame DB với file parquet/CSV và
kiểm tra ROP/Q qua hai nguồn.

## 6. Bảng và khóa chính

| Bảng | Khóa chính |
|---|---|
| `daily_sales` | `(item_id, d)` |
| `forecast` | `(model, item_id, fold, date)` |
| `quantile_availability` | `model` |
| `forecast_error_sigma` | `(model, fold, item_id)` |
| `simulation_summary` | `(scenario, model, policy)` |
| `simulation_by_zero_tier` | `(scenario, model, policy, zero_tier)` |
| `model_metrics` | `model` |
| `ingest_meta` | `key` |

Cột phân vị `q_0.1`/`q_0.9` được đổi thành `q_0_1`/`q_0_9` trong DB (tránh dấu
chấm trong tên cột); lớp `src/db/access.py` đổi lại khi đọc.

## 7. Dừng / xóa dữ liệu

```powershell
docker compose down       # dừng, giữ dữ liệu
docker compose down -v    # dừng và xóa volume (mất dữ liệu DB)
```

## 8. Xử lý sự cố

- **Container restart liên tục, log báo `PostgreSQL data in /var/lib/postgresql/data`**:
  volume cũ được tạo bởi cấu hình mount sai. Chạy `docker compose down -v` rồi
  `docker compose up -d`. File `docker-compose.yml` hiện mount
  `cnpm_pgdata:/var/lib/postgresql` (đúng cho postgres 18+).
- **Cổng 5433 bận**: đổi dòng `ports` trong `docker-compose.yml` và `DATABASE_URL`
  tương ứng, giữ nguyên cổng 5432 của PostgreSQL hệ thống.
- **`docker info` báo không kết nối được daemon**: mở Docker Desktop trước.
- **API báo thiếu `DATABASE_URL`**: kiểm tra `.env` nằm ở thư mục gốc repo.
