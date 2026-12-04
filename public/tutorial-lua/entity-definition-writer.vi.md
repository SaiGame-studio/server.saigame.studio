Dùng **Entity Definition Writer** để tạo và cập nhật entity definition (enemy, room, relic, defense unit, boss, NPC) từ chính các class Unity của bạn, kết quả giống như sửa từng entity trên dashboard Sai Server. Nó chạy trong Unity Editor, có hoặc không bật Play mode. Bản build của game không gọi được.

## Trước khi bắt đầu

1. Thêm các key sau vào file `.env` ở thư mục gốc project Unity:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. Tài khoản phải là thành viên studio của game, có quyền **entity:manage**.

`.env` không được đưa lên git. Writer không bao giờ lưu mật khẩu hay token vào scene hoặc prefab.

Entity Definition Writer và [Item Definition Writer](/tutorials/guides/item-definition-writer) dùng chung một phiên đăng nhập: đăng nhập, xác thực hay đăng xuất ở bên nào thì bên kia cũng theo.

## Kiểm tra trong Inspector

![Entity Definition Writer trên child Entity của SaiServer](/tutorial-lua/entity-definition-writer/inspector.png)

1. Chọn child **Entity** của **SaiServer** và mở **Entity Definition Writer**.
2. `.env GAME_ID`, `.env USERNAME` và `.env PASSWORD` phải có dấu tích xanh.
3. Bấm **Login**. **Studio access token** chuyển sang xanh. Nếu hiện **no permission**, tài khoản thiếu quyền entity:manage trên game này.
4. Nếu studio bắt buộc xác thực hai lớp, nhập mã authenticator rồi bấm **Verify**.
5. Bấm **Fill Test Data**, rồi **Create**. ID của entity mới được điền vào **Entity definition ID**, và **Update by ID** sẽ cập nhật entity đó.

## Gọi từ class của bạn

Lưu `id` mà `Create` trả về cùng với từng entity trong dữ liệu của bạn, rồi dùng nó cho `UpdateById`. Gửi lần lượt từng entity:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyEnemySync
{
    private readonly List<MyEnemy> enemies;
    private readonly EntityDefinitionWriter writer =
        SaiServer.Instance.GetComponentInChildren<EntityDefinitionWriter>(true);

    public MyEnemySync(List<MyEnemy> enemies) => this.enemies = enemies;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.enemies.Count)
            return;

        MyEnemy enemy = this.enemies[index];
        EntityDefinitionInput input = new EntityDefinitionInput
        {
            entity_key = enemy.Key,
            entity_type = "enemy",
            name = enemy.Name,
            rarity = "common",
            stats = "{\"hp\": 100, \"attack\": 10}",
            abilities = "[{\"id\": \"bite\", \"damage\": 5}]",
        };

        if (string.IsNullOrEmpty(enemy.EntityDefUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                enemy.EntityDefUuid = created.id;
                enemy.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(enemy, error, index));
        }
        else
        {
            // Saved id: update the same entity.
            this.writer.UpdateById(enemy.EntityDefUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(enemy, error, index));
        }
    }

    private void Fail(MyEnemy enemy, string error, int index)
    {
        Debug.LogError($"{enemy.Key}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyEnemy` là class của bạn. Lưu ID ngay khi `Create` trả về: nếu lần chạy dừng giữa chừng, lần sau sẽ cập nhật các entity đã tạo thay vì tạo lại.

Writer tự đăng nhập bằng `.env` ở lần gọi đầu tiên. Nếu bật xác thực hai lớp, lần gọi đó báo lỗi `TWO_FACTOR_REQUIRED`: gọi `writer.VerifyTwoFactor(code, onSuccess, onError)` rồi chạy lại.

## Các field

- `entity_type` là một trong `enemy`, `room`, `relic`, `defense_unit`, `boss`, `npc` hoặc `other`.
- `entity_key` phải là duy nhất trong game. Nó chỉ được gửi khi tạo; cập nhật không đổi được.
- `rarity` là một trong `common`, `uncommon`, `rare`, `epic`, `legendary`, `set_item`, `mythic` hoặc `Unique`.
- `stats` và `metadata` là object JSON viết dưới dạng chuỗi. `abilities` là mảng JSON, mỗi ability cần một `id` riêng. Khi cập nhật, chúng thay toàn bộ giá trị trên server.
- `description`, `icon_url`, `rarity`, `stats`, `abilities` hoặc `metadata` để trống sẽ không được gửi.
- `is_active` chỉ được gửi khi cập nhật.

## Lỗi

Callback lỗi nhận HTTP status và thông báo của server, ví dụ `HTTP 409: entity_key already exists`.

| Status | Ý nghĩa | Cách xử lý |
| --- | --- | --- |
| 400 | `entity_type`, `rarity` hoặc một field khác không hợp lệ. | Sửa field được nêu trong thông báo. |
| 403 | Game đã đạt giới hạn số entity definition. | Tăng giới hạn ở trang Plugins của game. |
| 404 | ID đã lưu không tồn tại trong game này. | Kiểm tra `GAME_ID`, hoặc xoá ID để tạo lại entity. |
| 409 | `entity_key` đã tồn tại. | Thường do ID của lần trước chưa được lưu: tìm entity trên dashboard và lưu ID của nó. |
| 422 | `stats` hoặc `abilities` không hợp lệ. | Sửa giá trị được nêu trong thông báo, ví dụ ability thiếu `id`. |
| No permission | Tài khoản thiếu quyền entity:manage. | Dùng tài khoản thành viên studio có quyền với entity. |

Writer tự chờ rồi gửi lại khi chạm giới hạn tốc độ của server, và tự làm mới token khi hết hạn.
