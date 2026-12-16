# Quy chuẩn nhập tài nguyên · Hắc Môn

## Giới hạn đơn vị hoàn chỉnh

| Loại | Tam giác tối đa | Kích thước mỗi bản đồ vuông |
| --- | ---: | --- |
| hero | 30.000 | 1.024 hoặc 2.048 |
| enemy | 12.000 | 1.024 |
| architecture | 3.000 mỗi mô-đun | 1.024, nối ô |
| prop | 3.000 | 512 |

Đếm tất cả primitive và mọi bản sao node được vẽ của cùng một nhân vật. Tổng gồm mặt, tóc, khăn, vạt áo và phụ kiện. Tách nhiều GLB không làm tăng ngân sách. Tài nguyên sân đóng gói phải dưới 50.000.000 byte. Kiểm đếm riêng gói HTML và dữ liệu phát sinh khi chơi. Bộ 1001 cũ có phần mặt và phụ kiện sinh khi chạy nên phải đối chiếu cả bản lắp từ công cụ geometry-gate.

## Tọa độ và rig

- glTF 2.0, GLB tự chứa, mét, Y lên, nhìn +Z. Root tại (0,0,0), mặt đế Y=0, dung sai số học 0,1 mm. Chiều cao toàn thân dự kiến 1,80 ± 0,06 m. Áp scale (1,1,1) cho tất cả node, cấm phản chiếu trục. Dùng xương con cho chuyển động.
- Tối đa bốn trọng số dương đã chuẩn hóa mỗi đỉnh. Bộ đọc cũ chỉ chấp nhận hai. Xác nhận tương thích bộ đọc trước khi đưa bộ rig mới vào. Mọi chỉ số xương phải trỏ tới skin đã khai báo. Bật kiểm tra khi tay giơ cao, vặn người, bật nhảy, tiếp đất.
- Tam giác có diện tích dương, không mặt trùng, tọa độ hữu hạn. Gộp các vị trí trùng tại đường nối UV trong từng khối để kiểm tra. Mỗi cạnh có đúng hai mặt ngược hướng, quạt mặt quanh đỉnh phải liên thông, thể tích có dấu dương cho từng vỏ kín. Đóng độ dày cho mép áo và ngọn tóc. Giữ đường may và mép mí khi giảm lưới.
- Đá lót, trụ có rãnh, bậc và vòm dùng lưới 0,5 m với điểm lắp xác định. Gốc ở chân mô-đun. Mặt cạnh ghép tại 0°, 90°, 180° và 270°. Kiểm tra bằng ảnh dải 3 × 3 để nhận diện đường lặp và khe sáng. Va chạm không đi theo gờ trang trí.

## Vật liệu

Các bản đồ cùng cỡ, UV0 và phép biến đổi mặc định. Dùng ảnh WebP hoặc KTX2 nén trong GLB, có khai báo phần mở rộng tương ứng. BaseColor là sRGB. NormalMap tuyến tính +Y theo OpenGL. EmissiveMask điều khiển vùng phát sáng. LightMap/ILM tuyến tính đóng gói R là AO, G là cường độ phản xạ, B là mặt nạ phân dải. Dùng baseColorTexture, normalTexture, emissiveTexture và occlusionTexture của glTF. Khai báo extras.ILM = "AO_SPEC_RAMP" và extras.normalConvention = "OpenGL" trên material. Mô-đun đá có extras.seamless = true sau khi kiểm tra. Metadata chỉ chứng minh khai báo. Soi UV, độ nổi của normal, đường nối và mật độ texel bằng mắt trước duyệt.

## Trình tự

1. Lưu nguồn và quyền sử dụng trong manifest. Đặt file mới trong khu cách ly. Chạy python validate_assets.py --manifest đường-dẫn.json --report báo-cáo.json. Tệp manifest khai báo units, mỗi phần tử gồm id, role, files và provenance. Tên tệp tương đối với manifest.
2. Khi có lỗi, sửa trên bản sao trong Blender. Tính lại pháp tuyến, kiểm tra các viền UV, dọn ảnh hưởng xương, đặt gót ở gốc rồi xuất lại. Không tự động lấp khe mí hoặc xóa xương. Mã thoát khác 0 chặn nhập.
3. Chỉ khi kiểm tra đạt mới đưa vào bản thử chạy game. Sau đó build sạch, kiểm shader, console, mức sử dụng hình học thực và FPS. Ảnh kho lưu mốc gốc là tư liệu lịch sử của mã đã tồn tại.
4. Bản chạy được chấp nhận khi mọi kiểm tra bắt buộc đạt và điểm tăng. Duy trì gói gốc để kiểm tra hồi quy. Một bản đã trượt không được gắn nhãn best.
