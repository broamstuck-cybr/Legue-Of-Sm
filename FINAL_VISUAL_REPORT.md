# Hắc Môn · Báo cáo kiểm duyệt 01

**Quyết định ROLLBACK.** Nhánh RPG đã chốt thiết kế. 1001 mới chưa được đưa vào game. Hồ sơ này ghi kết quả kiểm tra đến vòng 1. Tranh ý tưởng và hình game là hai nguồn riêng.

## Chuẩn và bản đang chạy

| Bản vẽ gốc của nhánh RPG | 1001 trong bản chơi df93358 |
| --- | --- |
| [![Tranh bốn góc](TARGET_VISUAL_REF.png)](TARGET_VISUAL_REF.png) | [![Mặt trong game](artifacts/baseline/01_idle_front.png)](artifacts/baseline/01_idle_front.png) |

**Khuôn mặt.** Trong game, mái tóc và chân mày còn tạo một dải đen ở chính diện. Lọn bạc, khoảng trán thoáng và đường mắt sáng trong tranh sẽ giúp đọc biểu cảm khi người chơi thu nhỏ máy quay. Cần thử trước ở cùng góc và lúc chớp mắt.

**Trang phục.** Ở góc sau, hai dải khăn đã tách. Tóc và bả vai đang nhập vào nhau ở vùng tối. Thiếu đường chéo ngà ở thân áo, viền giáp trăng và đường tà xẻ dài của bản khóa. Giữ sắc xanh ở khăn làm dấu nhận diện chính.

| Tư thế Vạn Ảnh · lưới Blender | Góc sau · hình game |
| --- | --- |
| ![Chẩn đoán khớp](artifacts/baseline/02_joint_closeup_wireframe.png) | ![Bóng khăn](artifacts/baseline/05_backlight_rim_silhouette.png) |
| **Liên kích, bước 41** | **Sát thương, bước 1225** |
| ![Liên kích](artifacts/baseline/03_mid_combo_slash.png) | ![Đỉnh va chạm](artifacts/baseline/06_vfx_peak_impact.png) |

Ảnh lưới do Blender 5.3 dựng từ đỉnh đã biến dạng trong WebGL tại bước 690. Một tư thế chưa đủ chứng minh khuỷu không bị bó trong cả chuyển động. Ở bước 1225, ánh trắng che ngực đối thủ. Chỉ cho lóe trên vùng tiếp xúc và giữ đường viền đầu, tay cùng chân chống.

![Sân đầu trận](artifacts/baseline/04_wide_arena_gi.png)

Sân có phản chiếu và thác nhìn thấy qua cổng. Các mắt xích phía sau đè lên vùng đầu nhân vật khi dạt sang biên. Thử nghiệm này tách biệt với nhánh nghiên cứu bờ đá. Xa hơn miếu vẫn là cảnh nền.

## Kết quả có thể kiểm tra

- Mốc gốc và SHA gói chơi được lưu trong [metrics.json](artifacts/baseline/metrics.json). Năm ảnh lấy từ canvas game ở High 1280 × 720. Replay theo mô phỏng cố định và chỉ vẽ khung cần thiết. Có 108 kiểm tra CPU đạt. Replay 1.523 bước, 106 HP, hai Vạn Ảnh. Phiên kiểm tra không ghi lỗi trang hoặc console. Bảy giai đoạn shader biên dịch không lỗi trong môi trường phần mềm.
- Lượt đo thời gian thực riêng của cùng gói trên Intel Core 5 120U, Chromium 148, Mesa llvmpipe, WebGL 2 Balanced, cửa sổ 1280 × 720, vẽ nội bộ 1152 × 648. Sảnh 2,97 FPS, p95 383,4 ms. Trận 2,32 FPS, p95 666,7 ms. Không có số đo GPU thật. Trượt điều kiện 60 FPS.
- [Báo cáo gốc](artifacts/baseline/asset_audit.json) ghi 130.182 tam giác cho 1001, 12.382 cho fiend, 39.138 cho ronin và 12.682 cho oni. Giới hạn lần lượt 30.000 và 12.000. Các kiểm tra cấu trúc dùng sai số hàn một phần triệu mét. Lỗi mép hở cần phân biệt mảnh vải để hở có chủ ý với lỗi hình học bằng mắt trước khi sửa.
- [Vòng 1](artifacts/rejected/001/asset_audit.json) thử thu gọn cả bốn bộ trang phục, bảo vệ biến dạng khăn. 15.184 tam giác xuất được cộng 16.162 phần còn lại dự kiến là 31.346, chưa tính dải động. Kiểm tra chặn ở lưới hở, pháp tuyến, chiều cao, tiếp đất và các lớp vật liệu. Chưa tích hợp nên không có FPS hoặc ảnh chạy của ứng viên. Không dùng ảnh bản gốc thay cho bản bị loại.
- **Bước kế tiếp duy nhất** là chia lại lưới mái tóc theo lọn, giữ khoảng trống trước mắt và dành riêng ngân sách cho khăn cùng biểu cảm. Không tiếp tục giảm đều toàn thân.

Chưa có điểm mỹ thuật, cơ chế hay hiệu năng đủ bằng chứng để duyệt. Giá trị 0 trong STATE là mốc khởi tạo.
