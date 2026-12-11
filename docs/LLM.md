# Trợ lý LLM (Phase 6)

Trợ lý giải thích số liệu dự báo / tồn kho bằng tiếng Việt. **LLM không tự
tính toán**: mọi con số đi qua tool calling xuống `src/api/services.py`, tức là
đúng bằng số đã dùng ở Phase 3–5.

## Kiến trúc

```text
Người dùng
   |  POST /assistant/ask  {question}
   v
src/api/main.py  ──>  src/llm/assistant.py  (vòng lặp tool calling)
                          |         ^
                          v         | kết quả tool (JSON)
                   src/llm/tools.py (8 tool)
                          |
                          v
                   src/api/services.py  ──>  results/ + data/processed/
```

- `src/llm/config.py`: đọc `configs/llm.yaml` + nạp `.env`.
- `src/llm/prompts.py`: prompt hệ thống + câu trả lời "không có dữ liệu".
- `src/llm/tools.py`: khai báo tool + dispatcher, trả envelope
  `{status: ok | no_data | invalid_argument | error}`.
- `src/llm/assistant.py`: backend Gemini (`google-genai`) và vòng lặp thủ công.

## Tool hiện có

| Tool | Nội dung |
|---|---|
| `list_skus` | 60 SKU + zero_tier, lọc theo `query` |
| `get_sku_profile` | thống kê mô tả một SKU |
| `get_forecast_summary` | tổng/trung bình/min/max dự báo 28 ngày + vài ngày đầu |
| `get_policy_params` | d_bar, sigma_d, SS, ROP, Q của SKU/fold/chính sách |
| `compare_policies` | xếp hạng theo `cost_total`, kèm Baseline và Oracle |
| `get_zero_tier_breakdown` | kết quả theo smooth/medium/intermittent |
| `get_model_metrics` | WAPE/MASE/MAE/RMSE của 7 mô hình |
| `get_assumptions` | giả định chi phí/lead time/service level (đánh dấu tạm) |

Thêm tool mới: khai báo trong `TOOL_DECLARATIONS` **và** đăng ký ở
`TOOL_REGISTRY`; test `test_every_declared_tool_has_implementation` sẽ bắt nếu
thiếu một trong hai.

## Guardrail chống bịa số

1. Prompt cấm tự tính, cấm đoán khi tool trả lỗi.
2. Tầng code: nếu **tất cả** tool gọi trong một câu hỏi đều `status != "ok"`,
   câu trả lời bị thay bằng câu cố định "Không có dữ liệu để trả lời…", kể cả
   khi model cố viết số. Test: `test_guardrail_replaces_invented_numbers_when_all_tools_fail`.
3. Response có trường `grounded` (True nếu có ít nhất một tool trả `ok`) và
   `tool_calls` (trace đầy đủ: tên tool, tham số, status, lý do lỗi) để kiểm
   chứng lại.
4. Không kết luận "mô hình tốt hơn" / "tiết kiệm Y%" — chỉ mô tả số đo.

## Cấu hình

`configs/llm.yaml`:

```yaml
provider: gemini
model: gemini-3.5-flash-lite   # đổi bằng biến môi trường GEMINI_MODEL nếu cần
api_key_env: GEMINI_API_KEY
temperature: 0.0
max_output_tokens: 2048
max_tool_rounds: 6
api_version: v1beta   # function calling chưa bật trên v1
```

Đổi model tạm thời không cần sửa file:

```powershell
$env:GEMINI_MODEL='gemini-2.5-flash'   # hoặc gemini-3.8-flash
```

API key **không** lưu trong repo. Tạo file `.env` ở gốc repo:

```powershell
Copy-Item .env.example .env
# rồi mở .env, thay dòng GEMINI_API_KEY=... bằng key thật
```

`.env` đã nằm trong `.gitignore`. Biến môi trường thật được ưu tiên hơn `.env`.

Kiểm tra:

```powershell
$env:PYTHONPATH='.'
.\\.venv\\Scripts\\python -m uvicorn src.api.main:app --reload --port 8000
# GET http://127.0.0.1:8000/assistant/status  -> configured: true/false
```

## Gọi thử

```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/assistant/ask `
  -ContentType 'application/json' `
  -Body '{"question": "ROP và Q của FOODS_1_067 với chính sách baseline ở fold 0 là bao nhiêu?"}'
```

Response:

```json
{
  "answer": "...",
  "model": "gemini-2.5-flash",
  "tool_calls": [
    {"tool": "get_policy_params", "arguments": {"item_id": "FOODS_1_067", "policy": "baseline", "fold": 0}, "status": "ok"}
  ],
  "grounded": true,
  "rounds": 2,
  "usage": {"prompt_tokens": 0, "output_tokens": 0, "total_tokens": 0}
}
```

## Test

```powershell
# Test offline (mặc định, không cần key): 20 test cho tools + vòng lặp assistant
.\\.venv\\Scripts\\python -m pytest tests/test_llm_tools.py tests/test_assistant.py -q

# Test với Gemini thật (tốn quota free tier)
.\\.venv\\Scripts\\python -m pytest tests/test_llm_live.py -q -m llm
```

- `tests/test_llm_tools.py`: tool trả đúng số trong `simulation_detail_normal.csv`,
  đúng lỗi khi thiếu dữ liệu / tham số sai.
- `tests/test_assistant.py`: dùng backend giả, kiểm tra số trong câu trả lời
  khớp tool, guardrail "không có dữ liệu", giới hạn số vòng, endpoint API.
- `tests/test_llm_live.py`: chỉ chạy khi có key; kiểm tra câu trả lời thật chứa
  đúng ROP/Q backend (sai số tương đối 0.5%) và SKU không tồn tại → "không có dữ liệu".

`pytest.ini` mặc định loại `slow` và `llm` khỏi lần chạy thường.

## Giới hạn đã biết

- Free tier Gemini có giới hạn request/phút; vòng lặp tối đa 6 lượt tool.
  Backend tự retry 4 lần (backoff) khi gặp 429/500/502/503/504.
- SDK `google-genai` 3.x mặc định gọi API `v1`, nhưng function calling chỉ bật
  trên `v1beta` — đã cấu hình `api_version: v1beta` trong `configs/llm.yaml`.
- Prototype đọc CSV/parquet trực tiếp, chưa có database.
- Chưa có lịch sử hội thoại (mỗi câu hỏi độc lập).
- `temperature = 0` để ổn định, nhưng LLM vẫn có thể diễn đạt số khác định dạng
  (ví dụ `32,4174`); test live so theo sai số tương đối, không so chuỗi.
