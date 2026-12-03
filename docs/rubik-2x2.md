# Portal Rubik 2×2

Mở `/rubik` từ mục **Giải Rubik 2×2** trong portal. Mặc định là bộ giải 2×2; nút **3×3 · Hướng dẫn cơ bản** mở lại hướng dẫn tham khảo 3×3.

## Sử dụng

Phần **Tập xoay các tầng cơ bản** minh họa R/R′ (phải lên/xuống), U/U′ (trên sang trái/phải), F/F′ (mặt trước thuận/ngược chiều) bằng màu thật trước và sau lượt xoay. Viền nét đứt và mũi tên chỉ tầng cần xoay, nhìn từ mặt trước F. Các thẻ tham khảo là các ví dụ độc lập, cùng bắt đầu từ khối đã nhập; khi chưa nhập đủ, dùng khối sáu ảnh mẫu. Trong khi giải, phần tham khảo lấy trạng thái hiện tại. Phần này tự thu gọn khi chuyển sang kiểm tra và giải khối.

1. Chọn **Dùng 6 ảnh mẫu**, hoặc nhập từng mặt F, R, B, L, U, D. Chọn màu rồi bấm ô để tô. Xác nhận mỗi mặt sau khi kiểm tra.
2. Với ảnh tải lên, chọn ô 1–4 rồi chạm tâm sticker tương ứng trên ảnh. Với camera, đặt bốn tâm sticker vào bốn dấu tròn. Nhận diện màu là ước lượng; bảng màu luôn cho phép sửa lại.
3. Giữ cùng hướng các mặt như hướng dẫn trên màn hình. Cạnh F nằm dưới ảnh U và trên ảnh D. Nếu một ảnh bị xoay, dùng **Xoay ảnh màu 90°** rồi xác nhận lại mặt đó.
4. Khi đủ sáu mặt và khối hợp lệ, chọn **Kiểm tra khối**, đối chiếu F ở trước, U ở trên, rồi **Tìm lời giải cho khối này**.
5. Đối chiếu **Trước** và **Sau** lượt đang hiển thị: cả khối phối cảnh và sơ đồ mặt trước đều dùng đúng màu của trạng thái tương ứng. Xoay theo mũi tên rồi bấm **Đã xoay…**. Các ô màu nhỏ trong toàn bộ lời giải hiển thị mặt F sau mỗi lượt. Có lùi, xem lại từ đầu, chọn một lượt bất kỳ và mô phỏng tự động với nút tạm dừng; màu luôn cập nhật theo lượt đã chọn. Mở **Xem sơ đồ sáu mặt** để đối chiếu cả những mặt khuất ở trạng thái hiện tại.

Ký hiệu U/R/F chỉ vị trí mặt, không chỉ màu. Chiều xoay được tính khi nhìn trực diện vào chính mặt đó. Dấu `′` là ngược chiều; `2` là 180°. Một lượt 180° được tính là một lượt. Không đổi cách cầm cả khối khi làm theo lời giải.

## Bộ ảnh mẫu

Đọc ô theo thứ tự trái trên, phải trên, trái dưới, phải dưới. Ảnh tham chiếu được cắt gọn, nén WebP và lưu trong `apps/frontend/public/rubik/examples/`.

| Mặt | Ảnh theo thứ tự đính kèm | Xoay ảnh theo chiều kim đồng hồ | Màu sau khi xoay |
| --- | --- | --- | --- |
| F · Trước | 6 | 0° | Cam, Đỏ, Vàng, Cam |
| R · Phải | 5 | 0° | Trắng, Xanh lá, Vàng, Đỏ |
| B · Sau | 4 | 0° | Vàng, Trắng, Trắng, Xanh dương |
| L · Trái | 3 | 0° | Cam, Xanh lá, Trắng, Xanh dương |
| U · Trên | 1 | 90° | Xanh lá, Đỏ, Vàng, Xanh lá |
| D · Dưới | 2 | 270° | Đỏ, Xanh dương, Cam, Xanh dương |

Cách ghép lấy ảnh 6 làm F, đối chiếu các màu cạnh lộ ra trong ảnh và kiểm tra tám viên góc. Ảnh không có nhãn hướng gốc; người dùng cần đối chiếu cách cầm với khối thật. Một lời giải của trạng thái này là `R F R F2 U′ F2 U′ R F2` (9 lượt).

## Kiểm tra và bộ giải

- Mỗi màu xuất hiện đúng bốn lần. Các cặp đối diện dùng bộ màu chuẩn: trắng–vàng, đỏ–cam, xanh lá–xanh dương.
- Kiểm tra đủ tám góc khác nhau, đúng thứ tự màu quanh viên và tổng độ xoắn. Không áp điều kiện chẵn lẻ hoán vị của khối 3×3 cho 2×2.
- Bộ giải dùng trạng thái hoán vị/hướng tám viên góc, chọn hướng đích theo góc dưới-trái-sau rồi tìm bằng U/R/F với IDA* và bảng khoảng cách. Các bước được kiểm chứng lại bằng mô hình 24 sticker trước khi trả về.
- Tính toán trong Web Worker để không chặn giao diện. Ảnh người dùng chỉ đọc qua canvas trên thiết bị; màu và các mặt đã xác nhận tự lưu bằng localStorage. Không lưu ảnh tải lên. Khi lưu trữ hoặc camera bị chặn, vẫn dùng được nhập màu và giải mẫu.

Chạy `npm run test:rubik -w @karaoke/frontend` và `npm run typecheck -w @karaoke/frontend`. Kiểm thử bao gồm chiều xoay, lượt đảo, ảnh mẫu, trạng thái góc sai, hai góc đổi chỗ, 100 khối xáo trộn, các hướng toàn khối và nhận diện màu. Kiểm tra trình duyệt thêm Web Worker thật, phát/lùi/tiến, kết thúc đồng màu, lưu sau reload, tải ảnh thật, chặn đầu vào sai, từ chối camera và màn hình điện thoại/iPad/ngang.
