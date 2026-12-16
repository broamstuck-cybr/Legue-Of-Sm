# Vân Ca · Đèo Vọng Nguyệt

[Đích tạo hình](../TARGET_VISUAL_REF.png) là tranh để đối chiếu. Ảnh chạy thật ở artifacts/iter_3. Khoảng cách dễ nhận ra nhất là thiếu tóc buộc dài, áo choàng xếp lớp, nếp lụa, hoa văn ở gối và ủng. Giữ dáng thanh, ngón tay có khớp, ánh nhìn lạnh, chỏm tóc có khối ở gáy và hai tà xanh riêng. Tỷ lệ mục tiêu 7,5 đầu cần được kiểm bằng mặt cắt từ cằm đến đỉnh sọ, loại phần tóc nhô cao.

| Nhóm màu | Tham chiếu | Vai trò |
| --- | --- | --- |
| Chàm | #22233E | Nếp áo, tóc, bóng sâu |
| Đá xanh | #566778 | Khối cổng, nền ẩm, sương xa |
| Lam và vàng | #40D9EC, #DBAB63 | Dải lụa, mép vải, đường chỉ hướng |
| Đỏ than | #B53C31 | Lõi chuông, tín hiệu nguy hiểm, điểm lá |

## Trình tự đọc cảnh

Khi đi từ phía nam, hai tà khăn báo hướng chạy. Lõi chuông phải tách khỏi bóng đầu nhân vật. Vòm xếp lớp dẫn đến mặt trăng. Đèn nhỏ dẫn mắt vào giữa, giữ độ tương phản thấp hơn nhân vật. Trời là họa tiết nền xa do studio tạo. Nền sân, bậc thang, lan can, cột, vòm và đèn là lưới 3D.

## Hướng nghiên cứu

- [Bài trình bày GDC của Haoyu Cai](https://www.youtube.com/watch?v=-JFyAdI_rO8) đặt thiết kế nhân vật và cảnh trong cùng quy trình sản xuất. Duyệt bóng dáng từ camera thật rồi mới quyết định mật độ chi tiết.
- [Bộ ví dụ Three.js](https://github.com/nicksonthc/ghibli-threejs) và [Three VRM](https://github.com/pixiv/three-vrm) gợi ý cách tách vật liệu, bầu trời và hậu kỳ. Bản thử nạp GLB chuyển đổi sẵn. Dải khăn có bộ giải Verlet riêng.
- [StarRailNPRShader](https://github.com/stalomeow/StarRailNPRShader), [NiloCat](https://github.com/ColinLeung-NiloCat/UnityURPToonLitShaderExample), [Anime Shader](https://github.com/ZaneAtega/Three-js-Anime-Shader) và [CelShaderURP](https://github.com/Gaolingx/GenshinCelShaderURP) được khảo sát về biên sáng, vùng mắt và chuyển bậc màu. Dùng TSL do studio viết, không nhập texture hay nhân vật từ các trò chơi tham khảo.
- Bản thử điện ảnh dùng đường cong kiểu Uchimura, ngưỡng HDR cho bloom nhiều mức, viền theo độ sâu, tán sắc khi trúng, mờ nhẹ theo khoảng cách. Đó là xấp xỉ. Chưa có mặt nạ phát sáng riêng cho từng vật thể, bóng SDF vẽ tay hay tia thể tích thật. Ánh sáng phản hồi từ nền được tích phân vào lưới 17 × 6 × 17, chưa tính che khuất đầy đủ.
