**The game owner must contact Sai to enable this feature for each game.** Send your Game ID and request a 24-hour battle session limit. Until Sai enables it, the server uses **30 minutes** even when you request a longer session.

<button id="tutorial-battle-chat" type="button">Chat now</button>

### 1. Check access

After Sai confirms activation, reload the game details. The read-only setting `settings.allow_battle_session_max_24h` should be `true`.

### 2. Create the session in Lua

Pass the lifetime **in seconds** as the second argument to `game.battle_session_create`. This example sets the maximum lifetime to **86,400 seconds**.

```lua
local timelife = 24 * 60 * 60
local session_id, err = game.battle_session_create({
    round = 1,
    player_hp = 100,
    enemy_hp = 80
}, timelife)

if err then
    output.error = err
    return
end

output.session_id = session_id
```

Save `output.session_id` to resume the battle. If the player already has an active battle, resume or end it before creating another one.

### 3. Check the expiration time

As the same player, call `GET /api/v1/games/{game_id}/me/battle-sessions`. In `sessions`, find the entry whose `id` matches `output.session_id`. If the battle started at 09:00 UTC today, `expires_at` should be around 09:00 UTC tomorrow.

Once enabled, `timelife` must be an integer from 1 to 86,400. Invalid values return an error. Omit the argument to use the 30-minute default. Updating the battle state does not extend the deadline.
