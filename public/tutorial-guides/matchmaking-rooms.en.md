Use **Room** when A wants B in a specific lobby. After Pooling, finish any match, cancel any outstanding search and leave the old party before switching modes.

## 1. Create Friends on the dashboard

1. Under **Modes → New Mode**, create `Friends`. Choose **Room**, confirm and enable **Mode Enabled**. Copy the new key.

2. Set capacity and start threshold to 2. Pick **Versus** for opponents or **Co-op** for teammates. Enable **Allow room code** for the private room exercise. Pool region and build fields disappear.

![Friends with Room selected and codes enabled](/tutorial-guides/matchmaking-modes/room.png)

The **Room** controls are dimmed in this capture taken before Play. In Play Mode select a Room mode and use **Create Room** on A and **List Rooms** on B.

![Room · Create Room / List Rooms](/tutorial-guides/matchmaking-rooms/controls.png)

## 2. Try a public room

1. Both players enable **Auto Sync**, click **Load Modes** and select Friends. A clicks **Room → Create Room**. Wait for the leader row and keep the room public.

2. B clicks **List Rooms**, checks A’s room ID and occupancy, then clicks **Join**. Refresh the list if the room has filled up.

3. Once both lists show two players, B clicks **Ready**. A checks B’s status and clicks **Start Match**. The leader must start even when all guests are ready. Compare `match_id` on both clients.

## 3. Try a private room code

Repeat with a new room. After the party syncs, A clicks **Make Private** on the leader row or calls `SetRoomPrivate(true)` and shares the current invite code with B. Private rooms can still appear in the list. B enters the code beside the room before clicking **Join**. After `RotateInviteCode`, use the new code.

## 4. Bind room controls in DuelLobby

Add these methods inside `DuelLobby`. Trigger them separately from the corresponding controls. Pass the selected row’s `room_id` and an empty code for a public room.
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

Wait for `CurrentState.party` to show the right room before readying. Sync after membership changes to get the latest `roster_revision`. Before a match, exit via **Leave Room** or `LeaveParty()`.

---

← [3. Pooling for solo players and parties](/tutorials/guides/matchmaking-pooling) · [5. Send moves and finish an HTTP match](/tutorials/guides/matchmaking-actions) →
