In **Pooling**, each party submits one search, even a party of one. A team is assigned in the match. A and B are opponents in Duel, so each creates a separate party.

## 1. Match the search settings

Open **Modes → Duel** and note **Gameplay Regions** and **Build Groups**. For the sample, enter `default` for both **gameplay region** and **build group** in the Inspector. If you split builds into `v1` and `v2`, use the same compatible group on both clients.

![Check party size, queue time, region and build group](/tutorial-guides/matchmaking-modes/pool.png)

Check **allowed party size** before inviting a friend. The local mode shown allows 1–2 players per party. In lesson 1’s Duel each player searches separately.

![Pooling · Create Party / Queue in Pool](/tutorial-guides/matchmaking-pooling/queue.png)

## 2. Pair two clients in the Inspector

1. On A, choose **Pooling → Create Party**. Wait for your member row, click **Ready** there, then **Queue in Pool**. Look for a `ticket`.

2. Keep B out briefly. Check **Activity → Queue** for one search in an isolated game. To try cancellation, click **Leave Pool** and queue again.

3. Repeat step 1 on B with its own party. Both clients should show the same `match_id`, different `seat` values and, in Duel, different `team` values. A fast match may skip the visible ticket on B.

## 3. Add a solo search button

Add these methods to lesson 2’s `DuelLobby` and bind each through **Button → On Click()**. Substitute your key and both pool values. `QuickPlay` creates or reuses a solo party. Use it when you have no active search.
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

Disable the button while awaiting a reply. `CancelSearch` cancels for the entire party. Once a `match_id` exists, show the match and use `LeaveMatch()` to exit.

## 4. Extend to 2v2

1. Create another Pooling mode. Set **Max Players** to 4, **Versus**, 2 teams, **Ready Players to Start** to 4 and **Largest Party** to 2. Each party must fit on one team.

2. A clicks **Create Party** and shares the invite code. B fills **party code** and clicks **Join Party**. In C# use `CreateParty(key)`, `LastInviteCode` and `JoinParty(code)`. Wait for both members to sync before marking ready.

In this ParrelSync session the clone is the **Leader**. `members = 2` and `ready = 0/2` mean both players joined but neither is ready.

![Leader · ready 0/2](/tutorial-guides/matchmaking-pooling/leader.png)

3. Each member calls `SetReady(true)`. After sync the leader calls `StartSearch("default", "default")`. Repeat with C and D in another party. A and B should share a team and have different seats.

In the main Editor, find **You** under **Member** and click **Ready**. Once both are ready, only the leader clicks **Queue in Pool**. The dashes show the state before searching.

![Member · Ready / Unready](/tutorial-guides/matchmaking-pooling/member.png)

---

← [2. Connect ss-unity and sync players](/tutorials/guides/matchmaking-unity) · [4. Create, join and start a room](/tutorials/guides/matchmaking-rooms) →
