New games start empty. Click **New Mode** to save a mode and copy its key. The default max queue time is 30 minutes. Region and build group both use `default`.

Use the pencil on Saved Mode to change players (2–16), team setup, teams per match or game rules. Choose no teams, co-op (everyone on one team) or versus (equal teams). Existing searches and matches keep their settings.

Game rules is only a label that tells studio members how the mode is meant to be played. The server never checks gameplay: it connects players, keeps the player list and stores each match's actions in the order received. Your game decides whose turn it is and which moves are legal.

## Unity SDK

Use the same key for every player. Read `seat` for identity; a team may be shared or absent. Send actions with `SubmitAction` and apply the polled pages from `OnMatchActions` in `seq` order.

`StartSync()` / `QuickPlay` / `CreateParty` / `SetReady` / `OnMatchActions` / `SubmitAction`
