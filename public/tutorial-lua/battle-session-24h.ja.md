**ゲームごとに、ゲームオーナーから Sai への有効化の依頼が必要です。** ゲーム ID を添えて、バトルセッションの上限を24時間にしたいとお伝えください。有効化されるまでは、長い時間を指定してもセッションの有効期間は**30分**です。

<button id="tutorial-battle-chat" type="button">今すぐチャット</button>

### 1. 設定を確認する

Sai から有効化の連絡を受けたら、ゲーム情報を再読み込みします。読み取り専用の設定 `settings.allow_battle_session_max_24h` が `true` になっていることを確認してください。

### 2. Lua でセッションを作成する

`game.battle_session_create` の第2引数に有効期間を**秒単位**で渡します。次の例では上限の **86,400秒** を指定します。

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

バトルを再開できるように `output.session_id` を保存します。プレイヤーに進行中のバトルがある場合は、そのバトルを再開するか、終了してから新しいバトルを作成してください。

### 3. 有効期限を確認する

同じプレイヤーで `GET /api/v1/games/{game_id}/me/battle-sessions` を呼び出します。`sessions` 内で `id` が `output.session_id` と一致するレコードを探します。今日の日本時間9時に開始した場合、`expires_at` は翌日の日本時間9時頃になります。

有効化後の `timelife` には1から86,400までの整数を指定します。範囲外の値はエラーになります。省略時は30分です。バトルの状態を更新しても有効期限は延長されません。
