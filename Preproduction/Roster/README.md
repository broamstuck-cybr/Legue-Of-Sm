# Đèo Vọng Nguyệt · 37 ý tưởng nhân vật

**Bắt đầu với bốn người ở đầu bảng.** Tưởng tượng bạn đang ở lưng đèo, dưới một cây cầu đã gãy. Anh Đào lùi khỏi mép vực, để lại nụ sương. Bạn đổi sang Kiếm sĩ khăn xanh, lướt qua nụ vừa nở để đón gió nâng rồi bẻ lái vào hang. Lưu Ly gõ vòng tay, một nét sáng chạy dọc vách rỗng. Hắc Kỵ đặt bậc đá đúng chỗ nét sáng dừng lại, đánh thức lối đi bằng Địa âm.

Điều đáng thử là khoảnh khắc người trước rời sân mà tác dụng vẫn còn. Người sau kế thừa vị trí, hướng nhìn và cơ hội hành động. Nếu đổi người làm camera giật, hụt mép đáp hoặc xóa mất dấu vừa đặt, hãy sửa bước chuyển ấy trước khi thêm chiêu.

## Ghép đội theo hành trình

Mỗi hàng là một đội bốn người. Hai cột giữa gợi ý thứ tự thao tác. Có thể đảo thứ tự hai hệ trong mỗi cặp. Nếu thiếu một cặp, vẫn nên có đường đi bộ, dây kéo hoặc cơ cấu thay thế.

| Địa hình | Sương + Gió → Gió nâng | Thạch + Âm → Địa âm | Khoảnh khắc cần nhìn thấy |
| --- | --- | --- | --- |
| Đèo gãy | Anh Đào → Kiếm sĩ khăn xanh | Hắc Kỵ → Lưu Ly | Nụ sương ở lại sau khi đổi, khăn chỉ hướng cột khí. Vân đá sáng theo tiếng ngân. |
| Mái ngói | Miêu Ca → Lãng khách đỏ | Xích Dương → Kẻ bạc vàng | Một bóng hát giữ sự chú ý bên dưới. Trên mái, lá đồng rung cạnh nút gốm. |
| Rừng đêm | Trúc An → Miên | Hổ Phách → Dạ Lan | Hơi trà đổi hướng ở chỗ có dòng khí. Nắng phản qua mặt đĩa làm lộ bậc hoa. |
| Đầm sương | Sen Muộn → Bích Lưu | Rêu Non → Tuyết Linh | Lá nhún dưới chân, đàn hạc dẫn sang bãi cạn có đá bám rêu. |
| Bến cát | Phấn Mây → Hồng Tiêu | Cát Vàng → Lam Đăng | Bụi phấn cho thấy bệ đang chạy về phía nào. Đèn quét qua nền cát mới nén. |
| Mỏ ngầm | Giọt Biếc → Vân Xoay | Vành Cam → Chỉ Đỏ | Bọt khí đưa người khỏi giếng. Đôi chuông vang cùng lúc khi tời bắt đầu quay. |

## Phân biệt bằng cảm giác điều khiển

- **Kiếm sĩ khăn xanh** thích hợp để thử tốc độ. Khăn trễ một nhịp khi quay gấp, chân đổi hướng ngay theo người chơi. Thử bẻ lái khi đã rời mép.
- **Anh Đào** giúp thử độ chính xác. Nụ sương nằm đúng nơi chân vừa đứng. Thử lùi rồi đổi người khi nụ còn khép.
- **Lưu Ly** giúp thử ngắm và đọc không gian. Bấm nhanh khi đứng gần, giữ để hướng âm ra xa. Vòng sáng vẫn cho biết âm đã tới đâu khi tắt tiếng.
- **Hắc Kỵ** cho cảm giác có trọng lượng. Bậc đá chạm chân đúng lúc đầu gối hạ thấp. Thử đổi người trên bậc khi áo đá còn đang khép.

## Đọc và bàn giao bảng

Hai tệp `roster.json` và `roster.csv` chứa cùng dữ liệu UTF-8, mỗi dòng là một ý tưởng. Khi nhập CSV, đặt `id` và `partner` ở kiểu văn bản. Lọc theo `partner` để tìm bạn đồng hành cho một nhân vật. Một người có thể hợp nhiều đội.

| Cột | Ý nghĩa |
| --- | --- |
| `id`, `name`, `aspect` | Mã chuỗi, tên làm việc và hệ. Bốn dòng đầu là đội mẫu theo thứ tự 1001, 1005, luuly, hacky. |
| `identity`, `idle` | Dấu hiệu nhận ra từ xa và dáng nghỉ hoặc chuyển động đặc trưng. |
| `skillE`, `burstQ` | Ý tưởng kỹ năng thường và tuyệt kỹ. E và Q là ký hiệu tạm để thảo luận. |
| `explore`, `partner` | Một việc riêng khi đi đường và mã đồng đội có thể ghép hệ. |
| `link` | Mức độ đối chiếu của mã, giải thích bên dưới. |

Bốn hệ đề xuất gồm Gió (`wind`), Sương (`mist`), Âm (`chime`) và Thạch (`stone`). Gió nâng (`updraft`) giúp vượt chênh cao hoặc nâng mục tiêu. Địa âm (`resonance`) có thể đánh thức cơ cấu đá hoặc làm nứt lớp bảo vệ. Mọi kỹ năng, dáng, tương tác và tình huống ở đây đều ở bước thiết kế. Chưa có nhân vật điều khiển được hay số liệu cân bằng trong bộ thẻ này.

## Phạm vi đối chiếu

- **13 dòng đầu** dùng tên làm việc của nhóm. Hai mã `1001` và `1005` đã được nhóm đối chiếu với mẫu tham khảo (`paired`). Mười một tên còn lại dùng mã chữ riêng (`studio`), chưa gán vào mã số nào.
- **24 dòng tiếp theo** là các hướng sáng tác độc lập (`pitch`). Mã số ở đây chỉ để tra cứu. Màu gợi ý cho một nghề, một dáng di chuyển và một công dụng mới. Chẳng hạn sắc vàng có thể trở thành thợ kẹp tóc hoặc người đãi cát.
- Trong bản tham khảo League of Stickman 2 v1.2.7, có 26 mã dạng 1xxx cùng xuất hiện ở hai nhóm tệp chân dung và hoạt họa nhân vật. Bảng giữ đủ 26 mã ấy trong hai nhóm `paired` và `pitch`. Mã chỉ có hoạt họa như `1030` nằm ngoài tiêu chí. Số mã quan sát được chưa xác định số nhân vật chính thức, biến thể hay trang phục. Một số hướng sáng tác có thể cùng xuất phát từ một hình mẫu.
- Bảng chỉ dùng ý tưởng người que, hình khối và gợi ý màu để phát triển dàn nhân vật riêng. Trọng tâm thiết kế là tự do khám phá trong không gian 3D, đổi bốn nhân vật và phối hệ ngay khi di chuyển. Không kèm hình, hoạt họa hay dữ liệu kỹ năng trích xuất.
