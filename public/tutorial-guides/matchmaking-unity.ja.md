まず両端末で同じモードを取得できることを確認します。Editor とログイン・対戦 UI 付きビルドなど、独立した 2 セッションを使います。Inspector だけで試す場合はプロジェクトのコピーを別々の Editor で開きます。

## 1. プレイヤーを 2 人用意する

1. [ss-unity をインポート](/tutorials/guides/import-unity-package)し、`Assets/SaiGame/Prefabs/SaiServer` プレハブをシーンに置きます。**Game ID**、ゲーム名、API 環境を Duel の作成先と合わせます。本番 API からローカルのゲームは見えません。

![再生前に demo シーンで SaiServer 配下の Matchmaking を選択](/tutorial-guides/matchmaking-unity/hierarchy.png)

2. **Play Mode** で **SaiAuth** から別々のアカウントにログインし、プロフィールが異なることを確認します。

3. **GamerProgress** の **Get Progress** でセーブを読み込みます。未作成の場合のみ **Create Progress** を使います。[Gamer Progress の手順](/tutorials/guides/create-gamer-progress)も参照してください。

ParrelSync のクローンで login と gamer progress が緑になっています。`forming` はパーティーの編成中です。まだ所属していない場合は表示が異なります。

![ParrelSync · Logged in / Ready](/tutorial-guides/matchmaking-unity/sync.png)

## 2. Inspector で確認する

1. Hierarchy の **SaiServer** を展開し **Matchmaking** を選択します。`login = Logged in` と `gamer progress = Ready` を確認し、未完了なら **Show SaiAuth** または **Show GamerProgress** から設定します。

2. **Auto Sync** を押し、**Stop Sync** に変わったらそのままにします。**Sync Once** は 1 回だけ更新します。最初の応答で `party`、`ticket`、`match` を見て前回の状態を復元します。

3. **Load Modes** で Duel を選ぶか **mode key** にキーを貼り付け、**Pooling** を確認します。パーティー参加中はそのキーに固定されます。

ローカルゲームに接続したデモでは **Load Modes** に `ranked_1v1`（Pooling、8 席）と `room`（Room、4 席）が表示されます。名前の横の定員を確認し、作成したモードの **Use** を押します。画像ではパーティーに参加中のため選択できません。

![Load Modes · Pooling / Room](/tutorial-guides/matchmaking-unity/modes.png)

## 3. C# から接続する

`DuelLobby.cs` を有効な GameObject に追加します。Gamer Progress の取得または作成成功後に `Connect()` を呼び、両方の Console を見比べます。`StartSync()` を再度呼んでも同期ループは増えません。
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

状態を受け取り、進行中の検索や対戦がないことを確認して検索ボタンを有効にします。毎フレーム `Sync()` を呼ぶ必要はありません。SDK が `poll_after_ms` に従い、失敗時に間隔を延ばします。

---

← [1. マッチメイキングモードの作成と設定](/tutorials/guides/matchmaking-modes) · [3. Pooling でソロとパーティーをマッチング](/tutorials/guides/matchmaking-pooling) →
