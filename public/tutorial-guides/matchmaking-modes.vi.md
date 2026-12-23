Bạn sẽ tạo một trận 1 đấu 1, đưa hai người chơi A và B vào cùng trận rồi kiểm tra nước đi trên cả hai máy. Chuẩn bị một [game trong studio](/tutorials/guides/create-a-studio) mà bạn có quyền chỉnh sửa.

- [2. Kết nối ss-unity và đồng bộ người chơi](/tutorials/guides/matchmaking-unity)
- [3. Pooling – Ghép trận đơn và theo nhóm](/tutorials/guides/matchmaking-pooling)
- [4. Room – Tạo, tham gia và bắt đầu phòng](/tutorials/guides/matchmaking-rooms)
- [5. Gửi nước đi và kết thúc trận HTTP](/tutorials/guides/matchmaking-actions)
- [6. Theo dõi Activity và xử lý lỗi ghép trận](/tutorials/guides/matchmaking-activity)

## 1. Chọn cách vào trận

- **Pooling** phù hợp khi A bấm Tìm trận và muốn gặp một đối thủ bất kỳ. Server ghép các lượt tìm tương thích. Dùng `Duel` cho ví dụ này.
- **Room** phù hợp khi A muốn đấu với đúng người bạn B. A tạo phòng, B vào phòng, A chủ động bắt đầu. Tạo thêm `Friends` ở bài 4 để giữ nguyên cấu hình Duel.

## 2. Tạo Duel và lấy key

1. Mở **Games**, chọn game, bấm biểu tượng hai thanh kiếm **Matchmaking** rồi chọn **Modes**. Game mới có thể chưa có mode nào.

2. Bấm **New Mode**, nhập `Duel` rồi chọn **Create**. Chọn tên vừa tạo trong danh sách.

![Nhập tên hiển thị cho trận đấu](/tutorial-guides/matchmaking-modes/create.png)

3. Bật **Mode Enabled**. Chọn **Pooling** trong **Matching Style** và xác nhận nếu được hỏi. Bấm biểu tượng sao chép cạnh **Mode Key**.

![Chọn Duel và sao chép key ở cột thứ hai](/tutorial-guides/matchmaking-modes/overview.png)

Ảnh web trong loạt bài dùng dữ liệu mẫu trên giao diện local tiếng Anh. `duel` là ví dụ. Nếu tên trùng, key có thể là `duel_2`. Đổi **Mode Name** vẫn giữ nguyên key. Dán đúng key vào cả hai client.

## 3. Cấu hình trận 1 đấu 1

Di chuột lên **Max Players**, bấm bút chì, chọn số chẵn từ 2 đến 16 rồi bấm biểu tượng đĩa mềm để lưu. Bấm **×** để hủy. Trường có ổ khóa chỉ cho phép xem. Bấm **?** cạnh nhãn để xem giải thích.

![Max Players · Save / Cancel](/tutorial-guides/matchmaking-modes/edit.png)

- **Max Players** = 2, **Ready Players to Start** = 2. A phải đợi B. Muốn chơi 2 đấu 2 đủ người, tăng cả hai lên 4.
- **Team Setup** = **Versus**, **Teams per Match** = 2. Kiểm tra **Players per Team** = 1. Với 4 người chia 2 đội, mỗi đội có 2 người. Chọn Co-op để tất cả cùng đội hoặc No teams khi không cần đội.
- **Client Connection** = HTTP. Chọn `turn_based` cho ví dụ đánh bài. **Game Rules** mô tả cách chơi. Game của bạn phải kiểm tra lượt đi và nước đi hợp lệ.
- Giữ **Joining a running match** tắt để cố định hai người. Để **Win Packs** và **Lose Packs** trống khi thử ghép trận lần đầu.

![Cấu hình Duel với hai đội, mỗi đội một người](/tutorial-guides/matchmaking-modes/pool.png)

## 4. Kiểm tra trước khi mở Unity

Kéo xuống **Team forming** và mở **Details**. Với Duel, một người phải chờ, hai người bắt đầu, ba người thì còn một người chờ. Đây là mô phỏng theo cấu hình. Xem **Activity** để biết ai đang thực sự tìm trận.

![Các tình huống khi một, hai hoặc ba người tìm trận](/tutorial-guides/matchmaking-modes/scenarios.png)

Mỗi lần lưu, kiểm tra **Rules Version**. Các lượt tìm và trận đã chạy giữ cấu hình cũ. Nếu đổi luật giữa lúc thử, hãy hủy lượt tìm cũ rồi tìm lại trên cả hai máy.

---

[2. Kết nối ss-unity và đồng bộ người chơi](/tutorials/guides/matchmaking-unity) →
