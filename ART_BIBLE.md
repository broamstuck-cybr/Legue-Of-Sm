# Hắc Môn · Thư họa và chuyển động

![1001, bốn góc và sân trăng](TARGET_VISUAL_REF.png)

**Tranh ý tưởng · bản khóa 01.** Tệp TARGET_VISUAL_REF.sha256 lưu dấu kiểm. Mọi bản chụp thực nằm trong artifacts. Tỷ lệ và họa tiết ở mặt khuất được đối chiếu với góc sau trước khi duyệt. Nếu hai góc trong tranh khác nhau, ưu tiên chính diện cho đường giao vạt, nghiêng cho mũi và cằm, mặt sau cho độ dài tóc và đuôi khăn. Giáp luôn ở vai phải của người mặc.

## 1001 · Kiếm sĩ mang lời hẹn

Người giữ tháp choàng chiếc khăn của sư phụ mỗi lần trời chuyển mưa. Khi đứng nghỉ, tay trái chạm mép khăn, mắt tìm tiếng chuông rồi mới quay đầu. Khi phải chiến đấu, góc miệng thả lỏng, ánh nhìn bám vai đối thủ. Hai dải lụa mở ra trong cú xoay, khép chậm hơn lưng khi dừng.

- **Dáng.** Nam trưởng thành, thanh thoát, cao khoảng 1,8 m. Từ gót đến đỉnh sọ khoảng 7,6 đầu. Bờ vai phải gãy thành ba lớp. Nửa thân trái sáng với một nét chéo hình cánh hạc. Đọc được khăn, búi tóc và vai bất đối xứng khi thu nhỏ toàn thân còn 120 px.
- **Mặt.** Hạ độ gồ ở sống mũi và gò má so với bản gốc, bo chuyển tiếp từ thái dương xuống cằm. Hai mí mở rõ, đầu lông mày có khoảng thở dưới tóc. Giữ nét sắc bằng đuôi mắt và đường mày. Mống mắt xanh ngọc có viền sẫm, vùng dưới hứng trời, chấm phản xạ nhỏ lệch tâm. Chớp khép theo bờ mi. Soi cả hai góc ¾ khi cười nhẹ, tập trung, chịu đòn và trở về bình thản.
- **Tóc.** Chia mái thành ba khối hướng chính rồi tách ngọn cong. Lọn bạc duy nhất nằm bên thái dương phải. Buộc cao bằng trâm trăng khuyết, phần đuôi uốn chữ S. Khe sáng phải tồn tại giữa tóc và khăn khi quay lưng. Chuyển động phụ có độ trễ từ gốc đến ngọn và không đâm qua vai.
- **Trang phục.** Khăn xanh lam quấn chéo hai nếp lớn, hai đuôi dài lệch nhau, viền vàng mảnh dệt vân nước. Vạt ngà thêu một cánh hạc đi từ vai trái xuống hông phải. Tay áo chàm nhăn ở khuỷu, giáp sơn đen có viền đồng và trăng khuyết, đai bản rộng, tua đỏ nhỏ lệch hông, tà xẻ tới gối. Ủng dẻo ở cổ chân. Kim loại phản chiếu theo độ cong, lụa bắt sáng theo thớ, da thuộc chỉ bóng ở cạnh mòn.
- **Góc máy.** Soi trước, nghiêng, lưng và ¾ dưới ánh sáng trung tính trước khi thử ánh sân. Kiểm tra mí lúc chớp, cổ khi ngẩng, khuỷu tay lúc kéo kiếm, đầu gối khi đáp và cổ tay khi hạ đòn. Không che khớp bằng ánh lóe hoặc đổi tiêu cự để tránh lỗi.

## Khóa bốn nhóm màu của sân

| Vai trò | Màu gốc sRGB | Phạm vi |
| --- | --- | --- |
| Bóng chàm | #22233E | Mái tóc, nếp vải, khe sâu của phế tích. Tách tóc khỏi áo bằng sắc tím |
| Đá bazan | #566778 | Sân ướt, trụ, bậc và cầu. Mặt hướng trời sáng hơn mặt đứng |
| Ánh dẫn | #40D9EC và #DBAB63 | Lam cho khăn và lưỡi kiếm, vàng cho biểu tượng trăng và đường đi. Mỗi khung chỉ một điểm sáng chính |
| Đỏ than | #B53C31 | Lá phong, dải chỉ nhỏ và báo đòn. Đỏ chuyển động dành cho nguy hiểm |

Da và ngà là các mức trung tính của nhân vật. Thử ở chế độ thang xám để bảo đảm địch, người chơi và mốc đường phân tách ngay cả khi mất màu.

## Sân và ánh sáng

Tiền cảnh có vài mắt xích và tàn lửa ở rìa ngoài. Trung cảnh là sân đá ẩm, vòng đồng phân đoạn, hai bậc nứt và đèn giấy. Hậu cảnh có cầu dây, thác nước, mái miếu và đỉnh núi lùi dần theo sương. Cổng trăng ôm lấy mái tháp, nhật thực lệch về phải. Dành khoảng trời yên sau đầu 1001. Kiểm tra ở bước 348, 774 và 993, hai hướng nhìn và khung dọc. Không cho đường xích cắt qua mắt.

**Đích shader.** Chiếu sáng tuyến tính với ba dải tối chàm, trung gian và sáng ấm. Làm mềm biên theo kích thước điểm ảnh. Bản đồ khoảng cách có dấu trên mặt dùng hướng sáng trong hệ đầu, tách bóng mái tóc. Sợi tóc và lụa bắt sáng theo tiếp tuyến. MatCap giới hạn ở viền giáp. Nét ngoài dựa trên độ sâu, Fresnel và Sobel theo khoảng cách, loại trừ mí và vùng da trong mặt. Duy trì ánh dội tĩnh cho kiến trúc. Lọc bloom bằng mặt nạ vật liệu riêng cho phù văn, mắt và kỹ năng. Ưu tiên giữ chi tiết da sáng trước hiệu ứng phim, tia sáng và độ mờ hậu cảnh. Dùng khử răng cưa theo ngân sách từng mức.

**Bản gốc hiện có** bóng mặt theo trường khoảng cách, tóc định hướng, ánh sáng tĩnh tính trước, đuôi khăn động và phản chiếu sân. Phải nghiệm thu riêng các phần mới, nhất là ba dải màu, giới hạn bloom, nét viền và khử răng cưa. Giảm phản chiếu, cỡ bóng và hạt trước khi động vào gương mặt.

## Kiểm duyệt

Mỗi ảnh thật lưu tên bản, loại nguồn, khung, camera, backend và kích thước. Ảnh lưới Blender chỉ dùng xem cấu trúc. Bất kỳ khớp bẹp, chân lơ lửng, bóng dính, sáng cháy hoặc thiếu bằng chứng đều chặn duyệt. Chấm độc lập ba trục 0–10, lấy điểm thấp nhất. Không lấy trung bình để che một trục yếu. Đòi hỏi so sánh cùng góc và cùng đầu vào với bản tốt nhất.
