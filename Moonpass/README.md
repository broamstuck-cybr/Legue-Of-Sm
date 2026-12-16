# Đèo Vọng Nguyệt · Bản chờ kiểm tra

**Chưa có phiên bản đạt 60 FPS.** [Báo cáo ảnh trước và sau](FINAL_REPORT.md) · [Bàn giao](OVERNIGHT_DEVLOG.md) · [Trạng thái](STATE.json) · [Mỹ thuật](ART_BIBLE.md) · [Tài nguyên](ASSET_SPEC.md).

![Cảnh 3D trên Chromium](artifacts/iter_3/00_live.png)

## Chạy lại lượt 3

Nhánh nghiên cứu lưu ảnh lỗi và bản tái hiện tách khỏi mã đã duyệt. Từ gốc kho, dùng Node 24 và Python 3 với NumPy, Pillow. Lệnh đầu tạo một thư mục mới, kiểm tra hàm băm của mã và sao chép bộ tài nguyên mới. Không nạp tài nguyên cũ.

```sh
node Moonpass/replay.mjs
cd LuneRepro/Moonpass
npm ci
npm test
npm run offline
npm run preview
```

Mở Lune.html bên trên thư mục Moonpass hoặc xem qua địa chỉ Vite. Chọn cấu hình Low bằng ?low ở cuối đường dẫn. Chạy lại với GPU theo hướng dẫn trong OVERNIGHT_DEVLOG.md. Ba lượt thử đều được hoàn tác trên nhánh làm việc cục bộ. Các ảnh và mã trong artifacts chỉ dùng chẩn đoán.

![Mặt Lotus trong trình duyệt](artifacts/iter_3/01_face_closeup_sun_rotation.png)
