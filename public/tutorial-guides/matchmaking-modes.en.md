New games start empty. Click **Create 2-player mode** to save a mode and copy its key. The default search limit is 60 seconds. Region and build group both use `default`.

Create a two-player mode with no teams, alternating turns, public search and private invites.

Use the pencil on Saved Mode to change team setup or rules separately. Choose no teams, co-op (one team of two) or versus (two teams of one). Existing searches and matches keep their settings.

Turn-based play alternates seats A and B. Client-defined play lets either player act repeatedly. A modified client can bypass game rules, so avoid competitive rewards. External modes require a room service.

## Unity SDK

Use the same key for both players. Read `seat` for identity and `IsMyTurn` for alternating turns. A team may be shared or absent.

`StartSync()` / `QuickPlay` / `CreateParty` / `SetReady` / `OnTurns` / `SubmitTurn`
