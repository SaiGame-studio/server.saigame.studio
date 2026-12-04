Dùng **Entity Pool Writer** để tạo và cập nhật entity pool, kèm các entry của nó, từ chính các class Unity của bạn, kết quả giống như sửa từng pool trên dashboard Sai Server. Pool là danh sách entity definition có trọng số. Nó chạy trong Unity Editor, có hoặc không bật Play mode. Bản build của game không gọi được.

## Trước khi bắt đầu

1. Thêm các key sau vào file `.env` ở thư mục gốc project Unity:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. Tài khoản phải là thành viên studio của game, có quyền **entity:manage**.
3. Tạo các entity definition trước, ví dụ bằng [Entity Definition Writer](/tutorials/lua-guides/entity-definition-writer). Entry trỏ tới chúng bằng ID.

`.env` không được đưa lên git. Writer không bao giờ lưu mật khẩu hay token vào scene hoặc prefab.

Entity Pool Writer, Entity Definition Writer và Item Definition Writer dùng chung một phiên đăng nhập: đăng nhập, xác thực hay đăng xuất ở bên nào thì các bên còn lại cũng theo.

## Kiểm tra trong Inspector

![Entity Pool Writer trên child Entity của SaiServer](/tutorial-lua/entity-pool-writer/inspector.png)

1. Chọn child **Entity** của **SaiServer** và mở **Entity Pool Writer**.
2. `.env GAME_ID`, `.env USERNAME` và `.env PASSWORD` phải có dấu tích xanh.
3. Bấm **Login**. **Studio access token** chuyển sang xanh. Nếu hiện **no permission**, tài khoản thiếu quyền entity:manage trên game này.
4. Nếu studio bắt buộc xác thực hai lớp, nhập mã authenticator rồi bấm **Verify**.
5. Bấm **Fill Test Data**, rồi **Create**. Nếu **Entity Definition Writer** trên cùng object đã có **Entity definition ID**, pool thử sẽ có entity đó làm entry. ID của pool mới được điền vào **Entity pool ID**, và **Update by ID** sẽ cập nhật pool đó.

## Gọi từ class của bạn

Lưu `id` mà `Create` trả về cùng với từng pool trong dữ liệu của bạn, rồi dùng nó cho `UpdateById`. Gửi lần lượt từng pool:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyWaveSync
{
    private readonly List<MyWave> waves;
    private readonly EntityPoolWriter writer =
        SaiServer.Instance.GetComponentInChildren<EntityPoolWriter>(true);

    public MyWaveSync(List<MyWave> waves) => this.waves = waves;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.waves.Count)
            return;

        MyWave wave = this.waves[index];
        EntityPoolInput input = new EntityPoolInput
        {
            pool_key = wave.Key,
            name = wave.Name,
        };
        foreach (MyWaveEnemy enemy in wave.Enemies)
        {
            input.entries.Add(new EntityPoolEntryInput
            {
                entity_definition_id = enemy.EntityDefUuid,
                weight = enemy.Weight,
            });
        }

        if (string.IsNullOrEmpty(wave.PoolUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                wave.PoolUuid = created.id;
                wave.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(wave, error, index));
        }
        else
        {
            // Saved id: update the same pool.
            this.writer.UpdateById(wave.PoolUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(wave, error, index));
        }
    }

    private void Fail(MyWave wave, string error, int index)
    {
        Debug.LogError($"{wave.Key}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyWave` và `MyWaveEnemy` là các class của bạn. Lưu ID ngay khi `Create` trả về: nếu lần chạy dừng giữa chừng, lần sau sẽ cập nhật các pool đã tạo thay vì tạo lại.

`Create` và `UpdateById` gửi nhiều request: pool trước, rồi metadata và entry. Nếu một request sau thất bại khi pool đã được tạo, thông báo lỗi có ID của pool mới. Hãy lưu ID đó rồi gọi `UpdateById`.

Writer tự đăng nhập bằng `.env` ở lần gọi đầu tiên. Nếu bật xác thực hai lớp, lần gọi đó báo lỗi `TWO_FACTOR_REQUIRED`: gọi `writer.VerifyTwoFactor(code, onSuccess, onError)` rồi chạy lại.

## Các field

- `pool_key` phải là duy nhất trong game: bắt đầu bằng chữ thường, sau đó là chữ thường, chữ số hoặc `_`, tối đa 64 ký tự. Nó chỉ được gửi khi tạo; cập nhật không đổi được.
- `name` dài 1 đến 128 ký tự. `description` tối đa 500 ký tự.
- `metadata` là object JSON viết dưới dạng chuỗi. Giá trị của nó là chuỗi, mảng chuỗi hoặc object lồng nhau. `metadata` để trống sẽ không được gửi, nên không xoá được giá trị trên server.
- `entries` thay toàn bộ entry của pool. Khi cập nhật, danh sách rỗng sẽ xoá hết entry. Mỗi pool có tối đa 200 entry, mỗi entity chỉ một lần.
- `weight` từ 0 đến 10000. Trọng số càng cao thì càng hay được chọn.

## Lỗi

Callback lỗi nhận HTTP status và thông báo của server, ví dụ `HTTP 409: pool_key already exists`.

| Status | Ý nghĩa | Cách xử lý |
| --- | --- | --- |
| 400 | `pool_key` hoặc một `weight` không hợp lệ. | Sửa giá trị được nêu trong thông báo. |
| 403 | Game đã có 1000 pool. | Xoá các pool không còn dùng. |
| 404 | ID pool đã lưu, hoặc entity definition của một entry, không tồn tại trong game này. | Kiểm tra `GAME_ID` và các ID, hoặc xoá ID pool để tạo lại. |
| 409 | `pool_key` đã tồn tại, hoặc một entity xuất hiện hai lần trong `entries`. | Lưu ID của pool đã có, hoặc bỏ entry trùng. |
| 422 | Hơn 200 entry. | Chia entity ra nhiều pool. |
| 500 | Thường do `name` trống hoặc quá dài, `description` quá dài, hoặc `metadata` không hợp lệ. | Kiểm tra các field này. |
| No permission | Tài khoản thiếu quyền entity:manage. | Dùng tài khoản thành viên studio có quyền với entity. |

Writer tự chờ rồi gửi lại khi chạm giới hạn tốc độ của server, và tự làm mới token khi hết hạn.
