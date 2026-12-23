Set up a duel, pair players A and B and verify a move on both clients. Start with a [studio game](/tutorials/guides/create-a-studio) you can edit.

- [2. Connect ss-unity and sync players](/tutorials/guides/matchmaking-unity)
- [3. Pooling for solo players and parties](/tutorials/guides/matchmaking-pooling)
- [4. Create, join and start a room](/tutorials/guides/matchmaking-rooms)
- [5. Send moves and finish an HTTP match](/tutorials/guides/matchmaking-actions)
- [6. Monitor activity and troubleshoot matchmaking](/tutorials/guides/matchmaking-activity)

## 1. Choose how players meet

- **Pooling** lets A search for any compatible opponent. The server pairs compatible searches. Use `Duel` for this example.
- **Room** lets A choose a specific friend. A hosts, B joins and A starts. Create a separate `Friends` mode in lesson 4 to keep Duel intact.

## 2. Create Duel and copy its key

1. Open **Games**, select the game, click the crossed swords **Matchmaking** and open **Modes**. A new game may have an empty list.

2. Click **New Mode**, enter `Duel` and click **Create**. Select the new entry.

![Enter the display name for the duel](/tutorial-guides/matchmaking-modes/create.png)

3. Turn on **Mode Enabled**. Select **Pooling** under **Matching Style** and confirm if prompted. Click the copy icon beside **Mode Key**.

![Select Duel and copy the key in the second column](/tutorial-guides/matchmaking-modes/overview.png)

The screenshots show sample data in the local English dashboard. Your key may be `duel_2` if `duel` was taken. Renaming **Mode Name** keeps the key. Paste the actual key into both clients.

## 3. Configure a two-player duel

Hover over **Max Players**, click the pencil, choose an even number from 2 to 16 and click the disk icon to save. Use **×** to cancel. A lock marks a read-only field. Click **?** beside a label for help.

![Max Players · Save / Cancel](/tutorial-guides/matchmaking-modes/edit.png)

- Set **Max Players** and **Ready Players to Start** to 2 so A waits for B. For a full 2v2, set both to 4.
- Choose **Versus** in **Team Setup** and set **Teams per Match** to 2. **Players per Team** should read 1. Four players split across two teams give two per team. Choose Co-op for one shared team or No teams for individual play.
- Use HTTP for **Client Connection** and `turn_based` for the card example. **Game Rules** describes play. Your game must check turn order and move legality.
- Leave **Joining a running match** off for a fixed pair. Keep **Win Packs** and **Lose Packs** empty for the first run.

![Duel with two teams of one](/tutorial-guides/matchmaking-modes/pool.png)

## 4. Check the outcome before opening Unity

Scroll to **Team forming** and expand **Details**. One player waits, two start, and a third waits for another opponent. These are configuration examples. Open **Activity** for actual searches.

![Outcomes for one, two or three searches](/tutorial-guides/matchmaking-modes/scenarios.png)

Check **Rules Version** after saving. Existing searches and matches retain their settings. If you edit during a trial, cancel old searches and queue both players again.

---

[2. Connect ss-unity and sync players](/tutorials/guides/matchmaking-unity) →
