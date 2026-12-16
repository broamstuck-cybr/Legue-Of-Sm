# Hắc Môn · Bàn giao thế giới mở

**16/12/2026 · Nhánh `handoff/open-world` · Mốc gốc `a80e202`**

Chủ dự án chỉ yêu cầu chuẩn bị ý tưởng và tài nguyên. Bước này dừng ở tài liệu và mẫu rời. Không có bản chơi thế giới mở mới.

**Hướng đã chốt.** Lấy cảm hứng từ League of Stickman 2 ở ý tưởng dàn tướng, dáng nhận diện và thế giới ánh sáng, bóng tối. Học cách Genshin Impact tổ chức hành động nhập vai góc nhìn thứ ba, tự do đi lại, đổi thành viên và tương tác môi trường. Ưu tiên nhân vật và cảm giác điều khiển cho cả đội. Thiết kế nội dung riêng. Bỏ yêu cầu đánh theo đợt, chạy trong dải hẹp hay buộc nối đòn trên không của bản cũ.

**Hình dung trong một cảnh.** Trước cây cầu gãy, Anh Đào để lại một nụ sương. Người chơi đổi sang kiếm sĩ khăn xanh ngay lúc chạy, lướt qua nụ rồi mở lượn theo luồng khí vừa tạo. Nhìn xuống, họ thấy lối vào sau thác. Tới trại trên cao, cùng mẹo ấy giúp cả đội đổi vị trí khi bị vây. Ai thích đi bộ có thể vòng theo bậc đá và tìm một mảnh ký ức dưới cầu.

| Đọc theo thứ tự | Có gì ở đây |
| --- | --- |
| [01 · Chuyến đi và điều khiển](PLAY.md) | Năm phút đầu, camera, sức bền, đổi người, hai phản ứng dùng cả khi đi đường và giao tranh. Số liệu là gợi ý để thử. |
| [02 · Dàn nhân vật](Roster/) · [CSV](Roster/roster.csv) · [JSON](Roster/roster.json) | 37 hồ sơ ý tưởng, gồm 13 tên studio và 24 phương án mới. Sáu đội hình gợi ý. Chỉ 1001 và 1005 đã ghép với mẫu đối chiếu. |
| [03 · Tranh nhiều góc](Concepts/) · [Bản 1001 mới](../TARGET_VISUAL_REF.png) | 13 bảng tạo hình có sẵn của studio. Trang phục, biểu cảm, cử chỉ đặc trưng. |
| [04 · Kho chuyển động](Motion/) · [Danh sách](Motion/clips.csv) | Hai phôi GLB nam và nữ cùng 47 động tác và một tư thế T, 65 xương mỗi phôi. Đã mở trong Blender. Chưa chuyển sang xương tướng. |
| [05 · Vật liệu](Materials/) · [Âm thanh](Sound/) | Ba bộ vật liệu CC0, 14 ảnh 1K, sáu âm hiệu tự tổng hợp. Chưa nhập vào game. |
| [06 · Nguồn và bài học](REFERENCES.md) | Bài của nhà phát triển, GDC, bảy quốc gia và Nod-Krai, tài liệu Blender và Unreal Engine. |
| [07 · Kiểm tra tệp](SHA256SUMS) | Từ thư mục Preproduction chạy `sha256sum -c SHA256SUMS` trên Linux. |

## Mở đúng nhánh

```sh
git clone --single-branch --branch handoff/open-world https://github.com/broamstuck-cybr/Legue-Of-Sm.git Legue-Handoff
cd Legue-Handoff/Preproduction
```

Bản trên `main` là đấu trường Hắc Môn. Nhánh `rpg/moonpass` giữ vòng nghiên cứu nhân vật cũ. Trong nhánh này, tệp HTML, mã nguồn, video, số đo và lịch kiểm tra ở thư mục gốc thuộc mốc trước. Đọc [hồ sơ cũ](../ASTRA_HANDOVER.md) khi cần truy vết tài sản. Không dùng mục tiêu chiến đấu cũ làm yêu cầu mới. Thứ tự ưu tiên là yêu cầu mới của chủ dự án, tài liệu này, rồi đến các ý tưởng chi tiết.

## Phần còn thiếu

- Chưa có bản đồ mở, bộ điều khiển mới, đổi đội bốn tướng trong game, kỹ năng đã cân bằng hoặc bản dựng UE5 cho hướng mới. Chưa đo FPS. Mục tiêu máy yếu là giữ vẻ đẹp nhân vật và kiểm tra 60 FPS thật khi có bản dựng.
- [Kiểm tra mô hình cũ](../artifacts/baseline/asset_audit.json) còn lỗi. Không coi bốn mảnh GLB của 1001 là nhân vật hoàn chỉnh. Cần kiểm lại lưới, tóc, mắt, trang phục và chuyển động. Thiếu động tác lượn, leo vách liên tục và chuyển tiếp riêng của từng tướng.
- Người tiếp quản có thể dùng Blender để xem phôi trước. Khi chủ dự án giao làm game, đề xuất thử điều khiển 360° trên một đoạn đèo nhỏ trong UE5, giữ tốc độ và hướng nhìn khi đổi bốn người. Đánh giá cảm giác di chuyển trước khi mở rộng địa hình. Bốn vai thử, tên, cốt truyện, hệ và chỉ số vẫn là đề xuất.
- Chỉ gói Quaternius và Poly Haven có ghi chú CC0 riêng. Tranh và nội dung studio thuộc phạm vi dự án. Không kèm dữ liệu trích từ game tham khảo, nhạc thương mại hoặc bộ cài engine.

## Lời nhắn cho người hoặc AI tiếp quản

> Đọc Preproduction/README.md, PLAY.md, Roster/README.md và REFERENCES.md trước. Giữ ý tưởng tướng và thế giới theo tinh thần League of Stickman 2, lấy cảm hứng gameplay từ Genshin Impact. Ưu tiên di chuyển tự do, tương tác thế giới và đổi đội bốn người. Không lấy lối đánh của bản đấu trường làm mặc định. Hiện chỉ chuẩn bị tài nguyên và ý tưởng. Chờ nhiệm vụ mới từ chủ dự án trước khi lập trình hoặc thay bản chơi.
