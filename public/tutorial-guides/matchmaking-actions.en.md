After Pooling or Room, wait for `state = in_progress` and the same `match_id` on both clients. This example uses HTTP. The SDK polls an ordered log. Your game implements the rules and renders the board.

## 1. Identify each move

- `seat` identifies one player within the match. A `team` can be shared or absent. Use `action.seat` to identify who played the card.
- `seq` orders committed actions. `next_seq` is the number for a new command. The SDK fetches additional pages while `has_more` is true. Enable moves only after catching up.

## 2. Observe the log

In `DuelLobby.Connect()`, insert these lines before `mm.StartSync()`. In `OnDestroy()`, add `if (mm != null) mm.OnMatchActions -= ReadPage;`. Subscribe before entering a match to receive the first page.
```csharp
mm.OnMatchActions -= ReadPage;
mm.OnMatchActions += ReadPage;
```

Add these members to the class. Update the board only from `ReadPage` so the submit response and the poll cannot apply the same move twice.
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

## 3. Play a card from A

Bind this method to a demo button on A. Click once on A’s turn. Publish only the played card. Keep the hand, tokens and secrets out of the log.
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

Both Consoles should print the same `seq`, A’s seat and `play_card card_7`. In your game, validate moves and lock input until the move or an error arrives. After a lost reply, retry the identical request with the same ID. For `MATCH_ACTION_CONFLICT`, read the latest move and decide again with a new ID.

Find the controls beside **seat** and **team** in the Inspector. This party is still `forming`, so `match` is empty. Wait for a match ID before using **Finish Match** or **Leave Match**.

![Start Match / Finish Match / Leave Match](/tutorial-guides/matchmaking-actions/finish.png)

## 4. Finish or leave

1. A clicks **Finish Match** or calls `mm.FinishMatch()`. Check `finish_seats`. B syncs and confirms too. The match completes once every remaining player confirms. Check **Activity → Finished**.

2. **Leave Match** (`mm.LeaveMatch()`) releases the seat. **Also leave the party** removes the player from the group too. With it off, the group can stay together. If everyone leaves, expect an `aborted` match.

---

← [4. Create, join and start a room](/tutorials/guides/matchmaking-rooms) · [6. Monitor activity and troubleshoot matchmaking](/tutorials/guides/matchmaking-activity) →
