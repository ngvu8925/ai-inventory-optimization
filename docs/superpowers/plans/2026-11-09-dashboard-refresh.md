# Dashboard refresh implementation plan

**Goal:** Giao diện quản lý kho nền sáng, dễ đọc, chuyên nghiệp theo hướng người dùng đã duyệt.
**Architecture:** Giữ React, API và Plotly hiện tại. Thay hệ màu, bố cục, nhãn giao diện và kiểu biểu đồ; không đổi thuật toán backend.
**Tech Stack:** React 18, CSS, Plotly, Lucide, Vite.

## Constraints
Không thêm thư viện, không đổi stack, không tạo số liệu thực nghiệm.

## Tasks
- [x] Thay CSS chung: nền sáng, sidebar gọn, bảng rõ, focus bàn phím và responsive.
- [x] Rút gọn Sidebar/Topbar và câu chữ trên ba màn hình; đồng bộ màu inline và biểu đồ.
- [x] Chạy production build, kiểm tra diff và kiểm tra trình duyệt nếu môi trường có công cụ.

## Review focus
Màn hình nhỏ không tràn bố cục; chữ biểu đồ đọc rõ trên nền trắng; chat người dùng vẫn đủ tương phản; tab/bộ lọc giữ hoạt động; trạng thái thiếu dữ liệu không hiển thị số giả.

## Verification
- `npm run build --prefix frontend`: PASS. Vite cảnh báo bundle lớn do Plotly; không đổi thư viện trong lần chỉnh giao diện.
- Chrome headless: ba tab ở 1440px và 390px không tràn ngang trang; gửi chat thành công; không có lỗi JavaScript. Dữ liệu dùng trong kiểm tra được giả lập riêng ở /tmp.
- Đã xem ảnh chụp màn hình tồn kho, dự báo desktop và chat mobile.
- `git diff --check`: PASS.

## Decisions
- Thêm proxy /health và kiểm tra JSON để trạng thái kết nối không nhận nhầm trang HTML của Vite là API hoạt động.
- Bỏ số SKU và sai số mặc định viết cứng trên giao diện; số SKU lấy từ API.
- Không thay đổi thuật toán, cấu hình mô phỏng hoặc kết quả nghiên cứu.
