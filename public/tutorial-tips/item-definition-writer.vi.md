Dùng **Item Definition Writer** để tạo và cập nhật item definition từ chính các class Unity của bạn, kết quả giống như sửa từng item trên dashboard Sai Server. Nó chạy trong Unity Editor, có hoặc không bật Play mode. Bản build của game không gọi được.

## Trước khi bắt đầu

1. Thêm các key sau vào file `.env` ở thư mục gốc project Unity:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. Tài khoản phải là thành viên studio của game, có quyền **items:create** và **items:update**.
3. Nếu dùng server khác production, đặt thêm `SERVER_ENDPOINT` trong `.env` và bật **Override server endpoint** trên SaiServer.

`.env` không được đưa lên git. Writer không bao giờ lưu mật khẩu hay token vào scene hoặc prefab.

## Kiểm tra trong Inspector

![Item Definition Writer trên child Item của SaiServer](/tutorial-tips/item-definition-writer/inspector.png)

1. Chọn child **Item** của **SaiServer** và mở **Item Definition Writer**.
2. `.env GAME_ID`, `.env USERNAME` và `.env PASSWORD` phải có dấu tích xanh.
3. Bấm **Login**. **Studio access token** chuyển sang xanh. Nếu hiện **no permission**, tài khoản thiếu quyền items:create hoặc items:update trên game này.
4. Nếu studio bắt buộc xác thực hai lớp, nhập mã authenticator rồi bấm **Verify**.
5. Bấm **Fill Test Data**, rồi **Create**. ID của item mới được điền vào **Item definition ID**, và **Update by ID** sẽ cập nhật item đó.

## Gọi từ class của bạn

Lưu `id` mà `Create` trả về cùng với từng item trong dữ liệu của bạn, rồi dùng nó cho `UpdateById`. Gửi lần lượt từng item:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyItemSync
{
    private readonly List<MyItem> items;
    private readonly ItemDefinitionWriter writer =
        SaiServer.Instance.GetComponentInChildren<ItemDefinitionWriter>(true);

    public MyItemSync(List<MyItem> items) => this.items = items;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.items.Count)
            return;

        MyItem item = this.items[index];
        ItemDefinitionInput input = new ItemDefinitionInput
        {
            item_code = item.Code,
            name = item.Name,
            category = "weapon",
            rarity = "common",
            base_stats = "{\"attack\": 10}",
        };

        if (string.IsNullOrEmpty(item.ItemDefUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                item.ItemDefUuid = created.id;
                item.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(item, error, index));
        }
        else
        {
            // Saved id: update the same item.
            this.writer.UpdateById(item.ItemDefUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(item, error, index));
        }
    }

    private void Fail(MyItem item, string error, int index)
    {
        Debug.LogError($"{item.Code}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyItem` là class item của bạn. Lưu ID ngay khi `Create` trả về: nếu lần chạy dừng giữa chừng, lần sau sẽ cập nhật các item đã tạo thay vì tạo lại.

Writer tự đăng nhập bằng `.env` ở lần gọi đầu tiên. Nếu bật xác thực hai lớp, lần gọi đó báo lỗi `TWO_FACTOR_REQUIRED`: gọi `writer.VerifyTwoFactor(code, onSuccess, onError)` rồi chạy lại.

## Các field

- `category` và `rarity` nhận các giá trị giống trên dashboard, ví dụ `weapon` và `common`.
- `base_stats` và `metadata` là object JSON viết dưới dạng chuỗi. Khi cập nhật, chúng thay toàn bộ object trên server.
- `base_stats` hoặc `metadata` để trống, và `max_stack_size` hoặc `max_owned_quantity` bằng 0, sẽ không được gửi.
- Item generator khai báo item đầu ra bằng ID, nên hãy tạo các item đầu ra trước.

## Lỗi

Callback lỗi nhận HTTP status và thông báo của server, ví dụ `HTTP 409: item_code already exists`.

| Status | Ý nghĩa | Cách xử lý |
| --- | --- | --- |
| 400 | Một field không hợp lệ. | Sửa field được nêu trong thông báo. |
| 404 | ID đã lưu không tồn tại trong game này. | Kiểm tra `GAME_ID`, hoặc xoá ID để tạo lại item. |
| 409 | `item_code` đã tồn tại. | Thường do ID của lần trước chưa được lưu: tìm item trên dashboard và lưu ID của nó. |
| 422 | Game đã đạt giới hạn số item. | Tăng giới hạn ở trang Plugins của game. |
| No permission | Tài khoản thiếu quyền items:create hoặc items:update. | Dùng tài khoản thành viên studio có quyền với item. |

Writer tự chờ rồi gửi lại khi chạm giới hạn tốc độ của server, và tự làm mới token khi hết hạn.
