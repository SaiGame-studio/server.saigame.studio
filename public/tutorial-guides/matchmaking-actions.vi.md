Sau Pooling hoặc Room, đợi `state = in_progress` và cùng `match_id` trên cả hai máy. Ví dụ dưới đây dùng HTTP. SDK đọc nhật ký theo đợt. Trò chơi tự xử lý luật và hiển thị bàn chơi.

## 1. Đọc đúng người và đúng lượt

- `seat` là vị trí riêng của người chơi trong trận. `team` có thể trống hoặc được nhiều người dùng chung. Dùng `action.seat` để biết ai đã đánh lá bài.
- `seq` là thứ tự đã ghi. `next_seq` là số cần dùng cho lệnh mới. SDK tự lấy trang tiếp khi `has_more` còn đúng. Chỉ cho phép đánh bài sau khi đã đọc hết các trang hiện tại.

## 2. Theo dõi nhật ký

Trong `DuelLobby.Connect()`, thêm hai dòng sau trước `mm.StartSync()`. Trong `OnDestroy()`, thêm `if (mm != null) mm.OnMatchActions -= ReadPage;`. Đăng ký trước khi vào trận để nhận từ trang đầu.
```csharp
mm.OnMatchActions -= ReadPage;
mm.OnMatchActions += ReadPage;
```

Thêm các thành viên sau vào lớp. Chỉ cập nhật bàn chơi từ `ReadPage` để tránh áp dụng cùng nước đi hai lần khi nhận cả phản hồi gửi và bản ghi đồng bộ.
```csharp
private string activeMatch;
private long lastApplied;

private void ReadPage(MatchActionLogResponse page)
{
    if (activeMatch != page.match_id)
    {
        activeMatch = page.match_id;
        lastApplied = 0;
    }
    if (page.actions == null) return;
    foreach (var move in page.actions)
    {
        if (move.seq <= lastApplied) continue;
        Debug.Log($"{move.seq} {move.seat} {move.action} {move.public_data}");
        lastApplied = move.seq;
    }
}
```

## 3. Gửi một lá bài từ A

Gắn hàm này vào nút thử trên A. Chỉ bấm một lần khi đến lượt A. Dữ liệu công khai chỉ gồm lá đã đánh. Không gửi bài trên tay, token hay dữ liệu bí mật.
```csharp
public void PlayCard()
{
    var page = mm.LastMatchLog;
    if (page == null || page.has_more || page.state != "in_progress"
        || page.match_id != mm.CurrentState?.match_id) return;

    var move = new MatchActionRequest
    {
        match_id = page.match_id,
        command = "append",
        request_id = MatchmakingRequestId.New(),
        seq = page.next_seq,
        after = lastApplied,
        action = "play_card",
        public_data = "card_7"
    };
    mm.SubmitAction(move, _ => Debug.Log("Submitted"),
        error => Debug.LogError(error));
}
```

Hai Console phải in cùng `seq`, ghế của A và `play_card card_7`. Khi đưa vào game, kiểm tra luật trước khi gửi và khóa nút đến khi thấy nước đi hoặc lỗi. Nếu mất phản hồi, gửi lại nguyên request cùng ID. Nếu gặp `MATCH_ACTION_CONFLICT`, đọc nước đi mới nhất và quyết định lại với ID mới.

Tìm hàng nút cạnh **seat** và **team** trong Inspector. Ảnh chụp khi party còn `forming` nên `match` đang trống. Chờ ID trận xuất hiện trước khi dùng **Finish Match** hoặc **Leave Match**.

![Start Match / Finish Match / Leave Match](/tutorial-guides/matchmaking-actions/finish.png)

## 4. Kết thúc hoặc rời trận

1. A bấm **Finish Match** hoặc gọi `mm.FinishMatch()`. Kiểm tra `finish_seats`. B đồng bộ rồi cũng xác nhận. Trận hoàn tất khi tất cả người còn trong trận cùng xác nhận kết thúc. Kiểm tra **Activity → Finished**.

2. **Leave Match** (`mm.LeaveMatch()`) trả lại ghế. Nếu bật **Also leave the party**, người chơi rời luôn nhóm. Nếu tắt, họ có thể ở lại nhóm cho trận sau. Khi tất cả bỏ đi, trận có thể hiện `aborted`.

---

← [4. Room – Tạo, tham gia và bắt đầu phòng](/tutorials/guides/matchmaking-rooms) · [6. Theo dõi Activity và xử lý lỗi ghép trận](/tutorials/guides/matchmaking-activity) →
