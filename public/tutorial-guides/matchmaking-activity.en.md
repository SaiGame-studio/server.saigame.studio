Open **Games → Matchmaking → Activity** for your game. Click refresh on the right after each step. The sample shows A waiting before B searches.

![One player waiting in Duel v3 with no running match](/tutorial-guides/matchmaking-modes/activity.png)

## 1. Read the four lists

- **Queue** counts one search per party. A party of two adds 2 to **Players in Queue** and 1 to **Searches in Queue**. Compare **Mode**, version, **Region / build** and **Expires at**.
- **Rooms** tracks rooms. If B cannot find A, check mode, free seats and room state. Late entry needs **Joining a running match**, an empty seat and no finish vote yet.
- **Matches** shows running games. Compare the match ID with Unity after pairing. A missing ticket can also mean cancellation or expiry.
- **Finished** shows how the match closed. Compare `completed` with `aborted` and inspect reasons such as `mutual_finish` or `all_left`. For rewards, check processing status separately and review **Modes → Match reward** and **Event rules**.

## 2. Troubleshoot by symptom

**Duel missing from Load Modes.** Check Game ID, API environment, **Mode Enabled**, login and Gamer Progress. Copy **Mode Key** instead of typing the display name.

**Both players wait.** Compare the two Queue rows. For different regions or builds, cancel and retry with matching values. Otherwise inspect **Team forming**, the start threshold and party sizes. **Max Queue Time** controls expiry. `0` means unlimited.

**Ready but stuck.** The Pooling leader clicks **Queue in Pool**. The Room leader clicks **Start Match**. For `No current party. Sync first.`, click **Sync Once** and verify membership before retrying.

**Connection lost.** Inspect `SyncStatus` and `SecondsSinceLastSync`. After 15 seconds of silence the seat may appear in `disconnected_seats`. Reconnect with the same profile within **Reconnect Window**, resume sync and check `match_id`. After expiry check `left_seats`.

## 3. Verify the complete flow

Repeat with distinct profiles. Verify a shared match ID, different seats, identical move order and a finished entry after both confirm. For support, include the key, rules version, time and error code. Hide tokens and invite codes in screenshots.

---

← [5. Send moves and finish an HTTP match](/tutorials/guides/matchmaking-actions) · [1. Create a matchmaking mode](/tutorials/guides/matchmaking-modes)
