# Biểu đồ lớp (UML) — tầng dự báo nhu cầu

Tài liệu này mô tả các **lớp thật** trong code (không phải lớp giả định). Toàn bộ
lớp nằm trong `src/forecasting/`.

> Các tầng `src/inventory/`, `src/data/`, `src/llm/`, `src/api/` hiện được viết
> theo **hàm/module**, chưa có lớp. Vì vậy biểu đồ lớp chỉ áp dụng cho tầng dự báo.

Biểu đồ được tách làm 2 phần để chữ to, dễ đọc khi chèn báo cáo:

- Phần A: baseline (Naive, Seasonal Naive, Moving Average).
- Phần B: ML và TSFM (LightGBM, Chronos-2, Chronos-Bolt).

---

## 1. Phần A — Các mô hình baseline

![Biểu đồ lớp phần A - baseline](uml_class_baselines.png)

Ảnh PNG: `docs/uml_class_baselines.png`.

```mermaid
classDiagram
    direction LR

    class ForecastModel {
        <<abstract>>
        +str name
        +fit(history_df)
        +predict(horizon, ...)
        +__repr__()
    }

    class NaiveModel {
        -Dict last_values_
        -Dict last_dates_
        +fit(history_df)
        +predict()
    }

    class SeasonalNaiveModel {
        -int season_length
        -Dict last_seasons_
        -Dict last_dates_
        +fit(history_df)
        +predict()
    }

    class MovingAverageModel {
        -int window
        -Dict means_
        -Dict last_dates_
        +fit(history_df)
        +predict()
    }

    ForecastModel <|-- NaiveModel
    ForecastModel <|-- SeasonalNaiveModel
    ForecastModel <|-- MovingAverageModel
```

---

## 2. Phần B — ML và TSFM

![Biểu đồ lớp phần B - ML và TSFM](uml_class_ml_tsfm.png)

Ảnh PNG: `docs/uml_class_ml_tsfm.png`.

```mermaid
classDiagram
    direction LR

    class ForecastModel {
        <<abstract>>
        +str name
        +fit(history_df)
        +predict(horizon, ...)
        +__repr__()
    }

    class LightGBMModel {
        -Dict lgbm_params
        -List train_origins
        -int horizon
        -Booster model_
        +fit(history_df)
        +predict()
        +get_feature_importance()
    }

    class ChronosModelP4["ChronosModel (chronos_model.py)"] {
        -str variant
        -str model_id
        -int context_length
        -str device
        -int seed
        +fit(history_df)
        +predict()
    }

    class ChronosModelLegacy["ChronosModel (tsfm_model.py)"] {
        -str model_id
        -int num_samples
        -int context_length
        +fit(history_df)
        +predict()
    }

    ForecastModel <|-- LightGBMModel
    ForecastModel <|-- ChronosModelP4
    ForecastModel <|-- ChronosModelLegacy
```

---

## 3. Ghi chú đọc biểu đồ

- `ForecastModel`: interface chung; mọi mô hình phải triển khai `fit()` và
  `predict()`. `predict()` nhận `horizon`, `future_df`, `future_context_df`
  (tuỳ chọn) và trả về đúng `['date', 'item_id', 'forecast']`.
- `ChronosModel` (`chronos_model.py`): bản hiện hành, 3 biến thể
  `chronos2_history`, `chronos2_covariates`, `chronos_bolt`; zero-shot, xuất
  q0.1/q0.5/q0.9/q0.95.
- `ChronosModel` (`tsfm_model.py`): bản Chronos-T5 cũ, chỉ còn dùng trong
  `test_chronos.py` và `run_chronos_backtest.py`.
- Thuộc tính có hậu tố `_` (`means_`, `model_`, …) là trạng thái học được trong
  `fit()` — quy ước kiểu scikit-learn.

---

## 4. Đối chiếu lớp với file

| Lớp | File | Vai trò | Ai dùng |
|---|---|---|---|
| `ForecastModel` (abstract) | `src/forecasting/base.py` | Giao diện chung `fit()` / `predict()` | Tất cả mô hình + `backtest.py` |
| `NaiveModel` | `src/forecasting/baselines.py` | Baseline: lặp giá trị ngày cuối | `backtest.py`, `run_simulation.py` |
| `SeasonalNaiveModel` | `src/forecasting/baselines.py` | Baseline: lặp chu kỳ 7 ngày | `backtest.py` |
| `MovingAverageModel` | `src/forecasting/baselines.py` | Baseline: trung bình 28 ngày | `backtest.py`, Phase 5 |
| `LightGBMModel` | `src/forecasting/ml_model.py` | ML direct multi-step (Poisson/Tweedie) | `run_lgbm_backtest.py` |
| `ChronosModel` (mới) | `src/forecasting/chronos_model.py` | TSFM zero-shot, 3 biến thể | `run_chronos.py`, `test_chronos_slow.py` |
| `ChronosModel` (cũ) | `src/forecasting/tsfm_model.py` | TSFM zero-shot bản Chronos-T5 | `run_chronos_backtest.py`, `test_chronos.py` |

---

## 5. Quan hệ

- **Kế thừa (generalization)**: 6 lớp con → `ForecastModel`.
- **Không có composition/aggregation** giữa các lớp mô hình: mỗi mô hình độc lập,
  nhận `DataFrame` qua tham số `fit()` / `predict()`.
- **Phụ thuộc (dependency)**:
  - `LightGBMModel` → `src/forecasting/features.py` (build feature, `FEATURE_COLS`).
  - `ChronosModel` (cả hai) → thư viện `chronos` (pipeline pretrained).
  - `backtest.py` → `ForecastModel`, các baseline và `metrics.py`.

---

## 6. Xuất lại ảnh

Nguồn Mermaid nằm ngay trong file này. Để xuất PNG:

1. Mở file bằng VS Code (Markdown Preview Mermaid Support) rồi chụp/export, hoặc
2. Dán từng khối ```mermaid``` vào <https://mermaid.live> và tải PNG/SVG.

Bản gộp 1 ảnh cũ vẫn còn ở `docs/uml_class.png` (không dùng trong tài liệu này).
