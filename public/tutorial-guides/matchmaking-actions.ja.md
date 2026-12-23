Pooling または Room で両端末が `state = in_progress` になり、`match_id` が一致するまで待ちます。HTTP では SDK が定期的に操作ログを取得します。ルール判定と盤面表示はゲーム側で行います。

## 1. 操作したプレイヤーを特定する

- `seat` は対戦内の個人を識別します。`team` は共有または空の場合があります。カードを出した人は `action.seat` で判別します。
- `seq` は確定した操作の順番、`next_seq` は次の送信番号です。`has_more` が真の間は SDK が続きを取得します。最新ページまで読み込んでから操作を許可します。

## 2. ログを監視する

`DuelLobby.Connect()` の `mm.StartSync()` の前に次の 2 行を挿入し、`OnDestroy()` に `if (mm != null) mm.OnMatchActions -= ReadPage;` を追加します。最初のページを受け取るため対戦前に登録します。
```csharp
mm.OnMatchActions -= ReadPage;
mm.OnMatchActions += ReadPage;
```

次のメンバーをクラスに追加します。送信応答と同期で二重に反映しないよう、盤面の更新は `ReadPage` にまとめます。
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

## 3. A からカードを送信する

A の確認用ボタンに割り当て、A の手番に 1 回押します。公開するのは場に出したカードだけです。手札やトークンなどの秘密情報は送信しません。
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

両 Console に同じ `seq`、A の席、`play_card card_7` が出れば成功です。ゲームでは操作を検証し、反映またはエラーまで入力を止めます。応答が失われた場合は同じ ID・同じ内容で再送します。`MATCH_ACTION_CONFLICT` なら最新の操作を反映し、再判断して新しい ID を使います。

Inspector の **seat** と **team** の横に操作ボタンがあります。画像は `forming` 中で `match` は空です。対戦 ID が表示されてから **Finish Match** または **Leave Match** を使います。

![Start Match / Finish Match / Leave Match](/tutorial-guides/matchmaking-actions/finish.png)

## 4. 終了と退出

1. A が **Finish Match** または `mm.FinishMatch()` で終了を提案します。`finish_seats` を確認し、B も同期後に承認します。残っている全員が承認したら **Activity → Finished** を確認します。

2. **Leave Match**（`mm.LeaveMatch()`）は席を返します。**Also leave the party** がオンならパーティーからも退出し、オフなら次の対戦のために残れます。全員退出した場合は `aborted` になります。

---

← [4. ルームの作成・参加・開始](/tutorials/guides/matchmaking-rooms) · [6. Activity での確認とトラブル対応](/tutorials/guides/matchmaking-activity) →
