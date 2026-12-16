# Đèo Vọng Nguyệt · Kiểm tra bản dựng 3D

**Chưa đạt chuẩn phát hành.** Ba lượt đều bị loại vì hiệu năng. Bản thử có thể chơi từ đầu đến hết một trận. Bản trong gói là bản tái hiện lượt 3 để tìm lỗi. Chưa có bản nào vào best hoặc best_vertical_slice.

## Ảnh máy chạy

| Đối chiếu | Bản cũ | Lượt 3 |
| --- | --- | --- |
| Mặt | ![Mặt nạ](artifacts/baseline/01_face_closeup_sun_rotation.png) | ![Mặt Lotus](artifacts/iter_3/01_face_closeup_sun_rotation.png) |
| Khớp | ![Lưới trước cũ](artifacts/baseline/02_full_body_joints_wireframe.png) | ![Lưới sau mới](artifacts/iter_3/02_back_and_joints_wireframe.png) |
| Combo | ![Combo cũ](artifacts/baseline/03_third_person_combat_combo.png) | ![Combo mới](artifacts/iter_3/03_third_person_combat_combo.png) |
| Sân | ![Cảnh cũ](artifacts/baseline/04_wide_3d_world_gi.png) | ![Sân dưới trăng](artifacts/iter_3/04_wide_3d_world_gi.png) |
| Viền | ![Cũ](artifacts/baseline/05_backlight_rim_silhouette.png) | ![Mới](artifacts/iter_3/05_backlight_rim_silhouette.png) |
| Tuyệt kỹ | ![Vệt cũ](artifacts/baseline/06_ultimate_vfx_impact.png) | ![Vệt mới](artifacts/iter_3/06_ultimate_vfx_impact.png) |

Ảnh 02 cũ nhìn từ trước vì được chụp trước khi đổi yêu cầu. Giữ nguyên ảnh gốc và không nạp lại mô hình cũ. Góc máy, ánh sáng, hướng nhân vật của một số phép so sánh cũng thay đổi. Ảnh 01–06 là tư thế dựng lại bằng lệnh kiểm thử trong engine. Ảnh 00 là lúc chơi bình thường. [Nhật ký trận đánh bằng bàn phím](artifacts/iter_3/playtest.json) ghi nhận sáu đòn trúng, boss từ 150 xuống 0, người chơi từ 100 còn 88 rồi trở về 100 sau khi nhấn R. Phiên này dùng bản HTML đóng gói độc lập, không dùng lệnh tạo dáng.

## Những gì có thể đo

Chromium 158.0.8127.0, Playwright, Linux, Intel Xeon Platinum 8573C, WebGL2, ANGLE Vulkan SwiftShader, khung 960 × 540, tỷ lệ điểm ảnh 1. Không có bộ thích ứng WebGPU trong phiên thử. Không suy diễn hiệu năng máy của Jenny từ máy chủ CPU. Không lấy tần số xuất MP4 làm FPS game.

| Lượt | FPS trung bình | Kết luận |
| --- | ---: | --- |
| [Cảnh cũ](artifacts/baseline/metrics.json) | 1,97 | Lỗi màu đỉnh, phôi cũ đã cách ly |
| [1](artifacts/iter_1/metrics.json) | 1,45 | Giáp trôi, khăn cuộn. Có phiên kiểm tra khác chạy đồng thời |
| [2](artifacts/iter_2/metrics.json) | 2,30 | Low. Giáp và khăn ổn định hơn |
| [3](artifacts/iter_3/metrics.json) | 2,61 | Low. Cổng và trăng tách rõ hơn. Chưa đạt |

Mỗi tình huống đo ít nhất ba giây bằng requestAnimationFrame. Trung bình chung bằng tổng số khung chia tổng thời gian. Các tư thế kiểm tra giữ nguyên khi đo. Bài này không thay thế phép đo khi giao chiến liên tục.

| Lượt 3 | Khung | FPS | ms trung bình | ms P95 |
| --- | ---: | ---: | ---: | ---: |
| Đứng yên | 9 | 2,96 | 338,26 | 422,70 |
| Combo | 8 | 2,57 | 388,61 | 448,70 |
| Toàn sân | 7 | 2,29 | 436,83 | 482,40 |
| Tuyệt kỹ | 8 | 2,61 | 383,63 | 549,50 |

Bốn tình huống đều trượt 60 FPS và 16,6 ms. Không có lỗi JavaScript, console hay shader ghi nhận. Có cảnh báo chuyển WebGL2 và chờ GPU khi đọc điểm ảnh. Trình duyệt báo vùng nhớ JavaScript xấp xỉ 60,3 MB ở đầu và cuối lượt 3. Hai mẫu làm tròn không chứng minh không rò bộ nhớ. Chưa đo VRAM, chuyển màn hoặc thiết bị có GPU rời. Chế độ điện ảnh chỉ được kiểm mở cảnh và cận mặt. Kết quả Low không áp dụng cho chế độ đó.

## Hình ảnh cần sửa

- Mặt có chiều sâu và cử động, nhưng cổ áo thiếu hình khối, giáp vai rộng, lông mi và tóc còn răng cưa. Tóc ngắn chưa đạt búi dài trong [tranh tham chiếu](../TARGET_VISUAL_REF.png).
- Dải khăn có va chạm đơn giản, còn thẳng và dễ xoắn khi quay. Chân sau ở khung chạy cần xem theo cả chu kỳ. Chưa chứng minh tiếp đất đúng ở mọi tư thế hoặc khi bước cầu thang.
- Nhân vật chưa cầm kiếm hữu hình. Hiện chỉ có động tác và vệt sáng theo bàn tay. Boss thiếu chi tiết bề mặt. Đá phản chiếu trời theo hướng nhìn, chưa phản chiếu đầy đủ nhân vật. Ánh sáng nền dùng gần đúng một lần dội sáng. Cây và kiến trúc còn thưa.
- Dữ liệu không đủ để chấm 9,5. Điểm 0 trong quyết định tự động nghĩa là trượt cổng kỹ thuật trước khi duyệt điểm thẩm mỹ.

## Phạm vi còn lại

Giữ một người, một boss và một sân. Ba kiểu nhân vật, ba sân hoàn chỉnh, âm thanh, gamepad, phát hành Tauri và kiểm thử toàn game vẫn chưa thực hiện. Ưu tiên tiếp theo là lấy cùng bộ số liệu trên GPU, xác minh chân khi đổi hướng và sửa riêng các lỗi còn thấy trong cận cảnh.
