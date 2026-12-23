**Pooling** では 1 人でもパーティー単位で検索します。チームは対戦時に割り当てられます。Duel の A と B は対戦相手なので別々にパーティーを作ります。

## 1. 検索条件をそろえる

**Modes → Duel** で **Gameplay Regions** と **Build Groups** を確認します。例では Inspector の **gameplay region** と **build group** に `default` を入力します。`v1` と `v2` を分けている場合は両端末で同じ互換グループを選びます。

![パーティー上限、待機時間、地域、ビルドの確認](/tutorial-guides/matchmaking-modes/pool.png)

招待前に **allowed party size** を確認します。画像のローカルモードは 1〜2 人です。第 1 回の Duel では 1 人ずつ検索します。

![Pooling · Create Party / Queue in Pool](/tutorial-guides/matchmaking-pooling/queue.png)

## 2. Inspector で 2 人を組み合わせる

1. A で **Pooling → Create Party** を押します。自分の行が表示されたら **Ready**、**Queue in Pool** の順に押し、`ticket` を確認します。

2. B はまだ参加せず、他の利用者がいないゲームの **Activity → Queue** に検索が 1 件出ることを確認します。キャンセルを試す場合は **Leave Pool** を押して再検索します。

3. B も別のパーティーで手順 1 を実行します。両端末で `match_id` が一致し、`seat` と Duel の `team` が異なれば成功です。すぐ成立すると B ではチケットが見えないことがあります。

## 3. ソロ検索ボタンを追加する

第 2 回の `DuelLobby` に追加し、**Button → On Click()** に割り当てます。キーと 2 つの `default` は実際の値に置き換えます。`QuickPlay` は 1 人のパーティーを作成または再利用します。検索中は呼びません。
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

応答待ちの間はボタンを無効にします。`CancelSearch` はパーティー全体の検索を取り消します。`match_id` があれば対戦画面へ進み、退出には `LeaveMatch()` を使います。

## 4. 2 対 2 に拡張する

1. 別の Pooling モードで **Max Players** を 4、**Versus** を 2 チーム、**Ready Players to Start** を 4、**Largest Party** を 2 にします。パーティーは 1 チームに収まる人数にします。

2. A が **Create Party** で招待コードを共有し、B が **party code** に入力して **Join Party** を押します。C# では `CreateParty(key)`、`LastInviteCode`、`JoinParty(code)` を使います。2 人が表示されてから準備します。

この ParrelSync の例ではクローンが **Leader** です。`members = 2` と `ready = 0/2` は 2 人参加済みで、まだ誰も準備していない状態です。

![Leader · ready 0/2](/tutorial-guides/matchmaking-pooling/leader.png)

3. 全員が `SetReady(true)` を呼び、同期後にリーダーが `StartSearch("default", "default")` を実行します。C と D も別パーティーで繰り返し、A と B が同じチームで別の席か確認します。

元の Editor では **Member** の **You** 行で **Ready** を押します。両者の準備が完了したらリーダーだけが **Queue in Pool** を押します。画像の `-` は検索前の表示です。

![Member · Ready / Unready](/tutorial-guides/matchmaking-pooling/member.png)

---

← [2. ss-unity の接続とプレイヤーの同期](/tutorials/guides/matchmaking-unity) · [4. ルームの作成・参加・開始](/tutorials/guides/matchmaking-rooms) →
