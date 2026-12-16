# Đèo Vọng Nguyệt · Trận đầu dưới chuông

**Mục đích.** Khi nhìn thấy vầng trăng qua hai lớp cổng, người chơi có muốn tiến lên và còn nhận ra hướng đi sau cú né đầu tiên không? Thử cảm giác này trước khi mở rộng bản đồ.

| Nhịp dự kiến | Việc người chơi làm | Dấu hiệu cần đọc |
| --- | --- | --- |
| 0–6 giây | Kéo camera, nhìn qua cổng trăng rồi chạy tới vệt sáng | Trăng nằm trong khoảng trống giữa hai cột. Khăn hất về phía sau. |
| 6–12 giây | Tiếp cận chuông, lướt khi cảnh báo hiện | Lõi đổi màu trước xung lực. Có thể né sang bên hoặc nhảy. |
| 12–22 giây | Nhấn J theo nhịp, dùng E để tích năng lượng | Chỉ một lần tính sát thương cho mỗi đòn. Khi đứng cách xa, E cung cấp lực nâng. |
| 22–30 giây | Kích hoạt Q khi đầy, giữ hướng thoát sau cú đánh | Nửa máu đổi nhịp cảnh báo từ 840 xuống 500 ms. Chuông yên thì thử lại bằng R. |

Đây là nhịp thiết kế. Không đặt đồng hồ buộc người chơi phải thắng trong 30 giây.

## Điều khiển đã nối

WASD theo camera. Kéo chuột để xoay, cuộn để gần xa. Shift chạm để né, giữ để chạy. Space nhảy, bấm khi rơi để thử hãm rơi. J hoặc bấm chuột trái đánh ba nhịp. E gọi gió, Q dùng 100 điểm. H ẩn giao diện, R khởi động lại.

Mô phỏng 120 bước mỗi giây, hàng chờ tối đa ba lệnh, tuổi lệnh 150 ms. Né kéo dài 190 ms, miễn sát thương 270 ms. Nhịp dừng 40 ms khi trúng. Hệ trạng thái chuông gồm canh, tiếp cận, cảnh báo, hồi và im. Cơ chế hiện thử riêng một người. Không lấy tốc độ đo ở bài thử CPU làm bằng chứng tốc độ hình ảnh.

## Điều kiện mở rộng

Lượt tải nội dung kế tiếp chỉ mở sau khi sáu góc đều đạt ít nhất 9,5 trên 10, không có lỗi, toàn bộ mẫu đạt 60 FPS và không quá 16,6 ms. Khi đạt mới bổ sung các vai trò còn lại để có tổng cộng ba kiểu chiến binh, ba sân, âm thanh và tay cầm. Mỗi lần chỉ đổi một hệ thống và giữ nguyên ảnh đối chiếu.
