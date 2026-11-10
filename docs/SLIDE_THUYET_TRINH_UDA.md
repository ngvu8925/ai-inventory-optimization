# SLIDE THUYẾT TRÌNH BÁO CÁO NGHIÊN CỨU KHOA HỌC / ĐỒ ÁN CHUYÊN NGÀNH
## ĐỀ TÀI: XÂY DỰNG HỆ THỐNG DỰ BÁO NHU CẦU & TỐI ƯU TỒN KHO BÁN LẺ (ML + TSFM + LLM)
**Trường Đại học Đông Á — Khoa Công nghệ Thông tin**  
**Nhóm sinh viên thực hiện:** Nhóm ST23D  
**Sinh viên báo cáo:** Đặng Công Vũ — Mã sinh viên: 105135  
**Lớp:** ST23D — Ngành Công nghệ Thông tin  
**Đà Nẵng, Tháng 11/2026**  

---

### SLIDE 1: TRANG TIÊU ĐỀ (COVER SLIDE)
* **Đơn vị đào tạo:** BỘ GIÁO DỤC VÀ ĐÀO TẠO — TRƯỜNG ĐẠI HỌC ĐÔNG Á — KHOA CÔNG NGHỆ THÔNG TIN
* **Tên đề tài:** Hệ thống Dự báo Nhu cầu & Tối ưu Tồn kho Bán lẻ Đa mô hình
* **Công nghệ cốt lõi:**
  - Machine Learning: LightGBM với 25 đặc trưng ngoại sinh
  - Time-Series Foundation Model: Amazon Chronos Zero-shot (Transformer)
  - Mô phỏng Tồn kho: Lost Sales Model, ROP & Safety Stock, Ma trận độ nhạy
  - Trí tuệ Nhân tạo: Trợ lý LLM Copilot (Google Gemini + Backend Function Calling)
  - Nền tảng Web: FastAPI Backend + ReactJS Enterprise Dashboard + Plotly Interactive
* **Sinh viên thực hiện:** Đặng Công Vũ (MSV: 105135) — Lớp ST23D

---

### SLIDE 2: ĐẶT VẤN ĐỀ & MỤC TIÊU BÀI TOÁN CHUỖI CUNG ỨNG
* **Nghịch lý trong quản trị kho bán lẻ:**
  - **Tồn kho quá mức (Overstocking):** Gây ứ đọng dòng vốn, tăng chi phí lưu kho, hao hụt và hết hạn sử dụng.
  - **Thiếu hụt hàng hóa (Stockout / Understocking):** Dẫn đến doanh thu bị mất (*Lost Sales*), khách hàng chuyển sang đối thủ cạnh tranh.
* **Đặc thù dữ liệu bán lẻ:** Nhu cầu gián đoạn (*Intermittent Demand*, nhiều ngày doanh số = 0), tính mùa vụ ngày trong tuần và biến động giá.
* **Mục tiêu nghiên cứu:** Xây dựng giải pháp công nghệ toàn diện 3 phần:
  1. Dự báo nhu cầu chuẩn khoa học (Rolling backtest 13 chu kỳ, không rò rỉ dữ liệu).
  2. Tối ưu điểm đặt hàng ROP, tồn kho an toàn SS và mô phỏng chi phí đa kịch bản.
  3. Trợ lý AI giải thích số liệu ngôn ngữ tự nhiên, không bịa số.

---

### SLIDE 3: BỘ DỮ LIỆU THỰC NGHIỆM: WALMART M5 & AN NHIÊN MART
* **1. Bộ dữ liệu chuẩn quốc tế Walmart M5:**
  - Siêu thị `CA_1` tại California, dải thời gian $d_1 \dots d_{1941}$.
  - 60 SKUs đại diện phân tầng: `FOODS` (28 SKUs), `HOBBIES` (14 SKUs), `HOUSEHOLD` (18 SKUs).
  - Phân nhóm tần suất bán: Smooth (<20% ngày 0), Medium (20-60%), Intermittent (>60%).
* **2. Bộ dữ liệu mô phỏng Siêu thị Mini An Nhiên Mart:**
  - 12 mặt hàng tiêu dùng thiết yếu (Gạo ST25, Sữa tươi, Mì tôm, Dầu ăn, Nước khoáng, v.v.).
  - 14 ngày giao dịch bán lẻ và nhập kho mẫu (`configs/demo_store.json`).
  - Phục vụ demo quản lý trực quan trên giao diện siêu thị mini địa phương.

---

### SLIDE 4: PHƯƠNG PHÁP & MÔ HÌNH HÓA DỰ BÁO NHU CẦU
* **Quy trình Backtesting Lăn 13 Chu kỳ (Rolling-Origin 13 Folds):**
  - Horizon 28 ngày, bước nhảy 28 ngày, không dùng random split, tuyệt đối không rò rỉ tương lai.
  - Tổng số mẫu đánh giá: 21,840 điểm quan sát.
* **3 Họ Mô hình Tham gia Thử nghiệm:**
  - **Baselines Cổ điển:** Naive, Seasonal Naive (chu kỳ 7 ngày), Moving Average (28 ngày).
  - **Machine Learning Đa biến (LightGBM):** GBDT đệ quy với 25 features (lags, rolling stats `shift(1)`, biến lịch, giá niêm yết, sự kiện, trợ cấp SNAP).
  - **Foundation Model (Amazon Chronos Zero-shot):** Transformer tiền huấn luyện chuyên sâu cho chuỗi thời gian; thử nghiệm biến thể Chronos-Bolt và Chronos-2.
* **Chỉ số đánh giá:** WAPE, MASE, MAE, RMSE, Bias (loại bỏ hoàn toàn MAPE do lỗi chia cho 0).

---

### SLIDE 5: KẾT QUẢ THỰC NGHIỆM DỰ BÁO: LEADERBOARD
* **Bảng Xếp hạng Độ chính xác Tổng hợp (21,840 quan sát):**
  - 🥇 **Chronos-Bolt (Foundation Model):** WAPE = **62.69%**, MASE = **0.785**, MAE = **1.534**.
  - 🥈 **LightGBM (Machine Learning):** WAPE = **64.76%**, MASE = **0.918**, MAE = **1.585**, Bias = **-0.142**, RMSE = **4.506**.
  - 🥉 **Moving Average (28 ngày):** WAPE = 73.06%, MASE = 0.918, MAE = 1.788.
  - **Seasonal Naive:** WAPE = 79.08%, MASE = 1.027.
  - **Naive:** WAPE = 88.43%, MASE = 1.138.
* **Kết luận thực nghiệm:**
  - Foundation Model Zero-shot đạt sai số thấp nhất, chứng minh khả năng tổng quát hóa xuất sắc.
  - LightGBM sở hữu Bias cân bằng nhất (-0.14) và RMSE thấp nhất nhờ tiếp thu biến ngoại sinh.

---

### SLIDE 6: MÔ-ĐUN TỐI ƯU TỒN KHO & CÔNG THỨC VẬN HÀNH
* **1. Điểm đặt hàng lại (Reorder Point - ROP):**
  $$ROP = \bar{d} \times L + SS$$
  ($\bar{d}$: nhu cầu bình quân ngày, $L$: lead time giao hàng = 7 ngày).
* **2. Tồn kho an toàn (Safety Stock - SS):**
  $$SS = z \times \sigma_d \times \sqrt{L}$$
  (Với Service Level mục tiêu 95% $\rightarrow z \approx 1.6449$ tính giải tích tự động, không hard-code).
* **3. Lượng đặt hàng bổ sung ($Q$):**
  $$Q = \bar{d} \times q_{\text{days}} \quad (q_{\text{days}} = 14 \text{ ngày})$$
* **4. Vị trí tồn kho khả dụng:**
  $$\text{Tồn kho khả dụng} = \text{Tồn thực có} + \text{Hàng đang về} - \text{Hàng cam kết}$$
  Kích hoạt đơn hàng mới ngay khi: $\text{Tồn kho khả dụng} \le ROP$.

---

### SLIDE 7: MÔ PHỎNG VẬN HÀNH ĐA KỊCH BẢN (STRESS TESTING)
* **Mô hình Lost Sales:** Nhu cầu thiếu hụt trong chu kỳ bị mất vĩnh viễn (không backorder).
* **3 Kịch bản Thử nghiệm:**
  1. *Kịch bản Chuẩn (Normal):* Lead time cố định 7 ngày.
  2. *Sốc Nhu cầu (Demand Spike):* Nhu cầu đột biến +50% giữa chu kỳ.
  3. *Giao trễ (Lead Time Extended):* Đứt gãy vận tải, Lead time kéo dài thành 14 ngày.
* **Kết quả So sánh Chính sách (Kịch bản Chuẩn):**
  - **Baseline (Cửa sổ 91 ngày):** Fill Rate đạt **93.07%**, Tổng chi phí **$19,131.28** (tối ưu chi phí tổng).
  - **Point Forecast LightGBM:** Tiết kiệm chi phí lưu kho ($937 so với $1,022 của Baseline).
  - **Phân tích độ nhạy:** Khi chi phí lưu kho $h$ tăng, chính sách dựa trên dự báo thể hiện hiệu quả kinh tế vượt trội so với baseline lịch sử.

---

### SLIDE 8: TRỢ LÝ AI COPILOT & KIẾN TRÚC FUNCTION CALLING
* **Bài toán:** Tránh triệt để rủi ro ảo giác số liệu (*Hallucination*) của LLM trong chuỗi cung ứng.
* **Giải pháp: Deterministic Backend Tool Calling (Luật số 6 trong AGENTS.md):**
  - LLM tuyệt đối không tự tính toán hoặc bịa số liệu.
  - Mọi số đo ROP, SS, Q, Chi phí, Fill Rate đều truy vấn từ backend Python có test tự động.
  - Nếu thiếu dữ liệu $\rightarrow$ Trợ lý trả lời minh bạch "không có dữ liệu", không suy đoán.
* **Hệ thống 5 Công cụ Backend (Tools):**
  - `get_sku_info`: Truy vấn thông tin sản phẩm và phân nhóm bán.
  - `get_inventory_policy_recommendation`: Trích xuất ROP, SS, Q và Fill Rate kỳ vọng.
  - `get_model_comparison`: Cung cấp bảng xếp hạng độ chính xác WAPE, MAE.
  - `get_simulation_summary`: Báo cáo phân rã chi phí các kịch bản.
  - `check_stockout_risk_skus`: Cảnh báo Top 5 mặt hàng nguy cơ đứt hàng cao nhất.

---

### SLIDE 9: DEMO THỰC TẾ: SIÊU THỊ MINI AN NHIÊN MART
* **Địa chỉ truy cập trực tiếp:** `http://localhost:4174`
* **Các Phân hệ Nghiệp vụ Vận hành:**
  - **Màn hình Tổng quan (Executive Overview):**
    - Doanh thu 14 ngày: **3,864,000 đ** | Tổng lượng bán: **93 đơn vị**.
    - Giá trị tồn kho hiện tại: **384 đơn vị** | Cảnh báo tồn kho tối thiểu: **2 mặt hàng**.
    - Top sản phẩm bán chạy nhất: Sữa tươi ít đường (DU001), Gạo ST25 (TP001).
  - **Màn hình Danh mục Sản phẩm (Catalog & Details):**
    - Quản lý 12 mặt hàng tiêu dùng thiết yếu (Thực phẩm, Đồ uống, Gia vị, Chăm sóc cá nhân).
    - Bộ lọc ngành hàng, tìm kiếm tên tiếng Việt không dấu.
    - Xem chi tiết thẻ sản phẩm: Giá bán, giá vốn, tồn kho hiện tại, ngưỡng an toàn và lịch sử nhập - bán từng ngày.

---

### SLIDE 10: THIẾT KẾ HƯỚNG ĐỐI TƯỢNG & BIỂU ĐỒ LỚP (UML CLASS DIAGRAM)
* **Kiến trúc Phân tầng Đóng gói (Layered Architecture):**
  - **Tầng Dự báo (Forecasting Core):** Lớp trừu tượng `BaseForecaster` với phương thức `fit()` và `predict()`; các lớp con `LightGBMForecaster`, `ChronosForecaster` và `BaselineForecaster` kế thừa đa hình.
  - **Tầng Tồn kho (Inventory Engine):** Lớp `InventoryPolicy` đóng gói công thức tính toán ROP, SS ($z \times \sigma \times \sqrt{L}$) và Q; Lớp `InventorySimulator` thực thi mô phỏng Lost Sales và sinh đối tượng `SimulationResult`.
  - **Tầng Trợ lý AI (LLM Layer):** Lớp `InventoryAssistant` tiếp nhận `ChatRequest`, điều phối gọi hàm qua `BackendToolRegistry` (5 công cụ), trả về `ChatResponse` có cờ xác thực `data_verified=True`.
  - **Tầng Dữ liệu (Data Access Layer):** Lớp `DataRepository` áp dụng mẫu Repository Pattern, kết nối cấu hình YAML, danh mục CSV và dữ liệu kết quả Parquet.
* **Mối quan hệ chính:** Kế thừa (`Inheritance`), Phụ thuộc (`Dependency`) và Đóng gói nghiệp vụ chặt chẽ, đảm bảo chuẩn kỹ nghệ phần mềm.

---

### SLIDE 11: GIAO DIỆN QUẢN TRỊ TỒN KHO ENTERPRISE (VITE REACT + PLOTLY)
* **Địa chỉ truy cập nền tảng:** `http://localhost:8000`
* **Thiết kế Chuẩn Enterprise SaaS Dark Theme:**
  - **Thanh Sidebar:** Điều hướng module thông minh, thông số siêu thị `CA_1`, 60 SKUs và dấu mốc đề tài NCKH ĐH Đông Á.
  - **Thanh Topbar:** Breadcrumbs chỉ mục, mục tiêu Service Level 95%, liên kết Swagger API và đèn tín hiệu kết nối thời gian thực.
  - **Màn hình Tối ưu Tồn kho:** 4 Thẻ KPI động (ROP, SS, Q, Fill Rate), bộ chuyển kịch bản stress-test, biểu đồ Plotly cột xếp chồng phân rã chi phí và bảng cảnh báo rủi ro thiếu hàng (*Stockout Watchlist*).
  - **Màn hình Dự báo:** Leaderboard vinh danh huy hiệu Vàng/Bạc/Đồng, biểu đồ Plotly so sánh sai số WAPE (%) & MAE.
  - **AI Copilot Chat Panel:** Luồng hội thoại tương tác tự nhiên kèm huy hiệu xác thực số liệu backend.

---

### SLIDE 12: KẾT LUẬN & HƯỚNG PHÁT TRIỂN TƯƠNG LAI
* **Kết quả đạt được:**
  - Hoàn thành xuất sắc 8/8 phase theo lộ trình 16 tuần tại `AGENTS.md`.
  - Quy trình khoa học không rò rỉ dữ liệu, kiểm chứng công bằng giữa Foundation Model và ML cổ điển.
  - Giải quyết bài toán chuyển tiếp từ dự báo sang bài toán tồn kho và trợ lý AI thực chiến.
* **Hạn chế của đề tài:**
  - Lead time giả định cố định (chưa áp dụng phân phối xác suất ngẫu nhiên).
  - Chi phí vận hành là các hệ số tham chiếu chuẩn hóa từ thuyết minh đề tài.
* **Hướng phát triển:**
  1. Fine-tuning Chronos Foundation Model trên dữ liệu bán lẻ chuỗi tại Việt Nam.
  2. Tích hợp thiết bị phần cứng POS quét mã vạch và cổng thanh toán VietQR theo thời gian thực.
  3. Mở rộng bài toán tối ưu tồn kho đa tầng (Multi-echelon) cho mạng lưới trung tâm phân phối và nhiều cửa hàng vệ tinh.

---

### SLIDE 13: LỜI CẢM ƠN & PHIÊN HỎI ĐÁP (Q&A)
* **Em xin chân thành cảm ơn:**
  - Quý Thầy/Cô Khoa Công nghệ Thông tin – Trường Đại học Đông Á đã tận tình hướng dẫn và tạo điều kiện cho em thực hiện đề tài này.
* **Thông tin liên hệ & Mã nguồn dự án:**
  - Sinh viên: Đặng Công Vũ — Lớp ST23D (MSV: 105135)
  - Đơn vị: Trường Đại học Đông Á, Đà Nẵng
  - Web Demo: `http://localhost:8000` (Nền tảng chính) & `http://localhost:4174` (An Nhiên Mart)
  - Swagger API Docs: `http://localhost:8000/docs`
* **Kính mời Quý Thầy/Cô và Hội đồng đặt câu hỏi phản biện!**
