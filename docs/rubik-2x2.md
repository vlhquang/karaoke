# Portal Rubik 2×2

Mở `/rubik` từ mục **Giải Rubik 2×2** trong portal. Giao diện gồm bốn bước. Các ô màu chỉ hiển thị màu; tên màu vẫn có trong nhãn hỗ trợ trình đọc màn hình.

## Bước 1 — Quét liên tiếp sáu mặt

Thứ tự thao tác: **Trên → Trước → Trái → Trái → Trái → Dưới**.

| Lần quét | Mặt được lưu | Cách cầm |
| --- | --- | --- |
| 1 | Trên (U) | Cạnh dưới của ảnh giáp mặt trước sẽ chụp ở lần 2. |
| 2 | Trước (F) | Trở về cách cầm ban đầu, giữ mặt trên ở trên. |
| 3 | Phải (R) | Quay cả khối sang trái 90° để mặt bên phải tiến ra trước. |
| 4 | Sau (B) | Tiếp tục quay cả khối sang trái 90°. |
| 5 | Trái (L) | Tiếp tục quay cả khối sang trái 90°. |
| 6 | Dưới (D) | Nghiêng để mặt dưới hướng vào camera. Đặt cạnh giáp mặt trước ban đầu ở trên ảnh. |

Camera tự nhận diện vùng sticker và cập nhật bốn màu trên khung quét cùng bảng màu bên cạnh. Bấm **Lưu mặt này · Tiếp theo** để lấy màu từ khung hình hiện tại, lưu bốn ô và chuyển mặt. Camera giữ nguyên một phiên trong suốt sáu mặt, tự tắt khi sang bước 2 hoặc rời màn hình quét.

Có thể **Chọn ảnh** cho từng mặt. Màu được nhận diện tự động, không cần chạm bốn điểm. Dùng **Xoay ảnh 90 độ** nếu ảnh sai hướng. Trong **Chỉnh lại màu nếu cần**, chọn màu rồi chạm ô để tô; khi chỉnh tay, cập nhật màu từ camera tạm dừng để không ghi đè phần vừa sửa.

Nhận diện dùng ngưỡng màu/độ sáng và vùng sticker gần vuông. Đặt trọn mặt khối trong khung, đủ sáng và tránh phản chiếu; kiểm tra bốn màu trước khi lưu. Màu đã lưu tạo thành ảnh màu thu nhỏ của mỗi mặt và tự lưu trên thiết bị. Không lưu hoặc tải ảnh/camera của người dùng lên máy chủ.

## Bước 2 — Xem khối 3D

Kéo mô hình 3D để nhìn đủ sáu mặt, hoặc dùng các nút đổi góc nhìn và đặt lại. Mô hình dùng sáu mặt thật với đủ 24 ô màu, hoạt động qua CSS 3D, không cần WebGL.

Sơ đồ trải phẳng giúp đối chiếu từng mặt. Bấm tên mặt để quay lại quét lại mặt đó. Chỉ sang bước 3 khi đã lưu đủ sáu mặt và trạng thái hợp lệ.

## Bước 3 — Chọn mặt chính

Chọn một trong sáu mặt đã quét làm mặt hướng về bạn; có thể chọn lại mặt đặt ở trên. Mô hình, vị trí sticker và lời giải cùng chuyển sang cách cầm này. Chọn **Tạo hướng dẫn xoay** để tính lời giải riêng.

Việc chuyển hướng dùng tọa độ sticker, gồm cả góc xoay của mỗi mặt. Hỗ trợ đủ 24 cách cầm hợp lệ. Giữ cách cầm này trong toàn bộ hướng dẫn.

## Bước 4 — Cuộn xem các nhóm xoay

Toàn bộ lượt xoay hiển thị sẵn, chia thành nhóm tối đa ba lượt. Thực hiện từ trái sang phải và từ trên xuống. Không có nút Next, phát tự động hoặc thao tác xác nhận bắt buộc giữa các lượt.

Mỗi lượt có mô hình màu trước/sau, hình chỉ hướng nhìn từ mặt chính, màu mặt trước sau lượt đó và sơ đồ đủ sáu mặt có thể mở để đối chiếu. Các nhóm chỉ chia chuỗi lời giải thành đoạn ngắn để dễ làm theo; không giả định hoàn thành một tầng ở cuối từng nhóm.

Ký hiệu U/R/F chỉ vị trí mặt, không chỉ màu. Chiều kim đồng hồ được tính khi nhìn trực diện vào chính mặt đang xoay. Dấu `′` là ngược chiều; `2` là 180°. Một lượt 180° được tính là một lượt.

## Bộ sáu ảnh mẫu

Nút **Dùng 6 ảnh mẫu** nạp sẵn màu và mở bước 2. Bộ ảnh tham chiếu đã cắt gọn, nén WebP tại `apps/frontend/public/rubik/examples/`.

| Mặt | Ảnh theo thứ tự đính kèm | Xoay ảnh theo chiều kim đồng hồ | Màu: trái trên, phải trên, trái dưới, phải dưới |
| --- | --- | --- | --- |
| F · Trước | 6 | 0° | Cam, Đỏ, Vàng, Cam |
| R · Phải | 5 | 0° | Trắng, Xanh lá, Vàng, Đỏ |
| B · Sau | 4 | 0° | Vàng, Trắng, Trắng, Xanh dương |
| L · Trái | 3 | 0° | Cam, Xanh lá, Trắng, Xanh dương |
| U · Trên | 1 | 90° | Xanh lá, Đỏ, Vàng, Xanh lá |
| D · Dưới | 2 | 270° | Đỏ, Xanh dương, Cam, Xanh dương |

Cách ghép lấy ảnh 6 làm F, đối chiếu màu cạnh lộ ra và kiểm tra tám viên góc. Với mặt chính F, trên U, một lời giải là `R F R F2 U′ F2 U′ R F2` (9 lượt).

## Bộ giải và kiểm tra

- Mỗi màu có đúng bốn ô. Cặp đối diện theo bộ màu chuẩn: trắng–vàng, đỏ–cam, xanh lá–xanh dương.
- Kiểm tra tám góc khác nhau, thứ tự màu và tổng độ xoắn; không áp điều kiện chẵn lẻ hoán vị của 3×3 cho 2×2.
- Bộ giải IDA* trong Web Worker; kiểm chứng lại toàn bộ sticker trước khi hiển thị.
- Màu, mặt đã lưu, mặt chính và cách cầm được lưu trong `portal-rubik2-draft-v2`. Tự chuyển bản nháp v1 sang luồng mới; không cần quét lại dữ liệu hợp lệ. Khôi phục bước 2 hoặc 3 sau tải lại.

Chạy `npm run test:rubik -w @karaoke/frontend` và `npm run typecheck -w @karaoke/frontend`. Kiểm thử gồm chiều xoay, ảnh mẫu, góc sai, 100 khối xáo trộn, đủ 24 cách cầm, tính tương đương của lượt xoay khi đổi hướng, nhận diện mặt nằm ngoài tâm ảnh và loại nền tối. Kiểm tra trình duyệt thêm quét liên tiếp bằng camera, sáu ảnh tải lên, tự lưu, giải phóng camera, xoay 3D, chọn mặt chính, tất cả thẻ hướng dẫn và bố cục điện thoại/iPad/ngang.
