Trò chơi mới chưa có chế độ nào. Nhấn **Tạo chế độ 2 người** để lưu rồi sao chép mã. Thời gian tìm trận mặc định là 60 giây. Khu vực và nhóm bản dựng đều là `default`.

Dùng biểu tượng bút chì để đổi số người chơi (2–16), cách chia đội, số đội mỗi trận hoặc luật chơi. Chọn không chia đội, hợp tác (tất cả cùng một đội) hoặc đối kháng (các đội bằng nhau). Các lượt tìm trận và trận đang diễn ra giữ nguyên cài đặt.

Luật chơi chỉ là nhãn cho biết chế độ được thiết kế để chơi theo kiểu nào. Máy chủ không kiểm tra gameplay: chỉ kết nối người chơi, quản lý danh sách người chơi và lưu hành động của trận theo thứ tự nhận được. Game tự quyết định đến lượt ai và nước đi nào hợp lệ. Chế độ bên ngoài cần dịch vụ phòng.

## Unity SDK

Dùng chung mã cho mọi người chơi. Xác định người chơi bằng `seat`; người chơi có thể cùng đội hoặc không có đội. Gửi hành động bằng `SubmitAction` và áp dụng các trang nhận từ `OnMatchActions` theo thứ tự `seq`.

`StartSync()` / `QuickPlay` / `CreateParty` / `SetReady` / `OnMatchActions` / `SubmitAction`
