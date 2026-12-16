> **Bàn giao ngày 16/12/2026** · Đọc [hướng thế giới mở và bộ tài nguyên](Preproduction/README.md) trước. Nội dung dưới đây lưu mốc cũ. Yêu cầu hiện tại chỉ gồm tài nguyên và ý tưởng.

# Legue Of Sm · Hắc Môn
## Tài liệu thiết kế chiến đấu và hệ thống · 16.12.2026

**Lời hứa với người chơi.** Trên đường lên tháp chuông, người chơi nhận ra đòn của đối phương qua ánh mắt, tiếng kim loại và hướng vai. Một cú lách qua vai, một nhát hất và một lần đổi hướng trên không có thể lật cả trận. Khăn xanh của 1001 chỉ đường chuyển động giữa sân mưa.

Đây là thiết kế cho nhánh RPG. Gói gốc df93358 có sảnh xoay 3D, ba đợt giao tranh trên sân, chế độ ảnh và bản chơi ngoại tuyến. Khám phá thung lũng, đòn nặng chủ động, thế thủ theo thanh và chuyển pha là mục tiêu phát triển. Mọi con số trong cột mục tiêu cần được nghiệm thu bằng replay.

## 1 · Một vòng 30 giây

| Giây | Việc người chơi làm | Phản hồi và lựa chọn |
| --- | --- | --- |
| 0–4 | Theo tiếng chuông qua cổng trăng, chọn sườn trái hoặc bậc giữa | Dải khăn và vệt nước cho biết hướng gió. Đèn tháp đổi từ tối sang hổ phách khi có đường đi |
| 4–9 | Đọc vai lính gác, lướt chéo vào sau lưng | Vệt đỏ thu lại trong 0,59 giây. Âm trầm phát đúng một lần khi khóa hướng |
| 9–14 | Đánh nhẹ hai nhịp, chọn kết thúc mạnh hoặc hất tung | Mép giáp bật bụi, thanh thế giảm, dừng va chạm 5 hoặc 6 bước vật lý |
| 14–20 | Nối hai nhát trên không và đáp xuống ở sườn an toàn | Góc máy nới theo đỉnh nhảy. Đòn cuối kéo cả hai trở xuống, một mục tiêu chỉ trúng một lần mỗi nhịp |
| 20–26 | Dùng Vạn Ảnh khi đủ nộ hoặc giữ nộ cho đợt sau | Năm nhịp cắt. Khi giảm chuyển động, giữ góc máy thường và thời điểm sát thương |
| 26–30 | Gióng chuông đồng, chọn mở đường tắt hoặc tiến đến miếu | Mảnh âm được ghi ngay vào điểm lưu. Khi quay lại, chuông đã đánh không tặng thêm mảnh |

Mốc 30 giây đo độ rõ của một cuộc chạm trán. Không có đồng hồ ép người chơi chạy qua cảnh.

## 2 · Điều khiển và nhịp

| Ý định | Bản nhánh RPG dự kiến | Phản hồi |
| --- | --- | --- |
| Chạy, nhìn và đổi hướng | WASD hoặc cần trái. Kéo chuột hoặc vuốt nửa phải | Chạy theo phương máy quay, chuẩn hóa đường chéo. Chặn camera tại trụ và vách |
| Liên kích | J hoặc chuột trái | Nhát 1–3 dài 290, 310, 450 ms. Chạm đích ở 75, 83, 150 ms. Giữ để nối khi hợp lệ |
| Đòn nặng | K hoặc nút riêng | 550 ms. Khóa hướng khi bắt đầu. Trúng ở 260 ms, phá 38 thế. Có thể đổi từ đòn 2 ở 225 ms |
| Nhảy, né | Space, Shift kèm hướng | Bật 9,2 m/s, trọng lực 25 m/s². Né dài 290 ms, miễn sát thương 260 ms đầu, hồi 640 ms |
| Ảnh Bộ, Thăng Vân, Hồi Phong | Q, F, E trên WASD. Q, W, E trên Cổ điển | Hồi 3, 4,6 và 6,5 giây. Hất tung cho phép hai đòn trên không trước khi chạm đất |
| Vạn Ảnh | R khi đủ 100 nộ | Tốn 100 ngay lúc nhận lệnh. Mốc 175, 375, 575, 775, 958 ms trong 1,15 giây |
| Tương tác | G hoặc chạm biểu tượng chuông khi trong tầm | Bán kính 1,6 m, có đường nhìn. Không tranh phím kỹ năng. Không khóa di chuyển khi ngoài tầm |
| Chế độ ảnh, giao diện, tạm dừng | C, H, Esc | Tạm dừng xóa lệnh giữ. Đóng cửa sổ quay đúng trạng thái trước đó |

**Bộ đệm.** Mô phỏng cố định 120 Hz. Mỗi hành động rời rạc có một chỗ trong hàng đợi, sống đúng 18 bước mô phỏng hoạt động. Lần bấm mới làm mới chính lệnh đó. Trình tự nhận là né, chiêu, đánh, nhảy khi đồng thời. Chỉ tiêu thụ một lệnh hợp lệ mỗi bước. Giữ đánh là trạng thái riêng. Nhả tay, mất tiêu điểm, đổi bố cục và khởi động lại phải xóa lệnh cũ. Thử bấm sớm 17, 18, 19 bước, ở 30/60/144 Hz, có và không có dừng va chạm.

**Tiếp xúc.** Tách thời gian hiển thị khỏi thời gian mô phỏng. Dừng 5 bước cho đánh thường (41,67 ms), 6 bước cho kết thúc mạnh (50 ms). Một nhịp lóe cục bộ chỉ tồn tại qua một khung trình bày, không nhân toàn bộ mô hình thành màu trắng. Vệt chém lấy hai điểm trên lưỡi đã biến dạng theo rig. Bật rung theo lực và tắt hoàn toàn khi giảm chuyển động. Kiểm tra va chạm quét qua cả đoạn đường lướt giữa hai bước. Tại đỉnh lướt 27,9 m/s, bước dài 23,25 cm có thể vượt chi tiết mỏng.

**Chênh lệch với bản gốc.** Hiện src/combat.js đặt thời hạn 190/225 ms và dừng 1,5–6 khung ở 60 Hz. Phải thay và thử riêng từng hệ thống. Số 120 Hz là nhịp mô phỏng.

## 3 · Kẻ địch và trùm

Mỗi địch có nhận biết riêng theo khoảng cách, góc nhìn và tia tới ngực. Phát hiện trong 9 m, mất mục tiêu ngoài 12 m hoặc bị che quá 1,2 giây. Kiểm tra đường tới điểm nhìn cuối trước khi về vị trí. Không đọc nút người chơi. Mỗi đợt chỉ có một suất ra đòn cận chiến ở mức nhập môn.

| Trạng thái | Điều kiện chuyển | Quy tắc quan sát được |
| --- | --- | --- |
| Tuần tra → truy đuổi | Thấy người chơi | Quay đầu trước thân. Nếu đứng kẹt 0,75 giây thì đổi điểm né, sau hai lần về mốc đi được gần nhất |
| Truy đuổi → báo đòn | Trong tầm và còn suất | Lính 590 ms, lãng khách 420 ms, hộ pháp 760 ms. Điểm sáng đỏ ở mắt và âm lượng theo khoảng cách |
| Báo đòn → đánh | Hết thời gian | Giữ trục đã khóa. Lách khỏi đường đánh vẫn né được. Cửa sổ trúng 66–190 ms |
| Đánh → hồi | Hết cửa sổ | Trả suất, để lộ sườn. Chờ 1,12 / 0,83 / 0,69 giây tùy loại |
| Bất kỳ → choáng | Thế về 0, còn máu | Ngừng đòn đang báo, trả suất, choáng 0,85 giây. Sau đó hồi thế và miễn vỡ thế 1,2 giây |
| Bất kỳ → tan biến | Máu bằng 0 | Tắt va chạm và trả suất ngay. Không để xác địch khóa cổng |

Thế tối đa dự kiến 36 / 62 / 120. Đòn nhẹ giảm 9, đòn nặng 38, hất tung 24, đánh sau lưng nhân 1,5. Sau 2,4 giây không trúng đòn, hồi 12 điểm/giây. Đòn thường trúng cho 8 nộ, chiêu cho 6, giới hạn một lần mỗi mục tiêu mỗi nhịp.

**Hộ Pháp Đoạn Nguyệt** có 550 máu. Trên 65% máu, hắn đỡ các nhát cơ bản trực diện. Từ 65% đến trên 30%, chuông vỡ một tiếng, hắn khóa hướng hai lần tách nhau 0,58 giây, chừa nửa sân trống. Ở 30% trở xuống, bóng nguyệt thực quét nền, báo bằng hai vòng khuyết trong 0,9 giây. Đứng vào khe sáng hoặc né qua vành. Sau cú quét có 1,1 giây mở giáp. Mỗi ngưỡng chỉ kích hoạt một lần, xét tử vong trước chuyển pha. Không làm mới máu hay xóa đòn người chơi.

## 4 · Đèo Vọng Nguyệt

| Khu | Đường vào và ra | Mục đích |
| --- | --- | --- |
| Sân mưa | Sảnh ↔ sân ↔ cả hai nhánh | Học xoay camera, nhảy và né. Vòng đồng trên sàn là điểm hồi sinh |
| Vườn phong | Sân ↔ chuông Tây ↔ chân cầu | Phá bình sành để mở đường phụ, gặp lính gác, lấy âm Tây |
| Bậc thác | Sân ↔ chuông Đông ↔ chân cầu | Học hất tung trước lãng khách, lấy âm Đông. Cầu thang luôn đi được |
| Cầu vọng | Chân cầu ↔ miếu khi đủ hai âm | Quãng nghỉ. Dây chuông phản hồi hai âm, không tiêu hao vật phẩm khi mở lối |
| Miếu trăng | Miếu ↔ vòng đấu ↔ sân | Gặp hộ pháp. Thắng mở dịch chuyển về sân và nút xem lại thử thách |

Điều kiện mở lối là hai cờ độc lập. Thử thứ tự Tây–Đông và Đông–Tây, rơi giữa cầu, phá bình trước khi nhận nhiệm vụ, quay lại giữa trận, thoát ứng dụng ngay sau khi gióng chuông. Tìm kiếm trên trạng thái (khu, cờ Tây, cờ Đông, trùm) phải chứng minh mọi trạng thái tới được đều có đường quay về sân và tới kết thúc. Trên đường bắt buộc không có bước nhảy qua vực. Nhánh bí mật chỉ dùng khoảng cách dưới 70% tầm nhảy đo được trong game.

**Tiến trình.** Hai âm mở thử thách và giữ lại qua thất bại. Lần thắng đầu mở một khắc ấn, chọn tăng khả năng phá thế hoặc hồi nộ khi né sát đòn. Đổi miễn phí tại sân, không cộng dồn. Lưu cục bộ có phiên bản, chỉ ghi các cờ hợp lệ và xác nhận phần thưởng bằng khóa duy nhất.

## 5 · Điều kiện bàn giao

So sánh cùng camera và đầu vào, kiểm tra cả hai bố cục phím, cảm ứng dọc, giảm chuyển động, tạm dừng và quay lại. Từng vòng có lưới hợp chuẩn, build sạch, không lỗi trình duyệt hoặc shader, tốc độ trung bình ít nhất 60 FPS và trung bình mỗi khung tối đa 16,6 ms ở cả sảnh lẫn trận. Mỗi trục mỹ thuật, cơ chế và hiệu năng phải đạt 9,5/10 để gọi là hoàn thiện. Đo riêng ảnh tĩnh, replay và thời gian thực.
