> **Bàn giao ngày 16/12/2026** · Đọc [hướng thế giới mở và bộ tài nguyên](Preproduction/README.md) trước. Nội dung dưới đây lưu mốc cũ. Yêu cầu hiện tại chỉ gồm tài nguyên và ý tưởng.

# Astra · Bàn giao Legue Of Sm

**Bắt đầu ở nhánh `rpg/moonpass`.** Đọc tệp này cùng [STATE.json](STATE.json), [nhật ký](OVERNIGHT_DEVLOG.md), [GDD](GDD_COMBAT_AND_SYSTEMS.md), [mỹ thuật](ART_BIBLE.md) và [quy chuẩn](ASSET_SPEC.md). Yêu cầu mới của chủ dự án thay thế ưu tiên cũ trong .studio. Dùng `git log -1` và `git ls-remote origin refs/heads/rpg/moonpass` để xác nhận mốc thực tế.

## Bản nào được giữ

- Nhánh main tại df93358 giữ bản đấu trường Hắc Môn, bản chơi 7d566ed. SHA-256 HTML là `7b5bed0075ad317aba9717432809a2e556974a32f0f1967dbbcf24791f1b89f2`. Nhánh art/hac-mon-court-edge ở 130a36e đang chờ GPU, không tự nhập vào bản RPG.
- Nhánh RPG có bản khóa 7bd28fb và ba tài liệu 5d7ea98. [Tranh bốn góc](TARGET_VISUAL_REF.png) là chuẩn thiết kế. Không dùng nó làm bằng chứng chất lượng chạy game. Bản chơi trên nhánh vẫn là gói gốc cho đến khi một ứng viên vượt kiểm tra. Không tự chuyển sang dự án khác.
- [Đối chiếu thực](artifacts/baseline/metrics.json) và [lỗi tài nguyên](artifacts/baseline/asset_audit.json) thuộc vòng 0. Chưa có bản đủ điều kiện trong artifacts/best. Đọc STATE trước khi đánh số vòng.

## Ưu tiên kế tiếp

1. Thiết kế lại kiếm sĩ 1001, luôn giữ hai dải khăn xanh. Mái tách khỏi mắt, một lọn bạc bên phải, tóc buộc cao, trâm trăng, vai giáp phải, vạt ngà cánh hạc, tua đỏ. Dùng nhân vật nguyên bản, giữ đường nét qua trước, sau, nghiêng và ¾. Tránh ghép cơ thể từ khối hoặc dán ảnh mặt. Kiểm tra từng chi tiết trong [ART_BIBLE.md](ART_BIBLE.md).
2. Chỉ dùng phôi có quyền chỉnh sửa. Kiểm tra tình trạng Blender và kết nối sinh 3D. Trong lượt tạo mốc chỉ dùng được Blender cục bộ 5.3. Không gửi tệp riêng hoặc phát sinh phí khi chưa có quyền. Nếu thiếu dịch vụ sinh phôi, thử tối ưu lưới studio sẵn có trong khu cách ly. Kiểm soát cả tóc, mắt và khuỷu. Bốn GLB hiện 114.020 tam giác, mã ghép thêm 16.162. Tổng 130.182 so với trần 30.000. Gót hiện cao 3 mm, đỉnh tóc 2,014 m. Trần địch 12.000 mỗi nhân vật và kiến trúc 3.000 mỗi mô-đun. Chưa có bộ bản đồ NPR đồng bộ.
3. Đường đi dài hạn là action RPG nguyên bản, góc nhìn người thứ ba. Hai âm chuông mở miếu, có tuyến phụ, nhịp chiến đấu liên hoàn và trùm ba pha. GDD là đích phát triển. Bản cũ dùng hàng đợi 190/225 ms, đích 150 ms. Đừng đánh dấu xong chỉ vì có tài liệu.
4. Giữ chất lượng art trước số lượng. Đo thiết bị thật trước kết luận hiệu năng. Ở máy kiểm tra hiện tại llvmpipe chạy trên CPU, không có GPU phần cứng được cấp cho tiến trình. Gói cũ ghi 2,97 FPS sảnh và 2,32 FPS giao tranh ở Balanced. Không suy tốc độ từ replay 60 Hz hoặc đoạn phim.

## Chạy lại từ bản sạch

```sh
git status --short --branch
git fetch origin rpg/moonpass
git log -5 --oneline
sha256sum -c TARGET_VISUAL_REF.sha256
sha256sum Legue-Of-Sm.html
npm ci
python3 -m venv .venv-qa
.venv-qa/bin/python -m pip install -r tools/requirements-art.txt
.venv-qa/bin/python validate_assets.py --report evidence/local/audit.json
```

Kiểm tra cuối ở mốc gốc phải thoát 1 vì có lỗi thật. Đối với ứng viên mới thì dừng tại lỗi đầu tiên. Đầu vào thử đặt ngoài assets và kiểm riêng bằng `--manifest`. Với bản đủ điều kiện, kiểm tiếp lần lượt trong worktree riêng, đặt BROWSER trỏ tới Chromium có tăng tốc đồ họa và BLENDER trỏ tới Blender nếu cần.

```sh
node tools/build.cjs
node tools/verify.cjs --cpu
node tools/check-shaders.cjs
QUALITY=Balanced node tools/benchmark.cjs Legue-Of-Sm.html > evidence/local/timing.json
RPG_PROBES=1 node tools/geometry-gate.cjs --native evidence/local/probe Legue-Of-Sm.html
blender -b --factory-startup -Y --offline-mode --python-exit-code 2 --python tools/view-geometry.py -- "$PWD/evidence/local/probe" "$PWD/evidence/local/wire" r-cast:wire:1001
```

Tạo đường dẫn kết quả mới mỗi lần. Replay cũ có 1.523 bước, hai Vạn Ảnh và thắng còn 106 HP. Khi đổi cơ chế, kiểm lại toàn bộ chuỗi trước khi cập nhật chữ ký. Không sửa chữ ký để làm bài kiểm tra tự đạt.

## Quy tắc tiếp quản

- Mỗi vòng một hệ thống. Chốt SHA, tạo worktree tách rời sạch. Lưu báo cáo và trạng thái ngoài vùng hoàn tác. Nếu có thay đổi từ người khác hoặc phiên đang chạy, không ghi đè. Mọi thao tác dọn bỏ chỉ trong worktree dùng một lần tự tạo.
- Lưới, build, console và shader phải sạch. Sảnh và trận đều phải đạt ≥60 FPS và trung bình ≤16,6 ms trên máy thật. Ảnh cố định và ảnh wireframe phải đúng góc. Điểm mới phải tăng. Khi trượt, bỏ bản thử, tăng số lỗi trong STATE và ghi cách đổi hướng sau ba lần cùng lỗi. Không thay folder best bằng bản trượt.
- Chỉ dùng `iter_<N> score=<X> fps=<Y>` cho ứng viên đạt. Mỗi mốc tài liệu, công cụ và bằng chứng có commit riêng mô tả rõ. Cập nhật ASTRA_HANDOVER, STATE và OVERNIGHT_DEVLOG khi có thay đổi. Push ngay sau từng mốc, kiểm lại SHA từ remote, không force push. Không chờ đến khi hết hạn mức mới bàn giao. Đích hoàn tất là từng trục mỹ thuật, gameplay và hiệu năng đều từ 9,5/10.

## Cập nhật · vòng 1

Mốc QA 3010293 đã có đủ [sáu ảnh và số đo](artifacts/baseline/metrics.json). Từ mốc này, vòng 1 thử giảm lưới đều trong Blender rồi bị loại trước khi đưa vào game. Đã dọn bản thử tách rời và giữ [báo cáo](artifacts/rejected/001/asset_audit.json). Chưa có thay đổi nào với HTML. Đọc [kiểm duyệt](FINAL_VISUAL_REPORT.md). **Việc tiếp theo chỉ xử lý mái tóc theo từng lọn**. Dành riêng tam giác cho mặt, chừa khoảng trán và lọn bạc phía phải. Không lặp giảm đều toàn trang phục.

## Chạy cổng kiểm tra · sau aeaca11

Chạy `.venv-qa/bin/python tools/test-rpg-gate.py` để thử chín trường hợp dữ liệu. Sau đó trong worktree ứng viên mới, chạy `.venv-qa/bin/python tools/rpg-gate.py ../review-002` với thư mục kết quả bên ngoài chưa tồn tại. Cổng tự dừng ở tài nguyên, build, shader, hiệu năng rồi replay và Blender theo thứ tự. Mã 1 cùng thông báo `rejected before packaging` là kết quả dự kiến khi chạy với tài nguyên cũ. Bản gốc không bị ghi đè. Điểm kết thúc thành công của công cụ là chờ đánh giá hình ảnh độc lập. Chỉ kiểm duyệt thật mới được cấp điểm và thay bản tốt nhất.

Trạng thái bàn giao hiện tại là 1 lần thử lưới thất bại, 0 bản mới được duyệt. Các phép thử công cụ không tính thành vòng mỹ thuật. Giữ nguyên thứ tự ưu tiên mái tóc, mắt, lớp áo và chỉ sau đó mở rộng bản đồ.
