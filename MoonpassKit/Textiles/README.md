# Nguyệt triều · Lụa của 1001

Họa tiết riêng cho Hắc Môn. Trăng khuyết nằm trên đường sóng, hai đường biên dệt vàng. Mẫu màu do studio tạo bằng công cụ tạo ảnh trong phiên 16/12/2026, nén thành WebP 1024. Không trích xuất hình, vật liệu hay hoạt họa của Genshin Impact.

| Kênh | Cách dùng |
| --- | --- |
| Silk | sRGB. UV0 của tấm khăn. Viền nằm ở hai cạnh, trăng ở vùng v thấp. Không lặp toàn tấm. |
| ILM | Dữ liệu tuyến tính. R là mức che khuất ước lượng của thớ vải, G là cường độ bắt sáng, B là hệ số chọn dải sáng. Không dùng như ARM. |
| NormalGL | Dữ liệu tuyến tính, tiếp tuyến +Y, tạo từ độ nổi ước lượng cục bộ của chỉ. Với quy ước DirectX, đảo kênh xanh lá một lần. |
| EmissiveMask | Đen hoàn toàn. Vải không tự phát sáng. |

Từ thư mục kho, dùng Bash và ImageMagick 7 chạy `bash MoonpassKit/pack_maps.sh` để biên dịch lại ba kênh dữ liệu cùng bốn bản 512 cho đạo cụ độc lập. Bản nguồn 1K phục vụ thử vật liệu nhân vật. Ánh sáng và bóng phải được đánh giá lại khi đổi UV hoặc gắn lên bộ xương đích.
