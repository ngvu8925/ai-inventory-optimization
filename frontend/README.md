# Frontend — Dashboard dự báo & tồn kho (Phase 7)

Dashboard React + TypeScript + Plotly, đọc số liệu từ API FastAPI (Phase 6).
Trình duyệt **không tính lại** chỉ số nghiệp vụ; mọi con số đến từ backend.

## Yêu cầu

- Node.js 20+ (đã kiểm tra với Node 22)
- Backend API chạy ở `http://127.0.0.1:8000`

## Chạy dev

```powershell
# Cửa sổ 1 — backend
$env:PYTHONPATH='.'
.\.venv\Scripts\python -m uvicorn src.api.main:app --reload --port 8000

# Cửa sổ 2 — frontend
cd frontend
npm install
npm run dev
```

Mở <http://localhost:5173>.

Vite proxy `/api` → `http://127.0.0.1:8000` và bỏ tiền tố `/api`
(xem `vite.config.ts`), nên không cần bật CORS thêm cho dev.

## Build & preview

```powershell
npm run build      # tsc --noEmit + vite build -> dist/
npm run preview    # chạy thử bản build, cổng 4173 (cũng proxy /api)
```

Khi triển khai tách khỏi backend local, đặt biến môi trường lúc build:

```powershell
$env:VITE_API_BASE='http://127.0.0.1:8000'
npm run build
```

Khi đó cần thêm origin của frontend vào CORS trong `src/api/main.py`.

## Cấu trúc

```text
frontend/
├── index.html
├── vite.config.ts        # proxy /api, cổng dev 5173
├── tsconfig.json
└── src/
    ├── api.ts            # lớp gọi API (base /api hoặc VITE_API_BASE)
    ├── types.ts          # kiểu khớp schemas backend
    ├── format.ts         # định dạng số/ngày theo vi-VN
    ├── theme.ts          # màu biểu đồ, nhãn chính sách/kịch bản
    ├── hooks.ts          # hook tải dữ liệu async
    ├── components/
    │   ├── Plot.tsx      # bọc Plotly (bundle basic)
    │   └── ui.tsx        # Card, Stat, Pill, Callout, Loading, ErrorBox
    └── pages/
        ├── Overview.tsx    # tổng quan, xếp hạng chính sách, WAPE, giả định
        ├── SkuPage.tsx     # dự báo 28 ngày + ROP/SS/Q theo SKU
        ├── Simulation.tsx  # 3 kịch bản, đánh đổi chi phí–fill rate, zero-tier
        └── Assistant.tsx   # hỏi đáp LLM + tool trace
```

## Lưu ý

- Chi phí / service level hiển thị trên dashboard là **giả định tạm**, lấy từ
  `configs/assumptions.yaml`; chưa được nhóm duyệt.
- Trang Trợ lý LLM cần `GEMINI_API_KEY` trong `.env` ở thư mục gốc repo
  (xem `docs/LLM.md`). Không có key thì trang vẫn mở nhưng nút gửi bị khóa.
- Plotly bundle `basic` chỉ có bar + scatter; đừng dùng loại biểu đồ khác nếu
  không đổi bundle.
