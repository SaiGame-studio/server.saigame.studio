Mở **Games → Matchmaking → Activity** của đúng game. Bấm nút làm mới bên phải sau mỗi bước. Ảnh minh họa dùng dữ liệu mẫu khi A đã vào hàng còn B chưa tìm.

![Một người, một lượt tìm Duel v3, chưa có trận](/tutorial-guides/matchmaking-modes/activity.png)

## 1. Đọc bốn danh sách

- **Queue** đếm một lượt tìm cho mỗi party. Một nhóm hai người làm **Players in Queue** tăng 2 và **Searches in Queue** tăng 1. So sánh **Mode**, phiên bản, **Region / build** và **Expires at**.
- **Rooms** theo dõi phòng. Nếu B không thấy A trong danh sách tham gia, kiểm tra mode, chỗ trống và trạng thái phòng. Muốn vào giữa trận phải bật **Joining a running match**, còn ghế và chưa bắt đầu bỏ phiếu kết thúc.
- **Matches** hiện trận đang chạy. Khi A và B được ghép, tìm trận ở đây và đối chiếu ID với Unity. Một ticket biến mất cũng có thể do hết hạn hoặc bị hủy.
- **Finished** lưu kết quả đóng trận. So sánh `completed` và `aborted`, xem lý do như `mutual_finish` hoặc `all_left`. Nếu có thưởng, kiểm tra trạng thái xử lý riêng và xem **Modes → Match reward** cùng **Event rules**.

## 2. Khoanh vùng lỗi theo dấu hiệu

**Load Modes không có Duel.** Kiểm tra Game ID, môi trường API, **Mode Enabled**, đăng nhập và Gamer Progress. Sao chép lại **Mode Key** thay vì nhập tên hiển thị.

**Hai người đều chờ.** Đối chiếu hai dòng Queue. Nếu khác region hoặc build, hủy rồi tìm lại với cùng giá trị. Nếu cùng điều kiện, xem **Team forming**, số người tối thiểu và kích thước nhóm. **Max Queue Time** quyết định lúc hết hạn. `0` là không giới hạn.

**Ready nhưng chưa bắt đầu.** Với Pooling, trưởng nhóm bấm **Queue in Pool**. Với Room, trưởng phòng bấm **Start Match**. Nếu báo `No current party. Sync first.`, bấm **Sync Once**, kiểm tra danh sách thành viên rồi thử lại.

**Mất kết nối.** Xem `SyncStatus` và `SecondsSinceLastSync`. Sau 15 giây im lặng, ghế có thể xuất hiện trong `disconnected_seats`. Kết nối lại bằng đúng profile trong **Reconnect Window**, bật đồng bộ và kiểm tra lại `match_id`. Kiểm tra `left_seats` nếu đã quá hạn.

## 3. Xác nhận đã hoàn thành

Chạy lại với hai profile khác nhau. Ghi nhận cùng ID trận, khác ghế, cùng thứ tự nước đi và một dòng hoàn tất sau khi cả hai xác nhận. Khi cần hỗ trợ, gửi key, phiên bản luật, thời điểm và mã lỗi. Che token và mã mời trong ảnh.

---

← [5. Gửi nước đi và kết thúc trận HTTP](/tutorials/guides/matchmaking-actions) · [1. Tạo và cấu hình chế độ ghép trận](/tutorials/guides/matchmaking-modes)
