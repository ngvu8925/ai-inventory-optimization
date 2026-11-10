# BỘ GIÁO DỤC VÀ ĐÀO TẠO
## TRƯỜNG ĐẠI HỌC ĐÔNG Á — KHOA CÔNG NGHỆ THÔNG TIN

---

# BÁO CÁO NGHIÊN CỨU KHOA HỌC / ĐỒ ÁN CHUYÊN NGÀNH
## ĐỀ TÀI: XÂY DỰNG HỆ THỐNG DỰ BÁO NHU CẦU & TỐI ƯU TỒN KHO BÁN LẺ ỨNG DỤNG MACHINE LEARNING (LIGHTGBM), TIME-SERIES FOUNDATION MODEL (AMAZON CHRONOS) VÀ TRỢ LÝ LLM (AI COPILOT)

* **Học phần:** Nghiên cứu Khoa học Sinh viên / Đồ án Chuyên ngành Khoa học Dữ liệu & AI
* **Nhóm thực hiện:** Nhóm ST23D
* **Sinh viên thực hiện:** Đặng Công Vũ — Mã sinh viên: 105135
* **Lớp:** ST23D — Khoa Công nghệ Thông tin
* **Đơn vị đào tạo:** Trường Đại học Đông Á, Đà Nẵng
* **Thời gian hoàn thành:** Tháng 11/2026

---

## TÓM TẮT ĐỀ TÀI (ABSTRACT)

Trong lĩnh vực bán lẻ và quản trị chuỗi cung ứng hiện đại, bài toán cân đối giữa chi phí lưu kho (*holding cost*) và nguy cơ đứt gãy nguồn cung (*stockout cost / lost sales*) luôn là thách thức cốt lõi. Sự thiếu hụt các công cụ dự báo chính xác dẫn tới "hiệu ứng roi da" (*Bullwhip Effect*), khiến lượng hàng tồn kho dự trữ hoặc quá cao gây ứ đọng vốn, hoặc quá thấp dẫn đến mất doanh thu và giảm mức độ hài lòng của khách hàng.

Đề tài này tập trung nghiên cứu, thiết kế và hiện thực hóa một hệ thống toàn diện gồm 3 khối chức năng độc lập nhưng liên kết chặt chẽ:
1. **Khối Dự báo Nhu cầu (Demand Forecasting):** Đánh giá công bằng trên tập dữ liệu Walmart M5 (60 SKU thuộc siêu thị California `CA_1`) và bộ dữ liệu thực tế siêu thị mini An Nhiên Mart qua quy trình kiểm thử lăn 13 chu kỳ (*13-fold rolling-origin backtest*, horizon 28 ngày) không rò rỉ dữ liệu. Đề tài so sánh giữa các mô hình truyền thống (Naive, Seasonal Naive, Moving Average), mô hình học máy dạng cây gradient boosting (LightGBM với 25 đặc trưng ngoại sinh) và mô hình chuỗi thời gian nền tảng (Time-Series Foundation Model: Amazon Chronos Zero-shot).
2. **Khối Tối ưu Tồn kho & Mô phỏng Chính sách (Inventory Optimization & Simulation):** Xây dựng thuật toán tính toán Điểm đặt hàng lại (ROP), Tồn kho an toàn (SS) và Lượng bổ sung (Q). Mô phỏng vận hành chuỗi cung ứng hàng ngày theo mô hình Lost Sales dưới 3 kịch bản vận hành: Chuẩn (*Normal*), Sốc nhu cầu (*Demand Spike*), và Chậm giao hàng (*Lead Time Extended*), phân tích ma trận độ nhạy chi phí lưu kho và chi phí thiếu hàng.
3. **Khối Trợ lý AI & Giao diện Dashboard (LLM Copilot & Web Dashboard):** Tích hợp mô hình ngôn ngữ lớn (Google Gemini) qua cơ chế Gọi hàm nội bộ (*Function Calling / Backend Tool Calling*) theo nguyên tắc nghiêm ngặt: LLM tuyệt đối không tự tính hoặc bịa số, mọi số liệu trả về đều được truy vấn từ backend có kiểm chứng. Giao diện quản trị hiện đại phát triển trên nền tảng ReactJS và biểu đồ tương tác Plotly.

---

## MỤC LỤC TỔNG QUÁT

* **CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI & CƠ SỞ KHOA HỌC**
* **CHƯƠNG 2: DỮ LIỆU THỰC NGHIỆM & PHÂN TÍCH KHÁM PHÁ (EDA)**
* **CHƯƠNG 3: MÔ HÌNH HÓA DỰ BÁO NHU CẦU BÁN LẺ**
* **CHƯƠNG 4: MÔ-ĐUN TỐI ƯU TỒN KHO & MÔ PHỎNG VẬN HÀNH**
* **CHƯƠNG 5: TRỢ LÝ AI COPILOT & KIẾN TRÚC TOOL CALLING KHÔNG ẢO GIÁC**
* **CHƯƠNG 6: THIẾT KẾ KIẾN TRÚC HỆ THỐNG & GIAO DIỆN DASHBOARD**
* **CHƯƠNG 7: KẾT QUẢ ĐẠT ĐƯỢC, HẠN CHẾ & HƯỚNG PHÁT TRIỂN**
* **TÀI LIỆU THAM KHẢO & PHỤ LỤC**

---

# CHƯƠNG 1: TỔNG QUAN ĐỀ TÀI & CƠ SỞ KHOA HỌC

### 1.1 Tính cấp thiết của đề tài
Trong môi trường bán lẻ chuỗi và siêu thị mini (như mô hình An Nhiên Mart), dữ liệu tiêu thụ hàng ngày thể hiện tính chất phi tuyến, chịu ảnh hưởng mạnh bởi tính mùa vụ ngày trong tuần (*Day-of-Week*), lịch trả lương/trợ cấp chính phủ, các đợt khuyến mãi và biến động giá niêm yết. Hơn thế nữa, một tỷ lệ lớn các mặt hàng bán lẻ thuộc nhóm nhu cầu gián đoạn (*intermittent / zero-demand*), tức là có rất nhiều ngày không phát sinh lượt mua nào, gây khó khăn nghiêm trọng cho các thuật toán thống kê truyền thống như ARIMA hay San bằng mũ (Exponential Smoothing).

Để giải quyết triệt để, hệ thống cần một cơ chế dự báo probabilistic đa tầng, từ đó chuyển tiếp số đo dự báo nhu cầu thành các quyết định đặt hàng cụ thể: Khi nào cần đặt hàng? Cần đặt bao nhiêu đơn vị? Và cần chuẩn bị bao nhiêu hàng đệm an toàn?

### 1.2 Mục tiêu nghiên cứu
1. **Xây dựng quy trình thực nghiệm dự báo chuẩn khoa học:** Đảm bảo tính tái lập (*reproducible*), cố định ngẫu nhiên (*random seed*), phân chia dữ liệu nghiêm ngặt theo thời gian (train < val < test) và tuyệt đối không rò rỉ dữ liệu tương lai (*lookahead leakage*).
2. **Khảo sát hiệu năng của Time-Series Foundation Model:** Thử nghiệm mô hình Amazon Chronos ở chế độ Zero-shot (không fine-tune) đối chiếu trực tiếp với LightGBM được tối ưu siêu tham số và các baseline cổ điển.
3. **Mô phỏng vận hành tồn kho đa kịch bản:** Đánh giá tính bền vững của các chính sách tồn kho (dựa trên trung bình lịch sử, dự báo điểm và phân vị dự báo) khi đối mặt với các cú sốc cung - cầu.
4. **Trợ lý AI hỗ trợ ra quyết định kinh doanh:** Đóng gói thành hệ thống web trực quan với trợ lý LLM có khả năng đàm thoại tự nhiên, hỗ trợ chủ cửa hàng phân tích số liệu mà không bị ảo giác số liệu (*hallucination*).

---

# CHƯƠNG 2: DỮ LIỆU THỰC NGHIỆM & PHÂN TÍCH KHÁM PHÁ (EDA)

### 2.1 Bộ dữ liệu chuẩn quốc tế Walmart M5
Nghiên cứu sử dụng tập dữ liệu cuộc thi dự báo M5 Forecasting (Walmart) nổi tiếng:
* **Phạm vi cửa hàng:** Cửa hàng `CA_1` tại bang California, dải thời gian từ ngày $d_1$ đến $d_{1941}$.
* **Quy mô tập mẫu:** 60 SKUs đại diện được chọn lọc phân tầng qua 3 ngành hàng:
  - `FOODS` (Thực phẩm): 28 SKUs (từ bán nhanh tươi sống đến thực phẩm khô).
  - `HOBBIES` (Sở thích/Giải trí): 14 SKUs (nhu cầu phân tán, chu kỳ dài).
  - `HOUSEHOLD` (Gia dụng/Hóa mỹ phẩm): 18 SKUs (nhu cầu vừa phải, tính định kỳ).
* **Phân tầng theo tỷ lệ doanh số 0 (Zero-Sales Tiers):**
  - Nhóm `smooth` (bán đều, < 20% ngày 0): Thường là thực phẩm thiết yếu.
  - Nhóm `medium` (bán trung bình, 20% - 60% ngày 0).
  - Nhóm `intermittent` (bán ngắt quãng, > 60% ngày 0): Hàng gia dụng hoặc phụ kiện.

### 2.2 Bộ dữ liệu mô phỏng Siêu thị Mini An Nhiên Mart
Để minh chứng khả năng triển khai thực tế trên quy mô bán lẻ địa phương, hệ thống tích hợp bộ dữ liệu mẫu cấu trúc tại `configs/demo_store.json`:
* **Đơn vị bán lẻ:** Siêu thị mini An Nhiên Mart (Chi nhánh CN-01).
* **Danh mục:** 12 mặt hàng tiêu biểu (Gạo ST25, Sữa tươi tiệt trùng, Mì tôm, Dầu ăn, Nước mắm, Trứng gà, v.v.).
* **Dữ liệu giao dịch:** 14 ngày bán hàng và nhập kho liên tục từ 27/10/2026 đến 09/11/2026.
* **Quy tắc an toàn:** Cảnh báo tồn kho tối thiểu, theo dõi biến động doanh thu, giá vốn và tỷ lệ quay vòng hàng hóa.

### 2.3 Phân tích đặc trưng chuỗi thời gian (EDA Findings)
Từ các biểu đồ phân tích tại thư mục `results/eda/`:
1. **Tính chu kỳ tuần cực mạnh:** Doanh số bán lẻ tại cửa hàng đạt đỉnh vào thứ Bảy và Chủ Nhật (tăng 35–45% so với thứ Ba và thứ Tư).
2. **Tác động của chương trình trợ cấp SNAP:** Doanh số ngành thực phẩm tăng đột biến trong 10 ngày đầu mỗi tháng khi chính phủ bang California phát tem phiếu thực phẩm SNAP.
3. **Hiện tượng gián đoạn:** Hơn 42% số ngày quan sát của các mặt hàng HOBBIES có sản lượng bán bằng 0, chứng minh việc cấm sử dụng chỉ số MAPE (do chia cho 0) theo Luật số 5 trong `AGENTS.md` là hoàn toàn chính xác.

---

# CHƯƠNG 3: MÔ HÌNH HÓA DỰ BÁO NHU CẦU BÁN LẺ

### 3.1 Quy trình kiểm định lăn (Rolling-Origin Backtesting)
Khác với phương pháp chia tập ngẫu nhiên thông thường (vốn gây rò rỉ thông tin tương lai nghiêm trọng), đề tài áp dụng phương pháp **Backtesting lăn 13 chu kỳ** (*13 folds*):
* Độ dài mỗi chu kỳ dự báo (*Forecast Horizon* $H$): 28 ngày.
* Bước dịch chuyển (*Step*): 28 ngày.
* Điểm gốc đánh giá (*Origins*): Từ ngày $d_{1577}$ đến ngày $d_{1913}$.
* Tổng số mẫu kiểm thử: $60 \text{ SKUs} \times 13 \text{ Folds} \times 28 \text{ ngày} = \mathbf{21.840} \text{ điểm quan sát}$.

### 3.2 Các mô hình dự báo tham gia đánh giá
1. **Nhóm Baseline thống kê cổ điển:**
   - `Naive`: Dự báo giá trị ngày cuối cùng trước origin cho cả 28 ngày tiếp theo.
   - `Seasonal Naive`: Lặp lại chu kỳ 7 ngày gần nhất trước origin (lag-7).
   - `Moving Average (MA)`: Trung bình trượt 28 ngày gần nhất trước origin.
2. **Mô hình Học máy Cây Quyết định (LightGBM GBDT):**
   - Dự báo đệ quy (*recursive multistep*) với 25 đặc trưng được tính toán nghiêm ngặt:
     - Lags: lag-7, lag-14, lag-21, lag-28.
     - Rolling statistics: mean, std, min, max trên các cửa sổ 7, 14, 28 ngày (đều thực hiện `shift(1)` để tránh rò rỉ).
     - Biến lịch: thứ trong tuần (`wday`), ngày trong tháng, tháng trong năm.
     - Biến ngoại sinh biết trước: Lịch sự kiện văn hóa (`has_event`), lịch cấp tem phiếu (`snap_CA`), giá bán niêm yết (`sell_price`).
3. **Mô hình Nền tảng Chuỗi Thời gian (Time-Series Foundation Model):**
   - `Amazon Chronos Zero-shot` (dựa trên kiến trúc Transformer T5 tiền huấn luyện trên hàng tỷ điểm chuỗi thời gian).
   - Biến thể `Chronos-Bolt`: Tối ưu hóa tokenization dạng patch, tốc độ sinh chuỗi cực nhanh.
   - Biến thể `Chronos-2 Covariates`: Tiếp nhận chuỗi doanh số kèm biến ngoại sinh biết trước.

### 3.3 Chỉ số đánh giá khoa học
Đề tài sử dụng 4 chỉ số cốt lõi:
$$\text{MAE} = \frac{1}{N} \sum |y_t - \hat{y}_t|$$
$$\text{RMSE} = \sqrt{\frac{1}{N} \sum (y_t - \hat{y}_t)^2}$$
$$\text{WAPE} = \frac{\sum |y_t - \hat{y}_t|}{\sum y_t}$$
$$\text{MASE} = \frac{\text{MAE}}{\frac{1}{T-1} \sum_{t=2}^T |y_t - y_{t-1}|}$$

### 3.4 Kết quả thực nghiệm dự báo tổng hợp

| Thứ hạng | Mô hình | WAPE (%) | MASE | MAE | RMSE | Bias | Ghi chú kiến trúc |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 🥇 | **Chronos-Bolt** | **62.69%** | **0.785** | **1.534** | 4.743 | -0.563 | Foundation Model Zero-shot |
| 🥈 | **LightGBM** | **64.76%** | **0.918** | **1.585** | **4.506** | **-0.142** | GBDT 25 features ngoại sinh |
| 🥉 | **Moving Average** | 73.06% | 0.918 | 1.788 | 5.561 | -0.008 | Cửa sổ trượt 28 ngày |
| 4 | **Seasonal Naive** | 79.08% | 1.027 | 1.935 | 5.608 | -0.128 | Chu kỳ tuần lag-7 |
| 5 | **Naive** | 88.43% | 1.138 | 2.164 | 6.465 | +0.287 | Ngày cuối cùng trước origin |

**Nhận định khoa học:**
* Chronos Zero-shot đạt sai số tương đối WAPE tốt nhất (62.69%), chứng minh sức mạnh khái quát hóa vượt trội của mô hình nền tảng ngay cả khi chưa từng được fine-tune trên dữ liệu Walmart.
* LightGBM bám đuổi rất sát (64.76%) nhưng sở hữu sai số Bias cân bằng nhất (-0.142 so với -0.563 của Chronos) và RMSE thấp nhất (4.506) nhờ việc học được quy luật giảm giá và đợt cấp phát SNAP.

---

# CHƯƠNG 4: MÔ-ĐUN TỐI ƯU TỒN KHO & MÔ PHỎNG VẬN HÀNH

### 4.1 Cơ chế tính toán thông số tồn kho
Hệ thống triển khai chính sách kiểm tra tồn kho liên tục $(ROP, Q)$ với các giả định chuẩn xác:
1. **Điểm đặt hàng lại (Reorder Point - ROP):**
   $$ROP = \bar{d} \times L + SS$$
   Trong đó $\bar{d}$ là nhu cầu bình quân ngày, $L$ là thời gian giao hàng (*Lead time*, mặc định $L = 7$ ngày).
2. **Tồn kho an toàn (Safety Stock - SS):**
   $$SS = z \times \sigma_d \times \sqrt{L}$$
   Hệ số phục vụ $z = \Phi^{-1}(\text{Service Level})$. Với mức dịch vụ mục tiêu 95%, hệ thống tự động giải tích $z \approx 1.6449$ (không hard-code).
3. **Quy mô lô hàng đặt lại ($Q$):**
   $$Q = \bar{d} \times q_{\text{days}}$$
   Mặc định chu kỳ bổ sung $q_{\text{days}} = 14$ ngày.
4. **Vị trí tồn kho khả dụng (Inventory Position):**
   $$\text{Tồn kho khả dụng} = \text{Tồn thực có} + \text{Hàng đang trên đường về} - \text{Hàng đã cam kết}$$
   Lệnh đặt hàng phát sinh ngay khi: $\text{Tồn kho khả dụng} \le ROP$.

### 4.2 Thiết lập mô phỏng Lost Sales
* **Cơ chế thiếu hàng:** Bán lẻ trực tiếp, khi kho hết hàng thì nhu cầu phát sinh không thể đáp ứng được xem là doanh thu bị mất vĩnh viễn (*Lost Sales*), không áp dụng giao sau (*Backorder*).
* **Cấu hình chi phí vận hành (đặt tại `configs/assumptions.yaml`):**
  - Chi phí đặt hàng cố định ($K$): $5.0 / đơn đặt.
  - Chi phí lưu kho ($h$): $0.002032 / đơn vị sản phẩm / ngày (tương đương 1.5%/tháng trên giá trị hàng).
  - Chi phí phạt thiếu hàng ($p$): $2.0 / đơn vị thiếu hụt.

### 4.3 Đánh giá 3 kịch bản vận hành thực tế
1. **Kịch bản Chuẩn (`normal`):** Lead time cố định 7 ngày, nhu cầu theo chuỗi thực tế.
2. **Kịch bản Sốc Nhu cầu (`demand_spike`):** Nhu cầu tăng đột biến 50% trong giai đoạn giữa kỳ.
3. **Kịch bản Chậm giao hàng (`lead_time_extended`):** Nhà cung cấp đứt gãy chuỗi vận chuyển, Lead time tăng gấp đôi từ 7 ngày lên 14 ngày.

### 4.4 Kết quả mô phỏng so sánh các chính sách (Kịch bản Chuẩn)

| Chính sách Tồn kho | Mô hình Nguồn | Fill Rate Gộp (%) | Tỷ lệ Đứt hàng (%) | Chi phí Lưu kho ($) | Chi phí Đặt hàng ($) | Phạt Thiếu hàng ($) | Tổng Chi phí ($) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| *Oracle Reference (Cận dưới)* | *Nhu cầu thực* | *94.88%* | *2.93%* | *629.47* | *6,740.00* | *5,476.00* | *12,845.47* |
| **Baseline (Cửa sổ 91 ngày)** | Lịch sử | **93.07%** | 4.44% | 1,022.13 | 10,700.00 | 7,409.15 | **19,131.28** |
| **Point Forecast (Error $\sigma$)** | LightGBM | 91.05% | **4.39%** | 937.22 | 10,765.00 | 9,566.93 | 21,269.15 |
| **Point Forecast (Window $\sigma$)** | LightGBM | 91.16% | 4.38% | 952.84 | 10,655.00 | 9,449.02 | 21,056.86 |
| **Point Forecast (Standard)** | LightGBM | 91.94% | 4.13% | 998.95 | 11,270.00 | 8,616.32 | 20,885.27 |
| **Quantile Forecast ($q_{0.90}$)** | Chronos-2 | 86.09% | 12.43% | 720.26 | 12,430.00 | 14,862.06 | 28,012.33 |

**Phân tích kinh tế kho vận:**
* **Baseline cửa sổ 91 ngày** đạt chi phí tổng thấp nhất trong các mô hình thực nghiệm ($19,131.28) và Fill Rate gộp đạt 93.07%, chứng minh tính ổn định cao của trung bình trượt dài hạn trong điều kiện vận hành chuẩn.
* **LightGBM** giúp giảm chi phí lưu kho ($937 - $998 so với $1,022 của Baseline) nhờ bám sát dao động chu kỳ, nhưng do cấu trúc Lost Sales phạt thiếu hàng rất nặng ($2.0/sp), chỉ cần một vài ngày dự báo thấp hơn thực tế đã khiến chi phí thiếu hàng tăng lên.
* **Phân tích độ nhạy:** Khi chi phí lưu kho $h$ tăng cao, chính sách dựa trên dự báo LightGBM thể hiện ưu thế vượt trội nhờ giảm thiểu lượng hàng tồn dư thừa.

---

# CHƯƠNG 5: TRỢ LÝ AI COPILOT & KIẾN TRÚC TOOL CALLING KHÔNG ẢO GIÁC

### 5.1 Thách thức của LLM trong chuỗi cung ứng
Mô hình ngôn ngữ lớn (LLM) có khả năng sinh ngôn từ tự nhiên rất lưu loát nhưng thường xuyên mắc lỗi "ảo giác" (*hallucination*): tự bịa số lượng tồn kho, tự suy diễn điểm đặt hàng lại ROP sai công thức, gây rủi ro đặc biệt nghiêm trọng trong quản lý vận hành.

### 5.2 Thiết kế kiến trúc chống ảo giác (Luật số 6 trong AGENTS.md)
Để giải quyết bài toán này, hệ thống áp dụng kiến trúc **Deterministic Function Calling Orchestration**:

```mermaid
sequenceDiagram
    autonumber
    actor User as Người Quản Lý Kho
    participant Assistant as LLM Assistant (Gemini / Offline Engine)
    participant Tools as Backend Tools Layer (tools.py)
    participant Repo as Data Repository (Configs & Results)

    User->>Assistant: "Tư vấn ROP và SS cho mặt hàng FOODS_1_084?"
    Note over Assistant: Phân tích câu hỏi, trích xuất thực thể SKU & Ý định
    Assistant->>Tools: Gọi get_sku_info("FOODS_1_084")
    Tools->>Repo: Truy vấn selected_skus.csv & assumptions.yaml
    Repo-->>Tools: Thông tin ngành hàng, doanh số, zero_tier
    Assistant->>Tools: Gọi get_inventory_policy_recommendation("FOODS_1_084")
    Tools->>Repo: Trích xuất ROP=2.02, SS=1.48, Q=1.34, FillRate=76.92%
    Repo-->>Tools: Số liệu thực tế đã kiểm chứng 100%
    Tools-->>Assistant: JSON Payload kết quả
    Note over Assistant: Diễn giải thuật ngữ kinh doanh (không sửa số)
    Assistant-->>User: Trả lời tự nhiên kèm số đo chính xác + Huy hiệu Verified
```

### 5.3 Danh mục 5 công cụ Backend chuyên biệt
1. `get_sku_info(item_id)`: Truy xuất định danh, phân nhóm ngành hàng và đặc trưng chuỗi bán.
2. `get_inventory_policy_recommendation(item_id, scenario, policy)`: Tính toán chính xác ROP, SS, Q và Fill Rate kỳ vọng.
3. `get_model_comparison()`: Cung cấp bảng sai số WAPE, MASE, MAE qua 13 folds backtest.
4. `get_simulation_summary(scenario)`: Báo cáo phân rã chi phí lưu kho, đặt hàng, thiếu hàng của các chính sách.
5. `check_stockout_risk_skus(scenario, top_n)`: Phát hiện tức thời Top 5 SKU có nguy cơ thiếu hàng cao nhất.

### 5.4 Cơ chế Fallback ngoại tuyến (Offline Test Dev)
Hệ thống tích hợp bộ điều phối phân tích cú pháp xác định (*Deterministic Offline Engine*). Khi chưa có `GEMINI_API_KEY` hoặc khi mạng gián đoạn, trợ lý vẫn gọi chính xác 100% các backend tools và phản hồi mượt mà cho người dùng, đảm bảo hệ thống luôn sẵn sàng vận hành nội bộ.

---

# CHƯƠNG 6: THIẾT KẾ KIẾN TRÚC HỆ THỐNG & GIAO DIỆN DASHBOARD

### 6.1 Kiến trúc Phần mềm Toàn diện

![Sơ đồ kiến trúc tổng thể 3 tầng của hệ thống](assets/system_architecture.png)

*Hình 6.1: Sơ đồ kiến trúc tổng thể 3 tầng của Hệ thống Dự báo Nhu cầu & Tối ưu Tồn kho*

### 6.2 Các màn hình giao diện thực tế của hệ thống

1. **Màn hình Tổng quan cửa hàng Siêu thị mini An Nhiên Mart:**
   - Thẻ thống kê: Doanh thu bán hàng (29.856.000 đ trong 14 ngày), Sản phẩm bán ra (644 đơn vị), Tồn kho hiện tại (205 đơn vị), Mặt hàng cần chú ý (5 mặt hàng chạm mức tối thiểu hoặc hết hàng).
   - Biểu đồ xu hướng doanh thu theo ngày và sổ giao dịch gần đây.

![Giao diện Tổng quan cửa hàng Siêu thị mini An Nhiên Mart](assets/ui_01_store_overview.png)

2. **Màn hình Danh mục Sản phẩm & Chi tiết lịch sử mặt hàng:**
   - Quản lý 12 mặt hàng tiêu dùng thiết yếu với bộ lọc ngành hàng, trạng thái tồn kho và tìm kiếm không dấu.
   - Hộp thoại xem chi tiết mặt hàng (ví dụ: Gạo thơm ST25) kèm lịch sử nhập – bán 14 ngày.

![Giao diện Quản lý danh mục 12 sản phẩm](assets/ui_02_store_products.png)

![Hộp thoại chi tiết mặt hàng Gạo thơm ST25](assets/ui_03_product_detail.png)

3. **Màn hình Phân tích & So sánh mô hình Dự báo nhu cầu M5:**
   - Bảng xếp hạng sai số dự báo (WAPE, MASE, MAE, RMSE, Bias) qua 13 chu kỳ backtesting.
   - Biểu đồ tương tác Plotly đối chiếu song song WAPE (%) và MAE giữa Chronos, LightGBM và các mô hình cơ sở.

![Giao diện Dự báo nhu cầu M5](assets/ui_04_m5_forecasting.png)

4. **Màn hình Chính sách Tối ưu Tồn kho & ROP:**
   - 4 Thẻ KPI: Điểm đặt hàng lại ROP, Tồn kho an toàn SS, Lượng bổ sung Q, Tỷ lệ phục vụ Fill Rate.
   - Biểu đồ Plotly phân rã chi phí xếp chồng (Lưu kho, Đặt hàng, Thiếu hàng) và bảng cảnh báo mặt hàng có nguy cơ đứt hàng.

![Giao diện Chính sách tồn kho M5](assets/ui_05_m5_inventory.png)

5. **Màn hình Trợ lý phân tích AI Copilot (Verified Backend Tools):**
   - Giao diện hỏi đáp tiếng Việt tự nhiên, hiển thị minh bạch các hàm backend đã gọi (`get_sku_info`, `get_inventory_policy_recommendation`) và gắn huy hiệu `✓ Đã đối chiếu dữ liệu`.

![Giao diện Trợ lý AI Copilot](assets/ui_06_ai_assistant.png)

### 6.3 Thiết kế Hướng Đối tượng & Biểu đồ Lớp (Draw.io UML Class Diagram)

Để đảm bảo tính mô-đun hóa cao, dễ kiểm thử và mở rộng, hệ thống được thiết kế hướng đối tượng và biểu diễn qua bộ 3 sơ đồ lớp UML chi tiết:

1. **Biểu đồ lớp phân hệ Dự báo cơ sở (`baselines.py`):**
![Biểu đồ lớp phân hệ Dự báo cơ sở](assets/class_diagram_01_baselines.jpg)

2. **Biểu đồ lớp phân hệ Học máy & Foundation Model (`ml_model.py`, `chronos_model.py`, `tsfm_model.py`):**
![Biểu đồ lớp phân hệ Học máy & Foundation Model](assets/class_diagram_02_ml_tsfm.jpg)

3. **Biểu đồ lớp phân hệ Truy xuất dữ liệu, Tối ưu tồn kho & Trợ lý LLM (`assistant.py`, `tools.py`, `repository.py`, `schemas.py`):**
![Biểu đồ lớp phân hệ API, DataRepository & Trợ lý LLM](assets/class_diagram_03_api_llm.png)

```mermaid
classDiagram
    direction TB

    class DataRepository {
        -Path root_dir
        -Path configs_dir
        -Path results_dir
        -dict _assumptions
        -DataFrame _skus_df
        +get_assumptions() dict
        +get_skus() list~dict~
        +get_sku_detail(item_id: str) dict
        +get_forecasting_comparison() list~dict~
        +get_simulation_summary(scenario: str) list~dict~
        +get_sku_inventory_recommendation(item_id: str, scenario: str, policy: str) dict
    }

    class BaseForecaster {
        <<abstract>>
        +str model_name
        +fit(history_df: DataFrame)*
        +predict(horizon: int)* DataFrame
    }

    class BaselineForecaster {
        +str baseline_type
        +fit(history_df: DataFrame)
        +predict(horizon: int) DataFrame
    }

    class LightGBMForecaster {
        -dict params
        -list features
        -Booster model
        +extract_features(df: DataFrame) DataFrame
        +fit(history_df: DataFrame)
        +predict(horizon: int) DataFrame
    }

    class ChronosForecaster {
        +str model_id
        +str device
        -ChronosPipeline pipeline
        +predict_quantiles(context: Tensor, horizon: int, quantiles: list) DataFrame
    }

    class InventoryPolicy {
        +str policy_name
        +float service_level
        +int lead_time_days
        +int reorder_quantity_days
        +calculate_z(service_level: float) float
        +calculate_safety_stock(sigma: float, lead_time: int) float
        +calculate_rop(mean_demand: float, safety_stock: float) float
        +calculate_order_quantity(mean_demand: float) float
    }

    class InventorySimulator {
        +str scenario
        +float holding_cost_rate
        +float ordering_cost
        +float shortage_cost
        +simulate_lost_sales(policy: InventoryPolicy, demand_series: list) SimulationResult
    }

    class SimulationResult {
        +float fill_rate_pooled
        +float stockout_rate
        +float cost_holding
        +float cost_ordering
        +float cost_shortage
        +float cost_total
        +int num_orders
    }

    class InventoryAssistant {
        +str model_name
        +str api_key
        -Client client
        +chat(message: str, history: list, temperature: float) ChatResponse
        -_chat_with_gemini(message: str, history: list) ChatResponse
        -_chat_offline_fallback(message: str) ChatResponse
    }

    class BackendToolRegistry {
        <<utility>>
        +get_sku_info(item_id: str) dict
        +get_inventory_policy_recommendation(item_id: str, scenario: str, policy: str) dict
        +get_model_comparison() list~dict~
        +get_simulation_summary(scenario: str) list~dict~
        +check_stockout_risk_skus(scenario: str, top_n: int) list~dict~
    }

    class SkuSummary {
        +str item_id
        +str dept_id
        +str cat_id
        +str store_id
        +float total_sales_train
        +str zero_tier
    }

    class SkuDetail {
        +float sell_price
        +float mean_daily_sales
        +float std_daily_sales
        +float avg_inventory
    }

    class ChatRequest {
        +str message
        +list history
        +float temperature
    }

    class ChatResponse {
        +str reply
        +list tools_called
        +bool data_verified
    }

    %% Quan hệ kế thừa (Inheritance)
    BaseForecaster <|-- BaselineForecaster
    BaseForecaster <|-- LightGBMForecaster
    BaseForecaster <|-- ChronosForecaster
    SkuSummary <|-- SkuDetail

    %% Quan hệ phụ thuộc & sử dụng (Dependencies)
    InventorySimulator --> InventoryPolicy : utilizes
    InventorySimulator --> SimulationResult : produces
    DataRepository --> SkuDetail : queries
    DataRepository --> SimulationResult : loads
    BackendToolRegistry --> DataRepository : queries
    InventoryAssistant --> BackendToolRegistry : invokes_tools
    InventoryAssistant --> ChatRequest : consumes
    InventoryAssistant --> ChatResponse : produces
```

#### Ý nghĩa kiến trúc và các mối quan hệ lớp:
1. **Phân hệ Dự báo (`BaseForecaster`):** Lớp trừu tượng định nghĩa giao diện chung (`fit`, `predict`) cho tất cả các mô hình. `BaselineForecaster`, `LightGBMForecaster` và `ChronosForecaster` kế thừa trực tiếp từ `BaseForecaster`, đảm bảo tính đa hình (*polymorphism*) và cho phép thay thế hoặc bổ sung mô hình mới mà không làm thay đổi quy trình backtest.
2. **Phân hệ Tồn kho & Mô phỏng (`InventoryPolicy` & `InventorySimulator`):** `InventoryPolicy` chịu trách nhiệm đóng gói các quy tắc tính toán điểm đặt hàng lại $ROP$, tồn kho an toàn $SS$ và lượng đặt $Q$. `InventorySimulator` nhận đối tượng chính sách và chuỗi nhu cầu thực nghiệm để mô phỏng dòng chu chuyển hàng hóa theo mô hình Lost Sales, xuất ra đối tượng kết quả `SimulationResult` chứa đầy đủ các chỉ số kinh tế.
3. **Phân hệ Truy cập Dữ liệu (`DataRepository`):** Áp dụng mẫu thiết kế Repository Pattern để trừu tượng hóa toàn bộ việc đọc cấu hình YAML, danh mục CSV và dữ liệu thực nghiệm Parquet, cô lập tầng lưu trữ khỏi logic nghiệp vụ.
4. **Phân hệ Trợ lý AI (`InventoryAssistant` & `BackendToolRegistry`):** `BackendToolRegistry` đóng vai trò cổng giao tiếp chuẩn hóa giữa thế giới số liệu và trí tuệ nhân tạo. `InventoryAssistant` tiếp nhận `ChatRequest`, điều phối gọi các hàm trong `BackendToolRegistry` và sinh `ChatResponse` có cờ xác thực `data_verified = True`, triệt tiêu hoàn toàn hiện tượng ảo giác số liệu.
5. **Tầng Mô hình Dữ liệu API (Schemas):** Các lớp `SkuSummary`, `SkuDetail`, `ChatRequest`, `ChatResponse` kế thừa từ `pydantic.BaseModel`, đảm bảo dữ liệu đầu vào và đầu ra của API luôn được kiểm tra kiểu dữ liệu (*type validation*) nghiêm ngặt.

---

# CHƯƠNG 7: KẾT QUẢ ĐẠT ĐƯỢC, HẠN CHẾ & HƯỚNG PHÁT TRIỂN

### 7.1 Kết quả đạt được so với mục tiêu đề ra
* **Về mặt Khoa học & Dữ liệu:**
  - Hoàn thành đầy đủ 8 phase theo lộ trình 16 tuần quy định tại `AGENTS.md`.
  - Thực thi backtest nghiêm ngặt 13 chu kỳ lăn, xử lý và làm sạch dữ liệu lớn Walmart M5 và mô hình hóa cửa hàng thực nghiệm An Nhiên Mart.
  - Chứng minh thực nghiệm: Foundation Model Chronos Zero-shot vượt trội về WAPE (62.69%), trong khi LightGBM sở hữu Bias cân bằng nhất (-0.142).
* **Về mặt Kỹ thuật & Ứng dụng:**
  - Xây dựng thành công ứng dụng web nguyên mẫu hoạt động end-to-end với backend FastAPI và frontend ReactJS + Plotly.
  - Giải quyết triệt để vấn đề ảo giác của mô hình ngôn ngữ lớn trong nghiệp vụ số liệu chuỗi cung ứng thông qua bộ backend tools đã có kiểm thử tự động (19/19 test passed).

### 7.2 Các hạn chế còn tồn tại
1. **Giả định Lead time cố định:** Mô phỏng hiện giả định thời gian giao hàng $L$ là hằng số (7 ngày hoặc 14 ngày). Trong thực tế, thời gian giao hàng có thể là một biến ngẫu nhiên tuân theo phân phối xác suất.
2. **Chi phí tham chiếu:** Các tham số chi phí ($K = 5.0$, $h = 0.002032$, $p = 2.0$) hiện là giả định nghiên cứu chuẩn hóa từ thuyết minh, chưa phản ánh cấu trúc chi phí kế toán phức tạp của từng doanh nghiệp cụ thể.
3. **Mô hình chuỗi đơn lẻ:** Chưa khai thác mô hình mạng lưới cung ứng đa tầng nhiều cấp (*Multi-echelon Inventory Optimization*).

### 7.3 Hướng phát triển tiếp theo
1. **Fine-tuning Foundation Model:** Tiến hành tinh chỉnh (*fine-tune*) Chronos-Bolt trên tập dữ liệu bán lẻ Việt Nam để nâng cao độ chính xác dự báo trong nước.
2. **Tích hợp phần cứng POS:** Kết nối trực tiếp máy quét mã vạch và cổng thanh toán để cập nhật dữ liệu tồn kho theo thời gian thực (Real-time Telemetry).
3. **Mở rộng thuật toán Tồn kho:** Ứng dụng giải thuật Tối ưu hóa bầy đàn (PSO) hoặc Học tăng cường (Reinforcement Learning) để tự động điều chỉnh động $ROP$ và $Q$ theo biến động mùa vụ.

---

# TÀI LIỆU THAM KHẢO

1. Makridakis, S., Spiliotis, E., & Assimakopoulos, V. (2022). *The M5 accuracy competition: Results, findings, and conclusions.* International Journal of Forecasting, 38(4), 1346-1364.
2. Ansari, A. F., et al. (2024). *Chronos: Learning the Language of Time Series.* Amazon Web Services AI Labs, arXiv:2403.07815.
3. Ke, G., et al. (2017). *LightGBM: A Highly Efficient Gradient Boosting Decision Tree.* Advances in Neural Information Processing Systems (NeurIPS 2017).
4. Silver, E. A., Pyke, D. F., & Thomas, D. J. (2016). *Inventory and Production Management in Supply Chains.* CRC Press.
5. FastAPI Documentation: *Modern, fast (high-performance), web framework for building APIs with Python.* https://fastapi.tiangolo.com/
6. React Documentation: *The library for web and native user interfaces.* https://react.dev/

---

**XÁC NHẬN CỦA SINH VIÊN THỰC HIỆN**

*Em xin cam đoan đây là công trình nghiên cứu được thực hiện nghiêm túc bởi nhóm sinh viên lớp ST23D, Trường Đại học Đông Á. Mọi số liệu thực nghiệm trong báo cáo đều được trích xuất trực tiếp từ mã nguồn và nhật ký kiểm thử của hệ thống, không sao chép trái phép.*

*Đà Nẵng, ngày 10 tháng 11 năm 2026*  
**Sinh viên thực hiện:**  
**Đặng Công Vũ** (Mã SV: 105135)
