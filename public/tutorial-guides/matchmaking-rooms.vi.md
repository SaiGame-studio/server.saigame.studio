Dùng **Room** khi A muốn mời B vào một phòng cụ thể. Nếu vừa thử Pooling, hãy kết thúc trận, hủy lượt tìm còn lại nếu có và rời party cũ trước khi đổi mode.

## 1. Tạo mode Friends trên web

1. Trong **Modes → New Mode**, tạo `Friends`. Chọn **Room**, xác nhận thay đổi và bật **Mode Enabled**. Sao chép key mới.

2. Đặt sức chứa và ngưỡng bắt đầu đều bằng 2. Chọn **Versus** cho hai đối thủ hoặc **Co-op** nếu muốn cùng đội. Bật **Allow room code** để thử phòng riêng. Các trường vùng và nhóm build của Pooling sẽ ẩn đi.

![Friends với Room và Allow room code đang bật](/tutorial-guides/matchmaking-modes/room.png)

Vị trí các nút trong **Room**. Ảnh chụp trước khi bấm Play nên các nút còn mờ. Trong Play Mode, chọn mode Room rồi dùng **Create Room** trên A và **List Rooms** trên B.

![Room · Create Room / List Rooms](/tutorial-guides/matchmaking-rooms/controls.png)

## 2. Thử phòng công khai

1. A và B bật **Auto Sync**, **Load Modes** và chọn Friends. Trên A, bấm **Room → Create Room**. Đợi dòng trưởng phòng xuất hiện và giữ phòng công khai.

2. B bấm **List Rooms**, đối chiếu ID phòng của A và số chỗ rồi bấm **Join**. Nếu phòng vừa đầy, tải lại danh sách.

3. Khi cả hai cùng thấy danh sách hai người, B bấm **Ready**. A kiểm tra B đã sẵn sàng rồi bấm **Start Match**. Đủ người và Ready vẫn cần lệnh bắt đầu của trưởng phòng. Đối chiếu `match_id` trên hai máy.

## 3. Thử phòng riêng bằng mã

Lặp lại với phòng mới. A bấm **Make Private** ở dòng của mình hoặc gọi `SetRoomPrivate(true)` sau khi đồng bộ party. Gửi mã mời hiện tại cho B. Phòng riêng vẫn có thể hiện trong danh sách. B nhập mã cạnh phòng trước khi bấm **Join**. Nếu A đã đổi mã bằng `RotateInviteCode`, dùng mã mới.

## 4. Nối từng nút vào DuelLobby

Đặt các hàm sau trong `DuelLobby`. Gọi từng hàm từ nút tương ứng. Dùng `room_id` của dòng người chơi chọn. Truyền chuỗi rỗng cho phòng công khai.
```csharp
public void Host()
{
    mm.CreateParty("friends", created => mm.Sync(),
        error => Debug.LogError(error));
}

public void Browse()
{
    mm.ListRooms("friends", result =>
    {
        if (result.rooms == null) return;
        foreach (var room in result.rooms)
            Debug.Log($"{room.room_id} {room.players}/{room.max_players} {room.state}");
    }, error => Debug.LogError(error));
}

public void JoinSelected(string roomId, string code)
{
    mm.JoinRoom(roomId, joined => mm.Sync(),
        error => Debug.LogError(error), roomCode: code);
}

public void GuestReady() => mm.SetReady(true, ShowState, error => Debug.LogError(error));
public void StartAsLeader() => mm.StartRoom(ShowState, error => Debug.LogError(error));
```

Chờ `CurrentState.party` có đúng phòng trước khi Ready. Khi danh sách thay đổi, đồng bộ lại để lấy `roster_revision` mới. Rời phòng trước trận bằng **Leave Room** hoặc `LeaveParty()`.

---

← [3. Pooling – Ghép trận đơn và theo nhóm](/tutorials/guides/matchmaking-pooling) · [5. Gửi nước đi và kết thúc trận HTTP](/tutorials/guides/matchmaking-actions) →
