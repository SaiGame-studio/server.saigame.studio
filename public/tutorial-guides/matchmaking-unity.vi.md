Mục tiêu là để cả hai máy tải được cùng mode trước khi tìm trận. Dùng hai phiên Unity độc lập, chẳng hạn Editor và một bản build có UI đăng nhập và ghép trận. Muốn thao tác hoàn toàn bằng Inspector, dùng hai bản sao project trong hai Editor.

## 1. Chuẩn bị hai người chơi

1. [Nhập gói ss-unity](/tutorials/guides/import-unity-package), kéo prefab `Assets/SaiGame/Prefabs/SaiServer` vào scene. Kiểm tra **Game ID**, tên game và môi trường API trùng với nơi tạo Duel. Game trên local sẽ không xuất hiện khi SDK trỏ về production.

![Chọn Matchmaking dưới SaiServer trong scene demo trước khi bấm Play](/tutorial-guides/matchmaking-unity/hierarchy.png)

2. Vào **Play Mode**. Đăng nhập bằng **SaiAuth** với hai tài khoản khác nhau. Kiểm tra hai profile khác nhau để tránh cả hai cửa sổ cùng điều khiển một người chơi.

3. Mở **GamerProgress**. Dùng **Get Progress** để tải bản lưu, chỉ **Create Progress** nếu người chơi chưa có bản lưu cho game này. Xem [Gamer Progress](/tutorials/guides/create-gamer-progress).

Trên bản clone ParrelSync, login và gamer progress đã xanh. `forming` cho biết party đang tập hợp. Nếu chưa có party, trạng thái của bạn có thể khác.

![ParrelSync · Logged in / Ready](/tutorial-guides/matchmaking-unity/sync.png)

## 2. Kiểm tra Inspector

1. Mở rộng **SaiServer** trong Hierarchy và chọn **Matchmaking**. Kiểm tra `login = Logged in` và `gamer progress = Ready`. Nếu thiếu, dùng **Show SaiAuth** hoặc **Show GamerProgress** để quay lại đúng component.

2. Bật **Auto Sync**. Khi nút chuyển thành **Stop Sync**, giữ nguyên. **Sync Once** chỉ cập nhật một lần. Đợi phản hồi đầu tiên và xem `party`, `ticket`, `match` để khôi phục phiên còn dang dở.

3. Bấm **Load Modes** rồi chọn Duel hoặc dán key đã sao chép vào **mode key**. Kiểm tra tab **Pooling**. Khi đã ở trong party, key bị khóa theo party hiện tại.

Ảnh chụp từ project demo đang kết nối với game local. **Load Modes** trả về `ranked_1v1` (Pooling, 8 chỗ) và `room` (Room, 4 chỗ). Hãy đọc sức chứa bên cạnh tên và chọn **Use** ở dòng mode bạn đã tạo. Trong ảnh, **Use** bị khóa vì người chơi đã thuộc một party.

![Load Modes · Pooling / Room](/tutorial-guides/matchmaking-unity/modes.png)

## 3. Nối vào game bằng C#

Tạo `DuelLobby.cs`, gắn vào một GameObject đang hoạt động. Gọi `Connect()` sau khi tải hoặc tạo Gamer Progress thành công. Xem Console để đối chiếu hai máy. Nếu đang tự đồng bộ, `StartSync()` không mở thêm vòng lặp.
```csharp
using SaiGame.Services;
using UnityEngine;

public class DuelLobby : MonoBehaviour
{
    private Matchmaking mm;

    public void Connect()
    {
        mm = SaiServer.Instance.Matchmaking;
        mm.OnStateChanged -= ShowState;
        mm.OnStateChanged += ShowState;
        mm.StartSync();
        if (mm.CurrentState != null) ShowState(mm.CurrentState);
        mm.GetModes(result =>
        {
            if (result.modes == null) return;
            foreach (var mode in result.modes)
                Debug.Log($"{mode.mode_key} / {mode.matching_style} / v{mode.rules_version}");
        }, error => Debug.LogError(error));
    }

    private void ShowState(MatchmakingSyncResponse s)
    {
        Debug.Log($"{s.state} ticket={s.ticket_id} match={s.match_id} seat={s.seat}");
    }

    private void OnDestroy()
    {
        if (mm != null) mm.OnStateChanged -= ShowState;
    }
}
```

Chỉ bật nút tìm khi đã nhận trạng thái và không còn lượt tìm hay trận đang chạy. Đừng gọi `Sync()` mỗi frame. SDK tự điều chỉnh nhịp theo `poll_after_ms` và chờ lâu hơn khi gặp lỗi.

---

← [1. Tạo và cấu hình chế độ ghép trận](/tutorials/guides/matchmaking-modes) · [3. Pooling – Ghép trận đơn và theo nhóm](/tutorials/guides/matchmaking-pooling) →
