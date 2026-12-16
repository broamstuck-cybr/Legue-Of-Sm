# Chuyển động dùng chung cho dàn nhân vật

[Phôi nam](Moonpass-M.glb) và [phôi nữ](Moonpass-F.glb) cùng có **47 động tác và 1 tư thế chữ T** trên bộ xương 65 khớp. Hai tệp chứa cùng danh sách động tác để so sánh dáng người. Đây là phôi nghiên cứu. Chưa có nhân vật hoàn chỉnh hay thao tác điều khiển trong game.

## Chọn động tác để xem

| Mục đích | Số mục | Gợi ý mở trong Blender |
| --- | ---: | --- |
| Dáng đi, chạy, cúi, lăn và bơi | 10 | So sánh `Walk_Loop`, `Walk_Formal_Loop` và `Jog_Fwd_Loop` để chọn nhịp bước và độ vung tay. |
| Nhảy, trượt và leo | 10 | So sánh `Jump_Land` với `NinjaJump_Land` để xem độ hạ hông khi tiếp đất. |
| Tương tác và sinh hoạt | 10 | Xem `Interact`, `Chest_Open`, `Idle_FoldArms_Loop` và `Idle_Lantern_Loop`. Đạo cụ cần làm riêng. |
| Phản ứng | 4 | Xem cách chuyển trọng tâm ở `Hit_Knockback` và cách đứng lên ở `LayToIdle`. |
| Phép thuật | 4 | Nhóm `Spell_Simple` chia riêng lúc chuẩn bị, giữ thế, tung phép và kết thúc. |
| Liên kích | 9 | Đối chiếu `Sword_Regular_A`, `Sword_Regular_B` và hai đoạn cùng tên có đuôi `_Rec` để nghiên cứu khi nào nên kết thúc chuỗi. |
| Tư thế tham chiếu | 1 | `A_TPose` dùng đối chiếu hướng vai và cánh tay. |

**Cách xem.** Trong Blender, đặt 30 hình/giây, chọn File → Import → glTF 2.0 rồi mở một trong hai GLB. Chọn Armature, mở Nonlinear Animation và bấm biểu tượng sao Solo cạnh tên động tác. [Hướng dẫn của Blender](https://docs.blender.org/manual/en/5.2/addons/scene_gltf2.html).

**Cách đọc số đo.** [Bảng 48 mục](clips.csv) ghi thời lượng tính bằng giây. Cả hai GLB đều diễn tại chỗ. Các cột `rm_ref_*` đo chênh lệch vị trí xương gốc từ đầu đến cuối trên bản có dịch chuyển của tác giả, với Y hướng lên và Z hướng tới trước. Ví dụ, bản tham khảo của `Jog_Fwd_Loop` tiến 5 m trong 0,933 giây. Cột `sim_steps_120hz` là thời lượng quy đổi để so các đoạn, không phải tốc độ khung hình đã đo.

## Dùng một bộ xương mà vẫn nhận ra từng người

- **1001 khăn xanh.** Thử tư thế đứng yên, đầu quay theo tiếng chuông rồi vai mới xoay. Hai đuôi khăn cần đường chuyển động riêng để lộ nhịp dừng.
- **1005 ba bím tóc.** So sánh hai cách đáp đất trên cùng một góc máy, thử phương án đứng thẳng sớm hơn để tách đường tóc khỏi lưng.
- **Các tướng khác.** Với mỗi người, chọn một dáng nghỉ, cách chuyển từ chạy sang dừng và một cử chỉ riêng. Xem lại ở góc sau và góc nghiêng khi tắt hiệu ứng. Khi vóc dáng khác nhau, kiểm tra vị trí bàn chân và tầm với của tay.

Khi cần chuyển sang bộ xương khác, xem [hướng dẫn IK Rig của Epic](https://dev.epicgames.com/documentation/unreal-engine/retargeting-bipeds-with-ik-rig-in-unreal-engine). [Ví dụ đối chiếu 1001](retarget-1001.json) ghi tên các chuỗi xương đã so với bốn tệp của dự án, chỉ là tài liệu tham khảo. Chưa thử chuyển động trên tướng hay trong UE5.

## Nguồn và kiểm tra

Quaternius phát hành [Universal Animation Library](https://quaternius.itch.io/universal-animation-library) và [Universal Animation Library 2](https://quaternius.itch.io/universal-animation-library-2). Gói này tuyển chọn từ hai bản Standard theo [CC0 1.0](Quaternius-CC0.txt). [Hồ sơ nguồn](provenance.json) ghi ngày, mã SHA-256 và cách chuyển góc xoay sang phôi nữ mà vẫn giữ chiều dài xương của phôi. Chưa chỉnh riêng điểm chạm tay và chân.

[Blender 5.3](blender-check.json) đã mở hai tệp, kiểm tra thời lượng và tọa độ lưới tại đầu, giữa, cuối mỗi đoạn, tổng cộng 288 mẫu. [glTF Validator](gltf-check.json) báo 0 lỗi, 0 cảnh báo. Các mục thông tin là tọa độ UV có sẵn trên phôi chưa gắn ảnh.
