# Bàn giao · 16 tháng 12 năm 2026

Nhánh nghiên cứu study/moonlit-courtyard của broamstuck-cybr/Legue-Of-Sm. Không đổi main. Hãy đọc FINAL_REPORT.md và STATE.json trước. Không nạp lại thư mục _deprecated. Bộ cũ chỉ được giữ làm lịch sử. Hướng sáng tạo là một game hành động độc lập của Vân Ca.

1. Đã chạy bộ ảnh gốc, lộ lỗi dữ liệu màu đỉnh và tạo hình. Cách ly Veil, Tide, địa hình, trời và bộ tạo cũ khỏi bản dựng thử.
2. Nạp nguồn VRoid beta CC0 khác, dùng Blender 4.3.2 xử lý 83 lọn tóc. Khép kín bề mặt, ghép chuyển động Quaternius lên xương mới, thêm Blink, Angry, Joy. Không có kết nối Meshy hay Blender MCP trong phiên. Dùng Blender nền và Playwright cục bộ.
3. Thiết kế mới 7 mô-đun cứng tính cả Oracle. Ánh dội xấp xỉ từ nền, sương, phản chiếu trời và vật liệu phân lớp. 11 GLB qua kiểm tra. Chụp đủ sáu góc cùng cảnh điều khiển thực cho mỗi lượt.
4. Hoàn tác các thử nghiệm runtime trong kho Git tạm sau mỗi lần không đạt. Chỉ ghi lịch sử tài nguyên, ảnh và báo cáo. Không tạo commit điểm cao giả. Bản tái hiện của lượt 3 lưu riêng. Ảnh trong hai thư mục best vẫn trống.
5. Sau lần trượt thứ ba do cùng giới hạn CPU, đổi cách kiểm tra. Ưu tiên GPU thật, giữ ảnh SwiftShader để phát hiện lỗi hình. Khi đo trên máy có màn hình, chạy HEADFUL=1 LOW=1 npm run probe -- iter_4 rồi python3 scripts/decision.py iter_4. Kiểm tra renderer, device, thời gian khung, log và cả sáu ảnh. Không ép phần mềm báo là GPU. Khi quay lại với GPU, đo thêm vòng chiến đấu động.

GitHub có thể chạy lại bằng node Moonpass/replay.mjs ở gốc nhánh. Gói ZIP đã giải nén sẵn mã kiểm tra. Mỗi thay đổi chỉ tập trung một hệ thống. Dùng bản sao Git riêng cho từng lượt, lưu ảnh và nguyên nhân ra ngoài trước khi hoàn tác. Tuyệt đối không dọn kho đang có việc của người khác.
