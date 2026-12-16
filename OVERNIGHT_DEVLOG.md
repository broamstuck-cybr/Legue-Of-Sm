# Legue Of Sm · Nhật ký phát triển

## 16.12.2026 · Mốc gốc

Tách nhánh rpg/moonpass từ df93358. Giữ nguyên gói chơi của main với SHA-256 7b5bed0075ad317aba9717432809a2e556974a32f0f1967dbbcf24791f1b89f2. Khởi tạo trạng thái ở vòng 0. Chưa có ứng viên được duyệt.

Mục tiêu đầu tiên là thiết kế lại 1001 với khăn xanh. TARGET_VISUAL_REF.png là bản vẽ định hướng do studio tạo cho nhánh này, gồm chính diện, ba phần tư, nghiêng, sau lưng và sân đền. Tệp SHA-256 cố định phiên bản dùng để đối chiếu. Không đóng gói tranh vào trò chơi.

## Phase 1 · 5d7ea98

Đã chốt hai đường chuông Tây và Đông, ba pha hộ pháp, 150 ms đệm và mục tiêu 35–50 ms dừng va chạm. Tài liệu mô tả mục tiêu, hành vi gốc chưa thay đổi.

## Mốc kiểm tra · 3010293

Lưu sáu góc, phép đo khác biệt giữa ảnh dựng lưới và ảnh WebGL, kiểm tra gói đã có cùng SHA. Đọc ASTRA_HANDOVER.md trước mỗi phiên. Gói cũ trượt cả ngân sách tam giác và hiệu năng phần mềm.

## Vòng 1 · Loại ở cửa kiểm tra tài nguyên

Checkpoint tách rời 3010293. Dùng Blender 5.3 thu gọn các phần trang phục không có biến dạng khăn, tỷ lệ 0,088. Kết quả 15.184 tam giác cho trang phục, dự kiến 31.346 khi ghép phần còn lại. Lỗi kỹ thuật lưu ở artifacts/rejected/001. Đã xác minh danh sách và mã băm của tệp tạm trước khi hoàn tác và bỏ worktree. Không dựng thử tệp lỗi, không thay đổi bản chơi. Số lần trượt liên tiếp là 1. Hướng khác là tạo lại đường lưới theo luồng tóc và hình dáng chính.

## Kiểm tra đường nhập · sau vòng 1

Chín phép thử xác nhận phát hiện mép hở, vỏ ngược, pháp tuyến sai, hai vỏ dính một điểm, bộ đo không đúng gói, bộ dựng phần mềm và trường hợp 60 FPS nhưng quá 16,6 ms. Đã xác minh chữ ký sáu ảnh. Cổng tiền kiểm dừng đúng ở tài nguyên cũ, trước khi ghi build. Phần sau cửa chặn chưa chạy nối tiếp trên một ứng viên đạt.
