New games start empty. Click **Create 2-player mode** to save a mode and copy its key. The default search limit is 60 seconds. Region and build group both use `default`.

Use the pencil on Saved Mode to change players (2–16), team setup, teams per match or game rules. Choose no teams, co-op (everyone on one team) or versus (equal teams). Existing searches and matches keep their settings.

Game rules is only a label that tells players how the mode is meant to be played. The server never checks gameplay: it connects players, keeps the player list and stores each match's actions in the order received. Your game decides whose turn it is and which moves are legal. External modes require a room service.

## Unity SDK

Use the same key for every player. Read `seat` for identity; a team may be shared or absent. Send actions with `SubmitAction` and apply the polled pages from `OnMatchActions` in `seq` order.

`StartSync()` / `QuickPlay` / `CreateParty` / `SetReady` / `OnMatchActions` / `SubmitAction`
