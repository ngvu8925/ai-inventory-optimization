# Mini store dashboard implementation plan

**Goal:** Dashboard quản lý siêu thị mini bằng dữ liệu mẫu nhất quán; tích hợp lối vào các mô-đun nghiên cứu hiện có.
**Architecture:** Dữ liệu tổng hợp cố định trong configs/demo_store.json, đọc bằng module JS thuần và kiểm tra bằng Node test runner. Tổng quan và sản phẩm dùng dữ liệu demo; phân tích M5 và trợ lý giữ nguồn backend thực. Không chọn DB hoặc cài thư viện.
**Scope approved:** Tổng quan, danh sách sản phẩm, chi tiết sản phẩm; giao dịch demo chỉ xem.

- [x] Viết test tổng doanh thu, lượng bán, tồn kho từ giao dịch; không cho tồn âm; bộ lọc và lịch sử theo sản phẩm.
- [x] Tạo fixture công khai tự dựng có nguồn/nhãn demo, module dữ liệu và tính tổng có kiểm tra.
- [x] Xây Tổng quan, danh mục có tìm/lọc, chi tiết hàng có lịch sử và trạng thái chưa có dự báo demo.
- [x] Nối sidebar và topbar, giữ lối vào phân tích M5; kiểm tra build, trình duyệt desktop/mobile và mất kết nối backend.

## Review focus
Số tổng tính từ giao dịch, không ghi cứng trên thẻ; không dùng dữ liệu tương lai; không giả kết quả mô hình; danh sách rỗng hiển thị rõ; không tràn màn hình nhỏ. Thay đổi được giữ trong workspace hiện tại để người dùng xem ngay trên frontend đang làm.

## Verification
- `node frontend/src/demo/store.test.mjs`: 8/8 PASS; bao gồm đối soát toàn bộ fixture trên từng ngày và ID giao dịch không trùng.
- `npm run build --prefix frontend`: PASS; vẫn có cảnh báo kích thước bundle Plotly từ stack hiện có.
- Chrome headless 1440px và 390px: chọn kỳ, tìm kiếm không dấu, lọc ngành/trạng thái, chi tiết, Escape, trạng thái rỗng và quay lại dashboard từ M5 đều PASS. Không tràn ngang trang, không lỗi JavaScript.
- Đã xem ảnh chụp desktop tổng quan và mobile danh mục; kiểm tra sử dụng dữ liệu fixture thật của demo, API M5 giả lập không có dữ liệu để xác nhận demo không phụ thuộc backend.
- `git diff --check`: PASS.

## Delivered scope
Màn hình quản lý chỉ xem, không thay đổi tồn kho hoặc tạo phiếu mới. Chưa huấn luyện/chạy dự báo trên fixture demo; lối vào các mô-đun M5 có nhãn nguồn riêng. Không chọn DB và không thêm thư viện.
