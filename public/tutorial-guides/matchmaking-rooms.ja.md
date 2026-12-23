A が特定の部屋に B を招く場合は **Room** を使います。Pooling を試した後は進行中の対戦を終えるか検索を取り消し、元のパーティーを退出してから切り替えます。

## 1. 管理画面で Friends を作成する

1. **Modes → New Mode** で `Friends` を作成します。**Room** を選んで確定し、**Mode Enabled** をオンにしてキーをコピーします。

2. 定員と開始人数を 2 にします。対戦なら **Versus**、協力なら **Co-op** を選びます。非公開ルームを試すため **Allow room code** をオンにします。Pooling の地域・ビルド欄は非表示になります。

![Room とコードを有効にした Friends](/tutorial-guides/matchmaking-modes/room.png)

再生前のため **Room** のボタンはグレー表示です。再生して Room モードを選び、A で **Create Room**、B で **List Rooms** を押します。

![Room · Create Room / List Rooms](/tutorial-guides/matchmaking-rooms/controls.png)

## 2. 公開ルームを試す

1. 両者が **Auto Sync** を有効にして **Load Modes** で Friends を選びます。A が **Room → Create Room** を押し、リーダーの行を確認して公開状態にします。

2. B は **List Rooms** で A のルーム ID と空席を確認し、**Join** を押します。満員になったら一覧を更新します。

3. 両方に 2 人が表示されたら B が **Ready** を押します。A は B の準備を確認して **Start Match** を押します。全員準備済みでもリーダーの開始操作が必要です。両端末の `match_id` を照合します。

## 3. 非公開ルームのコードを試す

新しい部屋で同期後、A が自分の行の **Make Private** を押すか `SetRoomPrivate(true)` を呼び、現在の招待コードを B に伝えます。非公開でも一覧に表示される場合があります。B は部屋の横にコードを入力して **Join** を押します。`RotateInviteCode` 後は新しいコードを使います。

## 4. DuelLobby に操作を追加する

以下を `DuelLobby` に追加し、それぞれ対応するボタンから呼びます。選択した行の `room_id` を渡し、公開ルームではコードを空文字にします。
```csharp
public void Host()
{
    mm.CreateParty("friends", created => mm.Sync(),
        error => Debug.LogError(error));
}

public void Browse()
{
    mm.ListRooms("friends", result =>
    {
        if (result.rooms == null) return;
        foreach (var room in result.rooms)
            Debug.Log($"{room.room_id} {room.players}/{room.max_players} {room.state}");
    }, error => Debug.LogError(error));
}

public void JoinSelected(string roomId, string code)
{
    mm.JoinRoom(roomId, joined => mm.Sync(),
        error => Debug.LogError(error), roomCode: code);
}

public void GuestReady() => mm.SetReady(true, ShowState, error => Debug.LogError(error));
public void StartAsLeader() => mm.StartRoom(ShowState, error => Debug.LogError(error));
```

`CurrentState.party` が対象の部屋になってから準備します。メンバー変更時は同期して最新の `roster_revision` を取得します。開始前は **Leave Room** または `LeaveParty()` で退出します。

---

← [3. Pooling でソロとパーティーをマッチング](/tutorials/guides/matchmaking-pooling) · [5. HTTP 対戦での操作送信と終了](/tutorials/guides/matchmaking-actions) →
