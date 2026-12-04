Use **Entity Definition Writer** to create and update entity definitions (enemies, rooms, relics, defense units, bosses, NPCs) from your own Unity classes, with the same result as editing each entity on the Sai Server dashboard. It runs in the Unity Editor, with or without Play mode. A built game cannot call it.

## Before you start

1. Put these keys in the `.env` file at your Unity project root:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. The account must be a member of the game's studio with the **entity:manage** permission.

`.env` stays out of git. The writer never saves the password or its token to a scene or prefab.

Entity Definition Writer and [Item Definition Writer](/tutorials/guides/item-definition-writer) share one login: log in, verify or log out in either one and the other follows.

## Check it in the Inspector

![Entity Definition Writer on the Entity child of SaiServer](/tutorial-lua/entity-definition-writer/inspector.png)

1. Select the **Entity** child of **SaiServer** and open **Entity Definition Writer**.
2. `.env GAME_ID`, `.env USERNAME` and `.env PASSWORD` must show a green check.
3. Press **Login**. **Studio access token** turns green. If it shows **no permission**, the account lacks entity:manage on this game.
4. If your studio requires two-factor authentication, enter the authenticator code and press **Verify**.
5. Press **Fill Test Data**, then **Create**. The new entity's ID fills **Entity definition ID**, and **Update by ID** updates it.

## Call it from your class

Save the `id` that `Create` returns with each entity in your own data, then use it with `UpdateById`. Send one entity at a time:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyEnemySync
{
    private readonly List<MyEnemy> enemies;
    private readonly EntityDefinitionWriter writer =
        SaiServer.Instance.GetComponentInChildren<EntityDefinitionWriter>(true);

    public MyEnemySync(List<MyEnemy> enemies) => this.enemies = enemies;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.enemies.Count)
            return;

        MyEnemy enemy = this.enemies[index];
        EntityDefinitionInput input = new EntityDefinitionInput
        {
            entity_key = enemy.Key,
            entity_type = "enemy",
            name = enemy.Name,
            rarity = "common",
            stats = "{\"hp\": 100, \"attack\": 10}",
            abilities = "[{\"id\": \"bite\", \"damage\": 5}]",
        };

        if (string.IsNullOrEmpty(enemy.EntityDefUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                enemy.EntityDefUuid = created.id;
                enemy.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(enemy, error, index));
        }
        else
        {
            // Saved id: update the same entity.
            this.writer.UpdateById(enemy.EntityDefUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(enemy, error, index));
        }
    }

    private void Fail(MyEnemy enemy, string error, int index)
    {
        Debug.LogError($"{enemy.Key}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyEnemy` stands for your own class. Save each ID as soon as `Create` returns it: if a run stops halfway, the next run updates the entities already created instead of creating them again.

The writer logs in with `.env` on the first call. If two-factor authentication is on, that call fails with `TWO_FACTOR_REQUIRED`: call `writer.VerifyTwoFactor(code, onSuccess, onError)`, then run again.

## Fields

- `entity_type` is one of `enemy`, `room`, `relic`, `defense_unit`, `boss`, `npc` or `other`.
- `entity_key` must be unique in the game. It is sent on create only; update does not change it.
- `rarity` is one of `common`, `uncommon`, `rare`, `epic`, `legendary`, `set_item`, `mythic` or `Unique`.
- `stats` and `metadata` are JSON objects written as strings. `abilities` is a JSON array, and each ability needs its own `id`. On update they replace the whole value on the server.
- An empty `description`, `icon_url`, `rarity`, `stats`, `abilities` or `metadata` is not sent.
- `is_active` is sent on update only.

## Errors

The error callback receives the HTTP status and the server message, for example `HTTP 409: entity_key already exists`.

| Status | Meaning | What to do |
| --- | --- | --- |
| 400 | `entity_type`, `rarity` or another field is invalid. | Fix the field named in the message. |
| 403 | The game reached its entity definition limit. | Raise the limit from the game's Plugins page. |
| 404 | The saved ID does not exist in this game. | Check `GAME_ID`, or clear the ID to create the entity again. |
| 409 | The `entity_key` already exists. | Usually an earlier ID was not saved: find the entity on the dashboard and save its ID. |
| 422 | `stats` or `abilities` is invalid. | Fix the value named in the message, for example an ability without an `id`. |
| No permission | The account lacks entity:manage. | Use a studio member with entity permissions. |

The writer waits and retries on its own when the server rate limit is reached, and renews an expired token.
