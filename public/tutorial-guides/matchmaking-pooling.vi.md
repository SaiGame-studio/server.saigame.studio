Trong **Pooling**, một party đại diện cho một lượt tìm, kể cả khi chỉ có một người. Team là đội được chia khi vào trận. Với Duel, A và B là đối thủ nên mỗi người tạo party riêng.

## 1. So khớp điều kiện tìm

Mở **Modes → Duel**. Ghi lại **Gameplay Regions** và **Build Groups**. Trong Inspector, điền `default` vào cả **gameplay region** và **build group** nếu dùng cấu hình mẫu. Nếu bạn đã tách build `v1` và `v2`, chọn cùng một nhóm tương thích trên cả hai máy.

![Largest Party, Max Queue Time, Gameplay Regions và Build Groups](/tutorial-guides/matchmaking-modes/pool.png)

Trong Inspector, kiểm tra **allowed party size** trước khi mời bạn. Mode local trong ảnh cho phép nhóm 1–2 người. Với Duel ở bài 1, mỗi người tìm riêng.

![Pooling · Create Party / Queue in Pool](/tutorial-guides/matchmaking-pooling/queue.png)

## 2. Ghép hai máy trong Inspector

1. Trên A, chọn **Pooling → Create Party**. Chờ thấy tên mình trong danh sách. Bấm **Ready** ở dòng của mình rồi **Queue in Pool**. Đợi `ticket` xuất hiện.

2. Tạm để B đứng ngoài. Kiểm tra **Activity → Queue**. Với game chỉ có hai người thử, sẽ có một lượt tìm. Bấm **Leave Pool** nếu muốn hủy, rồi vào hàng lại.

3. Trên B, lặp lại bước 1 với party mới. Khi ghép xong, hai máy có cùng `match_id`, khác `seat` và trong Duel khác cả `team`. Nếu ghép ngay, B có thể không kịp thấy ticket.

## 3. Nút tìm nhanh cho người chơi đơn

Thêm hai hàm vào `DuelLobby` của bài 2. Gắn **Button → On Click()** vào hàm tương ứng. Thay key và hai giá trị `default` theo mode. `QuickPlay` tự tạo hoặc dùng lại party một người. Chọn luồng này khi chưa xếp hàng.
```csharp
public void FindDuel()
{
    mm.QuickPlay("duel", "default", "default",
        ShowState, error => Debug.LogError(error));
}

public void CancelDuel()
{
    mm.CancelSearch(ShowState, error => Debug.LogError(error));
}
```

Khóa nút khi đang chờ phản hồi. `CancelSearch` hủy lượt tìm của cả nhóm. Nếu đã có `match_id`, chuyển sang màn hình trận và dùng `LeaveMatch()` khi người chơi muốn rời.

## 4. Mở rộng thành 2 đấu 2

1. Tạo mode Pooling riêng. Đặt **Max Players** 4, **Versus**, 2 đội, **Ready Players to Start** 4 và **Largest Party** 2. Mỗi nhóm phải vừa một đội.

2. A bấm **Create Party** và chia sẻ mã mời với B. B nhập **party code** rồi **Join Party**. Trong C#, dùng `CreateParty(key)`, `LastInviteCode` và `JoinParty(code)`. Chờ đồng bộ thấy đủ hai người trước khi Ready.

Trong lần chụp bằng ParrelSync, bản clone là **Leader**. `members = 2` và `ready = 0/2` nghĩa là hai người đã cùng nhóm nhưng chưa ai sẵn sàng.

![Leader · ready 0/2](/tutorial-guides/matchmaking-pooling/leader.png)

3. Mỗi người gọi `SetReady(true)`. Trưởng nhóm gọi `StartSearch("default", "default")` sau khi đồng bộ. C và D làm tương tự ở nhóm thứ hai. Kiểm tra A và B cùng đội nhưng khác ghế.

Trên Editor chính, tìm dòng **You** dưới **Member** và bấm **Ready**. Khi cả hai đã sẵn sàng, chỉ trưởng nhóm bấm **Queue in Pool**. Hai dấu `-` trong ảnh là trạng thái trước khi tìm trận.

![Member · Ready / Unready](/tutorial-guides/matchmaking-pooling/member.png)

---

← [2. Kết nối ss-unity và đồng bộ người chơi](/tutorials/guides/matchmaking-unity) · [4. Room – Tạo, tham gia và bắt đầu phòng](/tutorials/guides/matchmaking-rooms) →
