**Item Definition Writer** を使うと、自分の Unity クラスからアイテム定義を作成・更新できます。結果は Sai Server のダッシュボードで各アイテムを編集した場合と同じです。Unity エディター内で動作し、Play モードは不要です。ビルドしたゲームからは呼び出せません。

## 始める前に

1. Unity プロジェクトのルートにある `.env` ファイルに次のキーを設定します。

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. アカウントはゲームのスタジオのメンバーで、**items:create** と **items:update** の権限が必要です。
3. 本番以外のサーバーを使う場合は、`.env` に `SERVER_ENDPOINT` も設定し、SaiServer の **Override server endpoint** をオンにします。

`.env` は git に含まれません。Writer はパスワードやトークンをシーンやプレハブに保存しません。

## Inspector で確認する

![SaiServer の子オブジェクト Item に付いた Item Definition Writer](/tutorial-tips/item-definition-writer/inspector.png)

1. **SaiServer** の子オブジェクト **Item** を選択し、**Item Definition Writer** を開きます。
2. `.env GAME_ID`、`.env USERNAME`、`.env PASSWORD` に緑のチェックが付いていることを確認します。
3. **Login** を押します。**Studio access token** が緑になります。**no permission** と表示された場合、このアカウントにはこのゲームの items:create または items:update がありません。
4. スタジオで二要素認証が必須の場合は、認証アプリのコードを入力して **Verify** を押します。
5. **Fill Test Data** を押してから **Create** を押します。新しいアイテムの ID が **Item definition ID** に入り、**Update by ID** でそのアイテムを更新できます。

## 自分のクラスから呼び出す

`Create` が返す `id` を自分のデータの各アイテムと一緒に保存し、`UpdateById` で使います。アイテムは 1 件ずつ送ります。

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

`MyItem` は自分のアイテムクラスです。`Create` が ID を返したらすぐに保存してください。途中で止まっても、次の実行ではすでに作成したアイテムを作り直さずに更新します。

Writer は最初の呼び出しで `.env` を使ってログインします。二要素認証がオンの場合、その呼び出しは `TWO_FACTOR_REQUIRED` で失敗します。`writer.VerifyTwoFactor(code, onSuccess, onError)` を呼んでから、もう一度実行してください。

## フィールド

- `category` と `rarity` にはダッシュボードと同じ値を使います。例: `weapon`、`common`。
- `base_stats` と `metadata` は文字列で書いた JSON オブジェクトです。更新時はサーバー上のオブジェクト全体を置き換えます。
- 空の `base_stats` や `metadata`、0 の `max_stack_size` や `max_owned_quantity` は送信されません。
- ジェネレーターアイテムは出力アイテムを ID で指定するため、出力アイテムを先に作成してください。

## エラー

エラーのコールバックには HTTP ステータスとサーバーのメッセージが渡されます。例: `HTTP 409: item_code already exists`。

| ステータス | 意味 | 対処 |
| --- | --- | --- |
| 400 | フィールドが不正です。 | メッセージに示されたフィールドを修正します。 |
| 404 | 保存した ID がこのゲームに存在しません。 | `GAME_ID` を確認するか、ID を空にしてアイテムを作り直します。 |
| 409 | `item_code` がすでに存在します。 | 多くの場合、前回の ID が保存されていません。ダッシュボードでアイテムを探し、その ID を保存します。 |
| 422 | ゲームのアイテム上限に達しました。 | ゲームの Plugins ページで上限を引き上げます。 |
| No permission | アカウントに items:create または items:update がありません。 | アイテム権限を持つスタジオメンバーを使います。 |

サーバーのレート制限に達した場合、Writer は自動で待ってから再送し、期限切れのトークンも自動で更新します。
