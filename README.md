> **Bàn giao ngày 16/12/2026** · Đọc [hướng thế giới mở và bộ tài nguyên](Preproduction/README.md) trước. Nội dung dưới đây lưu mốc cũ. Yêu cầu hiện tại chỉ gồm tài nguyên và ý tưởng.

> **Nhánh RPG · Đèo Vọng Nguyệt**　 [Bàn giao Astra](ASTRA_HANDOVER.md) · [Thiết kế 1001](ART_BIBLE.md) · [Chiến đấu](GDD_COMBAT_AND_SYSTEMS.md) · [Kiểm duyệt](FINAL_VISUAL_REPORT.md)
> Tranh bốn góc đã chốt hướng thiết kế. Tệp chơi và trailer bên dưới vẫn thuộc bản đấu trường Hắc Môn.

<p align="center"><sub>B R O A M S T U C K　 S T U D I O　　◆　　C H Ư Ơ N G　 I</sub></p>

<h1 align="center">Legue Of Sm　·　Hắc Môn</h1>

[![Kiếm sĩ khăn xanh đứng trước cổng trăng trong sảnh Hắc Môn](media/hac-mon/lobby-ui.jpg)](https://github.com/broamstuck-cybr/Legue-Of-Sm/raw/refs/heads/main/Legue-Of-Sm.html)

<p align="center"><b><a href="https://github.com/broamstuck-cybr/Legue-Of-Sm/raw/refs/heads/main/Legue-Of-Sm.html">Tải game ngoại tuyến</a></b>　 ◆ 　<a href="#trailer">Xem trailer</a>　 ◆ 　<a href="#choi">Cách chơi</a>　 ◆ 　<a href="#hinh-anh">Đồ họa</a>　 ◆ 　<a href="#studio">Góc phát triển</a></p>

Mưa chưa dứt trên sân đền. Bên kia cầu treo, chuông vọng qua thung lũng. Ba đợt địch đang tiến về cổng trăng.

Bạn điều khiển **kiếm sĩ khăn xanh 1001**. Giữ thế trên nền đá ướt, nối đòn trên không và tích nộ để tung **Vạn Ảnh**.

<a id="trailer"></a>

### Vạn Ảnh　·　Trailer Hắc Môn

<p align="center">
<a href="media/hac-mon/Legue-Of-Sm-Trailer.mp4"><img src="media/hac-mon/van-anh.gif" width="640" alt="Đoạn ngắn từ trận đấu của kiếm sĩ 1001, chọn để mở trailer đầy đủ"></a><br>
<b><a href="media/hac-mon/Legue-Of-Sm-Trailer.mp4">▶ Xem trailer có âm thanh</a></b>　·　<a href="https://github.com/broamstuck-cybr/Legue-Of-Sm/raw/refs/heads/main/media/hac-mon/Legue-Of-Sm-Trailer.mp4">Tải MP4</a>　·　18 giây　·　720p
</p>

Trailer ghép cảnh mở đầu và đoạn giới thiệu 1001 từ các bản thử trước với hai đoạn giao chiến của bản [7d566ed](https://github.com/broamstuck-cybr/Legue-Of-Sm/commit/7d566edc7d3f570463a8465399fcca6230016c32). Âm thanh được dựng bằng bộ tổng hợp của game theo nhịp cắt và các sự kiện trong trận. Video xuất ở 30 hình mỗi giây theo đồng hồ mô phỏng. Tốc độ chơi thực tế phụ thuộc thiết bị.

### Khoảnh khắc trong game

| Kiếm sĩ 1001 | Thung lũng và chiến trận |
| :--- | :--- |
| [![Chân dung kiếm sĩ 1001](media/hac-mon/portrait-angle.jpg)](media/hac-mon/portrait-angle.jpg) | [![Tháp chuông và cầu treo trong thung lũng](media/hac-mon/valley.jpg)](media/hac-mon/valley.jpg) |
| [![Giao diện khi nối đòn](media/hac-mon/combo-ui.jpg)](media/hac-mon/combo-ui.jpg) | [![Khoảnh khắc lấy đà trong Vạn Ảnh](media/hac-mon/ultimate-cutin.jpg)](media/hac-mon/ultimate-cutin.jpg) |

<sub>Ảnh chụp trực tiếp từ bản chơi thử d1fb185 ở mức Cao, 1280 × 720. Thung lũng là cảnh nền của sân đền. Chọn ảnh để xem ở kích thước gốc.</sub>

## Bắt đầu

Mở **Legue-Of-Sm.html** bằng trình duyệt hỗ trợ WebGL 2 và tăng tốc đồ họa. Bản chơi đơn chạy ngoại tuyến ngay trong tệp đã tải, không cần tài khoản hoặc máy chủ.

Phim mở đầu chỉ quay cảnh: bồn đá, cổng trăng, rồi thung lũng. Nhấn **Esc**, **Space**, **Enter** hoặc chọn **Bỏ qua** để vào sảnh. Trình duyệt có thể chặn âm thanh trước lần tương tác đầu tiên. Để xem lại có tiếng, bật âm thanh rồi chọn **Xem lại mở đầu** trong sảnh. Khi bật **Giảm chuyển động**, lần mở trang tiếp theo đi thẳng vào sảnh.

<a id="choi"></a>

## Chơi

- **Sảnh**: kéo để xoay, lăn chuột hoặc chụm hai ngón để thu phóng. **Nhân vật** mở góc xem cận. **Kiếm thuật** thử từng chiêu không cần nạp nộ. **Vào trận** bắt đầu lượt mới.
- **Trong trận**: nhấp chuột trái vào sân để đánh một lần, giữ để nối đòn. Có thể nhảy, nối đòn trên không hoặc né về phía đang di chuyển. Địch báo đòn trước khi đánh. Khi lính gác đỡ đòn trực diện, hãy áp sát từ sau lưng, đánh trên không hoặc dùng kỹ năng.
- **Số sát thương**: bật trong **Cài đặt → Hình ảnh** nếu muốn xem lượng máu mỗi địch thực sự mất. Các đòn sát nhau được cộng dồn. Số tự ẩn khi che khuất động tác hoặc khung hình Vạn Ảnh. Mặc định tắt.
- **Vạn Ảnh**: nhấn **R** khi đầy nộ. Máy quay tiến sát mắt nhân vật trong 0,175 giây rồi mở rộng ngay nhát đầu. Bật **Giảm chuyển động** để giữ góc nhìn thường mà không đổi nhịp đánh.
- **Chế độ ảnh**: thời gian giao chiến dừng. Kéo để xoay; giữ Alt rồi kéo hoặc kéo bằng nút phải để dịch khung. Lăn chuột để thu phóng. **S** tải PNG của khung hình 3D, không kèm giao diện.

| Hành động | Cổ điển (mặc định) | WASD |
| --- | --- | --- |
| Di chuyển | Phím mũi tên | WASD hoặc phím mũi tên |
| Đánh / nối đòn | J, A hoặc chuột trái | J hoặc chuột trái |
| Nhảy / né | Space / Shift | Space / Shift |
| Ảnh Bộ / Thăng Vân / Hồi Phong | Q / W / E | Q / F / E |
| Vạn Ảnh (đầy nộ) | R | R |
| Tạm dừng / trở lại | P hoặc Esc / Esc | P hoặc Esc / Esc |
| Chế độ ảnh / ẩn giao diện / âm thanh | C / H / M | C / H / M |

Đổi bố cục tại **Cài đặt → Điều khiển**. Tách hai bố cục để A và W không vừa di chuyển vừa tung đòn. Trên màn hình cảm ứng có cần di chuyển và nút hành động. Giao diện hẹp được thử bằng trình duyệt; chưa có bản phát hành Android hoặc PC độc lập.

<a id="hinh-anh"></a>

## Hình ảnh

**Auto** tự giảm độ phân giải nội bộ khi máy chịu tải. **Smooth**, **Balanced**, **High**, **Cinema** chọn mức cố định. **Ultra** dùng WebGPU khi thiết bị cho phép; nếu không khởi tạo được, trò chơi trở về WebGL 2 với nhãn mức thực tế. Thử **Smooth** và tắt phản chiếu nếu máy yếu.

**Vân đá nổi** thêm chiều sâu cho vết nứt khi nhìn nghiêng ở mức **Cao**, **Điện ảnh** và **Ultra**. Những mức nhẹ hơn giữ vân bề mặt, tạm tắt hiệu ứng chiều sâu nhưng vẫn nhớ lựa chọn của bạn. **Phản chiếu mặt nước** điều khiển riêng hình bóng trên các vũng nước.

Mục tiêu màu tuyến tính RGBA16F phụ thuộc vào hỗ trợ render-to-float. WebGL 2 có đường dự phòng RGBA8. Dòng **16F** cho biết định dạng trung gian, không phải chế độ màn hình HDR. Hai backend dùng độ sâu đảo, bản đồ bóng, phản chiếu phẳng cho vùng nước, tán xạ màn hình và ánh xạ tông màu ACES Filmic. Ánh sáng gián tiếp tĩnh dùng bản đồ tính trước, **không** phải ray tracing thời gian thực.

<a id="studio"></a>

## Phát triển và kiểm tra

Ngoài bản HTML, mã nguồn dùng Node.js 20+ và npm. Dự án dùng phiên bản phụ thuộc đã khóa. Không cần Blender để dựng lại HTML từ các tệp có sẵn.

```sh
npm ci
npm run build
npm test
npm run verify -- --cpu
```

- `npm test` chạy kiểm thử mô phỏng va chạm, điều khiển, tư thế, máy quay, mép thác và chuyển mức đồ họa không cần trình duyệt.
- `npm run verify -- --cpu` kiểm tra HTML đúng phiên bản nguồn, chạy bộ kiểm thử và đo biến dạng khớp, chuyển động tóc và khăn.
- `npm run verify` chạy thêm biên dịch shader và mở bản HTML ngoại tuyến bằng Chromium trong sandbox. Đặt biến môi trường `BROWSER` thành đường dẫn trình duyệt Chromium nếu không tự tìm thấy. Trên Linux, `NATIVE_ANGLE=0` trả về cấu hình ANGLE mặc định thay vì yêu cầu Vulkan.
- `PROOFS=1 REQUIRE_HDR=1 REQUIRE_WEBGPU=1 npm run verify` yêu cầu cả hai backend và mục tiêu 16-bit, lưu ảnh PNG lấy trực tiếp từ canvas cùng báo cáo tại `evidence/local/`. Các ảnh thử không được đưa vào Git. Đọc lại canvas khác với kiểm tra hiển thị trên màn hình vật lý.
- `node tools/gallery.cjs` chụp giao diện cảm ứng giả lập, theo dõi đòn nối và hai lượt Vạn Ảnh tích nộ từ trận thật. Dùng `TOUCH_DUEL=1 PHONE_WIDTH=320 PHONE_HEIGHT=568 RIGHT_FIRST=1 CHECK_MODAL=1 CUT_FRAMES=1 node tools/gallery.cjs` để kiểm tra khung dọc, đổi hướng và tạm dừng khi tung chiêu bằng bàn phím. Chế độ `PHONE_ONLY=1` thử riêng thao tác chạm, giữ và kéo.
- `TICK_WINDOW=53:72 QUALITY=High node tools/gallery.cjs` chụp 20 khung liên tiếp của Thăng Vân. Mốc 0 là nhịp giao chiến đầu tiên sau chuyển cảnh; hai đầu đều tính, tối đa 240 khung. Mỗi nhịp 1/60 giây chỉ vẽ một lần, lưu PNG ngay trong lần vẽ đó. Báo cáo `witness` kiểm số khung và đồng hồ. Có thể thêm `TOUCH_DUEL=1 REDUCED=1` cho bố cục cảm ứng với bàn phím và giảm chuyển động. Không ghép với `CHECK_SURFACE`: so vật liệu cần vẽ lại cùng trạng thái, còn khi kiểm chuyển động, việc vẽ lại có thể lấy pha rung máy khác. Đây không phải phép đo FPS.
- `INTRO_ONLY=1 CHECK_SURFACE=1 QUALITY=High node tools/gallery.cjs` lấy cùng mốc thời gian của cảnh chậu đá, cổng, thung lũng và tiêu đề ở cả hai khung ngang/dọc. Thêm `PHONE_ONLY=1 QUALITY=Balanced` để chỉ lấy khung dọc ở mức Cân bằng.
- `CHECK_LAYOUT=1 MOUSE_ATTACK=1 node tools/gallery.cjs` giữ chuột từ đòn đầu qua trọn ba đợt giao chiến, kiểm tra vị trí số liên kích và gợi ý phá thủ sau khi hiện xong. Thay `MOUSE_ATTACK=1` bằng `TOUCH_DUEL=1 PHONE_WIDTH=320 PHONE_HEIGHT=568` để chạy lại cùng nhịp phím ở khung dọc có nút cảm ứng.
- `CHECK_SURFACE=1 FLOOR_ONLY=1 SLASH_FRAMES=1 WIDE_ONLY=1 QUALITY=High node tools/gallery.cjs` so sánh cùng một khung hình khi tắt vân đá nổi hoặc phản chiếu. Bài kiểm tra này theo sát 19 khung liên tiếp trong một chuỗi đòn thật, không phải phép đo FPS.
- Thêm `CHECK_RESTORE=1` vào lệnh kiểm tra cả hai backend để thử mất và khôi phục WebGL bằng phần mở rộng `WEBGL_lose_context`, đồng thời đổi cửa sổ ngang → dọc → ngang ở cả WebGL 2 và WebGPU.
- `CHECK_MIRROR=1 npm run verify` mô phỏng một lỗi cấp phát phản chiếu trên mỗi backend khả dụng, kiểm tra cảnh cũ vẫn chạy rồi bật/tắt lại từ giao diện. Một phiên RAF bình thường kiểm tra lưu thiết lập khi tải lại và đổi backend. Lỗi thử không phải sự cố cạn bộ nhớ thật.
- `REQUIRE_WEBGPU=1 COLD_PHONE=1 node tools/gpu-budget.cjs` dùng trình duyệt tạm riêng, theo dõi cấp phát và thu hồi texture/buffer từ lúc mở đến lúc đổi cài đặt, kích thước và backend. Số MiB là dung lượng **yêu cầu qua API**, không phải VRAM thực; khung 375 × 667 là mô phỏng trên máy tính. Không dùng lần đo này để suy ra FPS.
- `CHECK_DAMAGE=1 node tools/playthrough.cjs` kiểm tra số sát thương trong phiên chơi thật, kể cả khi tắt tiếng, giảm chuyển động và tải lại trang. `CHECK_DAMAGE=1 CHECK_OVERKILL=1 WIDE_ONLY=1 node tools/gallery.cjs` thử đòn kết liễu; `CHECK_DAMAGE=1 CHECK_CLEAR=1 TOUCH_DUEL=1 node tools/gallery.cjs` thử nhãn khi tạm dừng, chụp ảnh và ẩn giao diện.
- `node tools/benchmark.cjs` chạy RAF thực trong Chromium sandbox ở 1280 × 720, đo 12 giây sảnh sau khi khởi động và ít nhất 30 giây giao chiến bằng giữ J. Có thể đặt `WIDTH`, `HEIGHT`, `QUALITY`. Không mở thêm tác vụ dùng GPU khi đo. Đây là tải kiểm tra cố định, không phải số đo cho cả game hoặc màn hình thiết bị khác.
- Mở `Legue-Of-Sm.html?diagnostics=1` để đo nhịp khung hình bằng `Legue.timings()`. Mẫu là `[mốc thời gian, độ dài khung tính bằng ms, cảnh, rộng, cao]`, từ vòng lặp trình duyệt. Không suy ra FPS từ video dựng theo bước cố định.
- `?capture=1&quality=High` chỉ dành cho kiểm tra: gọi `Legue.step(sốGiây)` để tiến thời gian. Thêm `&study=character` để xem riêng hoạt họa 1001. Đường dẫn này không thay phim mở đầu mặc định, không ghi cài đặt và không tự chạy.

Mã mô phỏng cố định 120 Hz trong [combat.js](./src/combat.js) không phụ thuộc DOM. Nhịp hình, hiệu ứng và âm thanh nằm ngoài mô phỏng. Xem [quy trình tạo trang phục, mô hình và bản đồ ánh sáng](./art/README.md) trước khi sửa các tệp đã bake. Các phép đo biến dạng không thay thế kiểm tra trực quan va chạm quần áo và mặt đất.

## Nguồn và giấy phép

Tạo hình, bố cục và hoạt họa được dựng riêng. Không có mô hình hay hoạt họa trích xuất từ các game tham chiếu. Các phụ thuộc kèm theo:

- [Three.js](./vendor/three-LICENSE.txt), MIT, dùng cho toán học 3D.
- [Be Vietnam Pro](./vendor/be-vietnam-pro-LICENSE.txt) và [Noto Serif Display](./vendor/noto-serif-display-LICENSE.txt), SIL Open Font License.
- Kết cấu hạt khoáng biến đổi từ **Rock Tile Floor**, Charlotte Baglioni / Poly Haven, CC0. [Chi tiết dẫn nguồn và biến đổi](./assets/textures/mineral-grain-128.credit.json).

Đây là lát cắt có thể chơi để đánh giá, chưa phải game hoàn chỉnh. Các nhân vật phụ vẫn dùng các mức chi tiết khác 1001. Thử nghiệm chế độ hình ảnh không thay cho kiểm tra trên nhiều GPU, điện thoại thật và các kết hợp bàn phím khác nhau.
