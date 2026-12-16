New games start with no modes. Opening the Matchmaking tab leaves the game unchanged.

## 1. Create a mode
Click **Create Turn-based 1v1** once. The server saves an enabled mode for this game and shows its generated key. Use that key for both players. Public search and private invites are on, with a 60-second search limit and the `default` region and build group. Edit these settings and choose **Save** to create a new rules version. Choose **Create Turn-based 1v1** again for a separate variant. The team format comes from the turn engine. HTTP polling is the client connection.

| Setting | Meaning |
| :--- | :--- |
| **Mode enabled** | Players can use the mode at all. |
| **Private matches** | A party leader can start a match with the party only. |
| **Public matchmaking** | Parties and solo players can search for other players. |
| **Teams per match / Players per team** | For example 2 teams of 4 for 4v4. One team means players fill a co-op match together. |
| **Smallest party / Largest party** | Party sizes allowed to search. |
| **Solo players fill empty seats** | When off, only a party of a full team can search. |
| **Fewest / Most players in a private match** | Roster limits for private matches. |
| **Start with empty seats / Fewest players to start** | Whether a room may start short-handed. |
| **Reconnect window** | How long a disconnected player's seat is kept. |
| **Search time limit** | A search ends after this many seconds. |
| **Gameplay regions / Build groups** | Only players in the same region and build group are matched. |

## 2. Let room creators change settings (external modes only)
Turn on **Room creators may change settings**, then pick which settings they may change. Their values must stay within your ranges. Matches with changed settings are marked as custom.

## 3. Use it from the game
In the Unity SDK, add the **Matchmaking** component under **SaiServer**, call `StartSync()` after login, then `CreateParty`, `SetReady`, `StartSearch`, `QuickPlay` or `StartPrivateMatch`. A player can be in only one active match per game at a time.

> Modes with the turn-based rule enter `in_progress` directly. Keep `StartSync()` running, read `OnTurns` and use `SubmitTurn` for public moves. Each move renews the 24-hour reconnect window. Your game defines legal actions. Other modes still require a room service and time out after 60 seconds without confirmation.
