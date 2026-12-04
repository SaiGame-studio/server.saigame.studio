**Entity Pool Writer** を使うと、自分の Unity クラスからエンティティプールをエントリーごと作成・更新できます。結果は Sai Server のダッシュボードで各プールを編集した場合と同じです。プールは重み付きのエンティティ定義のリストです。Unity エディター内で動作し、Play モードは不要です。ビルドしたゲームからは呼び出せません。

## 始める前に

1. Unity プロジェクトのルートにある `.env` ファイルに次のキーを設定します。

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. アカウントはゲームのスタジオのメンバーで、**entity:manage** の権限が必要です。
3. 先にエンティティ定義を作成します。例: [Entity Definition Writer](/tutorials/lua-guides/entity-definition-writer)。エントリーは ID でそれらを参照します。

`.env` は git に含まれません。Writer はパスワードやトークンをシーンやプレハブに保存しません。

Entity Pool Writer、Entity Definition Writer、Item Definition Writer は同じログインを共有します。どれかでログイン、認証、ログアウトすると、ほかにも反映されます。

## Inspector で確認する

![SaiServer の子オブジェクト Entity に付いた Entity Pool Writer](/tutorial-lua/entity-pool-writer/inspector.png)

1. **SaiServer** の子オブジェクト **Entity** を選択し、**Entity Pool Writer** を開きます。
2. `.env GAME_ID`、`.env USERNAME`、`.env PASSWORD` に緑のチェックが付いていることを確認します。
3. **Login** を押します。**Studio access token** が緑になります。**no permission** と表示された場合、このアカウントにはこのゲームの entity:manage がありません。
4. スタジオで二要素認証が必須の場合は、認証アプリのコードを入力して **Verify** を押します。
5. **Fill Test Data** を押してから **Create** を押します。同じオブジェクトの **Entity Definition Writer** に **Entity definition ID** がある場合、テストプールはそのエンティティをエントリーに持ちます。新しいプールの ID が **Entity pool ID** に入り、**Update by ID** でそのプールを更新できます。

## 自分のクラスから呼び出す

`Create` が返す `id` を自分のデータの各プールと一緒に保存し、`UpdateById` で使います。プールは 1 件ずつ送ります。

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

`MyWave` と `MyWaveEnemy` は自分のクラスです。`Create` が ID を返したらすぐに保存してください。途中で止まっても、次の実行では作成済みのプールを作り直さずに更新します。

`Create` と `UpdateById` は複数のリクエストを送ります。まずプール、次にメタデータとエントリーです。プール作成後に後続のリクエストが失敗した場合、エラーメッセージに新しいプールの ID が含まれます。その ID を保存して `UpdateById` を呼んでください。

Writer は最初の呼び出しで `.env` を使ってログインします。二要素認証が有効な場合、その呼び出しは `TWO_FACTOR_REQUIRED` で失敗します。`writer.VerifyTwoFactor(code, onSuccess, onError)` を呼んでから、もう一度実行してください。

## フィールド

- `pool_key` はゲーム内で一意である必要があります。小文字で始まり、続きは小文字、数字、`_` で、最大 64 文字です。作成時のみ送信され、更新では変更されません。
- `name` は 1〜128 文字、`description` は最大 500 文字です。
- `metadata` は文字列として書いた JSON オブジェクトです。値は文字列、文字列の配列、ネストしたオブジェクトです。空の `metadata` は送信されないため、サーバー上の値を消すことはできません。
- `entries` はプールのエントリーをすべて置き換えます。更新時に空のリストを送るとエントリーがすべて削除されます。1 つのプールのエントリーは最大 200 件で、同じエンティティは 1 回だけです。
- `weight` は 0〜10000 です。重みが大きいほど選ばれやすくなります。

## エラー

エラーコールバックには HTTP ステータスとサーバーのメッセージが渡されます。例: `HTTP 409: pool_key already exists`

| ステータス | 意味 | 対処 |
| --- | --- | --- |
| 400 | `pool_key` または `weight` が無効です。 | メッセージに示された値を修正します。 |
| 403 | ゲームのプールが既に 1000 件あります。 | 使っていないプールを削除します。 |
| 404 | 保存したプール ID、またはエントリーのエンティティ定義がこのゲームに存在しません。 | `GAME_ID` と各 ID を確認するか、プール ID を消して作り直します。 |
| 409 | `pool_key` が既に存在するか、`entries` に同じエンティティが 2 回あります。 | 既存プールの ID を保存するか、重複したエントリーを削除します。 |
| 422 | エントリーが 200 件を超えています。 | エンティティを複数のプールに分けます。 |
| 500 | 多くの場合、`name` が空または長すぎる、`description` が長すぎる、`metadata` が無効です。 | これらのフィールドを確認します。 |
| No permission | アカウントに entity:manage がありません。 | エンティティの権限を持つスタジオメンバーを使います。 |

サーバーのレート制限に達した場合、Writer は自動で待機して再試行し、期限切れのトークンも自動で更新します。
