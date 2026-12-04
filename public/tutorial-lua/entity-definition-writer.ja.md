**Entity Definition Writer** を使うと、自分の Unity クラスからエンティティ定義 (敵、部屋、レリック、防衛ユニット、ボス、NPC) を作成・更新できます。結果は Sai Server のダッシュボードで各エンティティを編集した場合と同じです。Unity エディター内で動作し、Play モードは不要です。ビルドしたゲームからは呼び出せません。

## 始める前に

1. Unity プロジェクトのルートにある `.env` ファイルに次のキーを設定します。

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. アカウントはゲームのスタジオのメンバーで、**entity:manage** の権限が必要です。

`.env` は git に含まれません。Writer はパスワードやトークンをシーンやプレハブに保存しません。

Entity Definition Writer と [Item Definition Writer](/tutorials/guides/item-definition-writer) は同じログインを共有します。どちらかでログイン、認証、ログアウトすると、もう一方にも反映されます。

## Inspector で確認する

![SaiServer の子オブジェクト Entity に付いた Entity Definition Writer](/tutorial-lua/entity-definition-writer/inspector.png)

1. **SaiServer** の子オブジェクト **Entity** を選択し、**Entity Definition Writer** を開きます。
2. `.env GAME_ID`、`.env USERNAME`、`.env PASSWORD` に緑のチェックが付いていることを確認します。
3. **Login** を押します。**Studio access token** が緑になります。**no permission** と表示された場合、このアカウントにはこのゲームの entity:manage がありません。
4. スタジオで二要素認証が必須の場合は、認証アプリのコードを入力して **Verify** を押します。
5. **Fill Test Data** を押してから **Create** を押します。新しいエンティティの ID が **Entity definition ID** に入り、**Update by ID** でそのエンティティを更新できます。

## 自分のクラスから呼び出す

`Create` が返す `id` を自分のデータの各エンティティと一緒に保存し、`UpdateById` で使います。エンティティは 1 件ずつ送ります。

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

`MyEnemy` は自分のクラスです。`Create` が ID を返したらすぐに保存してください。途中で止まっても、次の実行では作成済みのエンティティを作り直さずに更新します。

Writer は最初の呼び出しで `.env` を使ってログインします。二要素認証が有効な場合、その呼び出しは `TWO_FACTOR_REQUIRED` で失敗します。`writer.VerifyTwoFactor(code, onSuccess, onError)` を呼んでから、もう一度実行してください。

## フィールド

- `entity_type` は `enemy`、`room`、`relic`、`defense_unit`、`boss`、`npc`、`other` のいずれかです。
- `entity_key` はゲーム内で一意である必要があります。作成時のみ送信され、更新では変更されません。
- `rarity` は `common`、`uncommon`、`rare`、`epic`、`legendary`、`set_item`、`mythic`、`Unique` のいずれかです。
- `stats` と `metadata` は文字列として書いた JSON オブジェクトです。`abilities` は JSON 配列で、各アビリティに固有の `id` が必要です。更新時はサーバー上の値全体を置き換えます。
- 空の `description`、`icon_url`、`rarity`、`stats`、`abilities`、`metadata` は送信されません。
- `is_active` は更新時のみ送信されます。

## エラー

エラーコールバックには HTTP ステータスとサーバーのメッセージが渡されます。例: `HTTP 409: entity_key already exists`

| ステータス | 意味 | 対処 |
| --- | --- | --- |
| 400 | `entity_type`、`rarity` などのフィールドが無効です。 | メッセージに示されたフィールドを修正します。 |
| 403 | ゲームのエンティティ定義数が上限に達しました。 | ゲームの Plugins ページで上限を引き上げます。 |
| 404 | 保存した ID がこのゲームに存在しません。 | `GAME_ID` を確認するか、ID を消してエンティティを作り直します。 |
| 409 | `entity_key` が既に存在します。 | 多くの場合、前回の ID が保存されていません。ダッシュボードでエンティティを探して ID を保存します。 |
| 422 | `stats` または `abilities` が無効です。 | メッセージに示された値を修正します。例: `id` のないアビリティ。 |
| No permission | アカウントに entity:manage がありません。 | エンティティの権限を持つスタジオメンバーを使います。 |

サーバーのレート制限に達した場合、Writer は自動で待機して再試行し、期限切れのトークンも自動で更新します。
