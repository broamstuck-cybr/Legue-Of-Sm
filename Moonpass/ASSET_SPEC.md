# Ngân sách tài nguyên · Lotus

Hệ tọa độ glTF trục Y lên, mét, tỷ lệ đơn vị, gốc tại mặt tiếp xúc, sai số Y tối đa 0,1 mm. Tối đa bốn ảnh hưởng xương trên một đỉnh, cân nặng chuẩn hóa. Nhân vật cao 1,80 ± 0,06 m. Dùng phép hàn tại đường UV để kiểm tra cạnh kín, chiều pháp tuyến, vòng liên kết đỉnh, thể tích vỏ, chỉ số và tam giác suy biến trước khi khởi chạy.

| Phần | Tam giác hiện tại | Mức tối đa |
| --- | ---: | ---: |
| Lotus | 27.176 | 30.000 tính cả đồ mặc |
| Giáp vai phải | 1.416 | 3.000 |
| Hai giáp tay | 272 | 3.000 mỗi chiếc |
| Hai dải khăn | 536 | 3.000 mỗi dải |
| Tổng nhân vật | 29.400 | 30.000 |
| Oracle | 988 | 12.000 |
| Vòm lớn nhất | 2.688 | 3.000 |

Oracle là cơ cấu cứng. Mô-đun này tuân thủ thêm ngân sách 3.000 của kiến trúc. Đầu vào gồm 11 GLB và một WebP nền trời 2.048 × 1.024. Diện tích bộ nhớ phải đo riêng với dung lượng tệp. Sân có 14.626.204 byte trong public, dưới 50 MB.

Dùng ảnh WebP kích thước lũy thừa hai. Nhân vật và đá dùng 1.024, đạo cụ dùng 512. Kiểm tra cùng UV0 cho màu, ILM, pháp tuyến OpenGL, mặt nạ phát sáng. Hiện có kênh dùng màu phẳng cho chi tiết nhỏ. ILM của kho theo thứ tự AO, phản sáng, dải màu. Cần vẽ lại ILM theo từng chất liệu trước khi dùng cho bản cuối. Kiểm tra độ lệch màu hai biên đá không thay thế duyệt trực quan khi lát 3 × 3. Đọc hồ sơ nguồn tại Notices.

Lệnh npm run check thực hiện trước khi build. scripts/validate_assets.py khóa danh sách mô-đun, kiểm tra số liệu gộp, màu đỉnh, thời điểm keyframe, quaternion và morph. Bộ kiểm tra không chứng nhận không xuyên vải trong mọi tư thế.
