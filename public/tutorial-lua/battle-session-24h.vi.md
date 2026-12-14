**Chủ game cần liên hệ Sai để kích hoạt tính năng này cho từng game.** Hãy gửi Game ID và yêu cầu mở phiên chiến đấu tối đa 24 giờ. Nếu chưa được kích hoạt, server vẫn tạo phiên **30 phút** dù bạn truyền thời hạn dài hơn.

<button id="tutorial-battle-chat" type="button">Chat ngay</button>

### 1. Kiểm tra quyền của game

Sau khi Sai xác nhận, tải lại thông tin game. Giá trị `settings.allow_battle_session_max_24h` phải là `true`. Đây là cài đặt chỉ đọc.

### 2. Tạo phiên bằng Lua

Truyền thời hạn **tính bằng giây** vào tham số thứ hai của `game.battle_session_create`. Ví dụ sau tạo một trận kéo dài tối đa **86.400 giây**.

```lua
local timelife = 24 * 60 * 60
local session_id, err = game.battle_session_create({
    round = 1,
    player_hp = 100,
    enemy_hp = 80
}, timelife)

if err then
    output.error = err
    return
end

output.session_id = session_id
```

Lưu `output.session_id` để tiếp tục trận. Nếu người chơi đã có một trận đang hoạt động, hãy tiếp tục hoặc kết thúc trận đó trước khi tạo trận mới.

### 3. Kiểm tra thời điểm hết hạn

Dùng tài khoản người chơi vừa tạo trận để gọi `GET /api/v1/games/{game_id}/me/battle-sessions`. Trong `sessions`, tìm bản ghi có `id` trùng với `output.session_id`. Nếu trận bắt đầu lúc 09:00 hôm nay, `expires_at` sẽ vào khoảng 09:00 ngày mai theo cùng múi giờ.

Khi đã kích hoạt, `timelife` phải là số nguyên từ 1 đến 86.400. Giá trị ngoài khoảng này sẽ trả lỗi. Bỏ qua tham số này để dùng mặc định 30 phút. Cập nhật trạng thái không gia hạn trận.
