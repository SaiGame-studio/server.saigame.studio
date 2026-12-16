Trò chơi mới chưa có chế độ nào. Nhấn **Tạo chế độ 2 người** để lưu rồi sao chép mã. Thời gian tìm trận mặc định là 60 giây. Khu vực và nhóm bản dựng đều là `default`.

Tạo chế độ 2 người không chia đội, luân phiên lượt, tìm trận công khai và mời riêng.

Dùng biểu tượng bút chì để đổi cách chia đội và luật riêng biệt. Chọn không chia đội, hợp tác (một đội hai người) hoặc đối đầu (hai đội một người). Các lượt tìm trận và trận đang diễn ra giữ nguyên cài đặt.

Chế độ theo lượt luân phiên giữa vị trí A và B. Khi máy khách quyết định luật, mỗi người có thể hành động liên tiếp. Máy khách đã sửa đổi có thể bỏ qua luật nên tránh dùng cho phần thưởng thi đấu. Chế độ bên ngoài cần dịch vụ phòng.

## Unity SDK

Dùng chung mã cho cả hai người. Xác định người chơi bằng `seat` và kiểm tra lượt bằng `IsMyTurn`. Hai người có thể cùng đội hoặc không có đội.

`StartSync()` / `QuickPlay` / `CreateParty` / `SetReady` / `OnTurns` / `SubmitTurn`
