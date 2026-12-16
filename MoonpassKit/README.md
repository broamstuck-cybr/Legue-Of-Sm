# Nguyệt triều · Tài nguyên Blender

Mốc độc lập, tách khỏi bản game trên main. Từ gốc kho, dùng Blender 4.3, ImageMagick 7 và Python với NumPy, Pillow. Mỗi lệnh Blender mở một phiên nền mới. Các bản nguồn cũ được giữ nguyên.

```sh
bash MoonpassKit/pack_maps.sh
blender -b --factory-startup --python-exit-code 1 -P MoonpassKit/scarf.py
python3 MoonpassKit/pack_glb.py
```

Mở Build/Nguyet-Trieu.blend. Khăn dùng hai dây xương tám khớp chung một móc, chiều dài khác nhau, động tác gió 90 khung ở 30 hình/giây. Đầu khớp Clasp là điểm buộc vào cổ. Trục đứng trong Blender là Z. Trong glTF trục đứng là Y. Cảnh có ba máy quay cho góc sau, nếp gấp cổ và viền vàng. Nút Key direction trong vật liệu dùng hệ tọa độ thế giới, cần chỉnh theo đèn chính khi đổi cảnh. [Tệp vải](Textiles/) có xuất xứ và cách dùng bốn kênh.

Bản .blend dùng vải 1K. GLB đạo cụ độc lập dùng bốn bản 512 theo quy chuẩn. Khi ghép vào nhân vật, phải tính cả 2.848 tam giác này vào tổng. Đây là chuyển động theo khung khóa. Chưa có mô phỏng va chạm với vai và áo.
