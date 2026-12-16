Game mới chưa có chế độ nào. Mở thẻ Ghép trận không làm thay đổi game.

## 1. Tạo chế độ
Nhấn **Tạo chế độ đấu theo lượt 1v1** một lần. Máy chủ lưu chế độ cho riêng game này, bật chế độ và hiển thị mã tự tạo. Dùng cùng mã cho cả hai người chơi. Ghép trận công khai và mời đấu riêng đều được bật. Thời gian tìm trận là 60 giây, khu vực và nhóm bản dựng là `default`. Chọn **Lưu** sau khi chỉnh sửa để tạo phiên bản luật mới. Nhấn nút tạo lần nữa để có một biến thể riêng. Luật chơi quy định quy mô đội. Máy khách lấy cập nhật qua HTTP.

| Thiết lập | Ý nghĩa |
| :--- | :--- |
| **Bật chế độ** | Người chơi có thể dùng chế độ này. |
| **Trận riêng** | Trưởng party có thể bắt đầu trận chỉ với party của mình. |
| **Ghép trận công khai** | Party và người chơi đơn có thể tìm người chơi khác. |
| **Số đội mỗi trận / Số người mỗi đội** | Ví dụ 2 đội 4 người cho 4v4. Một đội nghĩa là người chơi cùng nhau vào một trận co-op. |
| **Party nhỏ nhất / Party lớn nhất** | Cỡ party được phép tìm trận. |
| **Người chơi đơn được lấp chỗ trống** | Khi tắt, chỉ party đủ một đội mới được tìm trận. |
| **Số người ít nhất / nhiều nhất trong trận riêng** | Giới hạn số người của trận riêng. |
| **Bắt đầu khi còn chỗ trống / Số người ít nhất để bắt đầu** | Phòng có được bắt đầu khi thiếu người không. |
| **Thời gian chờ kết nối lại** | Chỗ của người bị mất kết nối được giữ trong bao lâu. |
| **Giới hạn thời gian tìm trận** | Việc tìm trận kết thúc sau số giây này. |
| **Khu vực chơi / Nhóm phiên bản** | Chỉ người chơi cùng khu vực và cùng nhóm phiên bản mới được ghép với nhau. |

## 2. Cho người tạo phòng đổi thiết lập (chỉ dành cho chế độ bên ngoài)
Bật **Người tạo phòng được đổi thiết lập**, rồi chọn những thiết lập họ được đổi. Giá trị của họ phải nằm trong khoảng bạn đặt. Trận có thiết lập bị đổi được đánh dấu là custom.

## 3. Dùng trong game
Trong Unity SDK, thêm component **Matchmaking** dưới **SaiServer**, gọi `StartSync()` sau khi đăng nhập, rồi dùng `CreateParty`, `SetReady`, `StartSearch`, `QuickPlay` hoặc `StartPrivateMatch`. Mỗi người chơi chỉ có một trận đang hoạt động trong mỗi game.

> Trận theo lượt chuyển thẳng sang `in_progress`. Duy trì `StartSync()`, nhận `OnTurns` và gửi nước đi công khai bằng `SubmitTurn`. Mỗi nước đi gia hạn thời gian kết nối lại thêm 24 giờ. Game của bạn quy định nước đi hợp lệ. Các chế độ khác vẫn cần dịch vụ phòng xác nhận trong 60 giây.
