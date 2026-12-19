First verify both clients can load the same mode. Use two independent sessions, such as the Editor and a build with login and matchmaking controls. For an Inspector-only walkthrough, open separate project copies in two Editors.

## 1. Prepare two players

1. [Import ss-unity](/tutorials/guides/import-unity-package) and drag the `Assets/SaiGame/Prefabs/SaiServer` prefab into the scene. Match the **Game ID**, name and API environment to the dashboard where you created Duel. A production endpoint cannot see a local game.

![Select Matchmaking under SaiServer in the demo scene before Play](/tutorial-guides/matchmaking-unity/hierarchy.png)

2. Enter **Play Mode**. Sign in through **SaiAuth** with different accounts. Verify distinct profiles so both windows do not control the same player.

3. Select **GamerProgress** and click **Get Progress**. Use **Create Progress** only for a player without a save for this game. See [Gamer Progress](/tutorials/guides/create-gamer-progress).

On the ParrelSync clone, login and gamer progress are green. The party is `forming`. Your state may differ if you have no party yet.

![ParrelSync · Logged in / Ready](/tutorial-guides/matchmaking-unity/sync.png)

## 2. Check the Inspector

1. Expand **SaiServer** in the Hierarchy and select **Matchmaking**. Look for `login = Logged in` and `gamer progress = Ready`. Use **Show SaiAuth** or **Show GamerProgress** to resolve a missing condition.

2. Click **Auto Sync**. Leave it running when the button reads **Stop Sync**. **Sync Once** refreshes once. Wait for the first reply and inspect `party`, `ticket` and `match` to recover existing sessions.

3. Click **Load Modes** and select Duel or paste its key into **mode key**. Verify **Pooling** is selected. While in a party, the key is locked to that party.

The demo project connects to a local game. **Load Modes** returns `ranked_1v1` (Pooling, 8 seats) and `room` (Room, 4 seats). Read the capacity next to the name and click **Use** on your own mode. Here **Use** is locked because the player already belongs to a party.

![Load Modes · Pooling / Room](/tutorial-guides/matchmaking-unity/modes.png)

## 3. Connect your game with C#

Attach `DuelLobby.cs` to an active GameObject. Call `Connect()` after successfully loading or creating Gamer Progress. Compare the two Consoles. Calling `StartSync()` again keeps a single polling loop.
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

Enable search after receiving state and checking for an existing ticket or match. Avoid calling `Sync()` per frame. The SDK follows `poll_after_ms` and backs off on failures.

---

← [1. Create a matchmaking mode](/tutorials/guides/matchmaking-modes) · [3. Pooling for solo players and parties](/tutorials/guides/matchmaking-pooling) →
