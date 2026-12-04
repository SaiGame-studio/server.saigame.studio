Use **Entity Pool Writer** to create and update entity pools, with their entries, from your own Unity classes, with the same result as editing each pool on the Sai Server dashboard. A pool is a weighted list of entity definitions. It runs in the Unity Editor, with or without Play mode. A built game cannot call it.

## Before you start

1. Put these keys in the `.env` file at your Unity project root:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. The account must be a member of the game's studio with the **entity:manage** permission.
3. Create the entity definitions first, for example with [Entity Definition Writer](/tutorials/lua-guides/entity-definition-writer). Entries point to them by ID.

`.env` stays out of git. The writer never saves the password or its token to a scene or prefab.

Entity Pool Writer, Entity Definition Writer and Item Definition Writer share one login: log in, verify or log out in any of them and the others follow.

## Check it in the Inspector

![Entity Pool Writer on the Entity child of SaiServer](/tutorial-lua/entity-pool-writer/inspector.png)

1. Select the **Entity** child of **SaiServer** and open **Entity Pool Writer**.
2. `.env GAME_ID`, `.env USERNAME` and `.env PASSWORD` must show a green check.
3. Press **Login**. **Studio access token** turns green. If it shows **no permission**, the account lacks entity:manage on this game.
4. If your studio requires two-factor authentication, enter the authenticator code and press **Verify**.
5. Press **Fill Test Data**, then **Create**. When **Entity Definition Writer** on the same object has an **Entity definition ID**, the test pool gets that entity as its entry. The new pool's ID fills **Entity pool ID**, and **Update by ID** updates it.

## Call it from your class

Save the `id` that `Create` returns with each pool in your own data, then use it with `UpdateById`. Send one pool at a time:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyWaveSync
{
    private readonly List<MyWave> waves;
    private readonly EntityPoolWriter writer =
        SaiServer.Instance.GetComponentInChildren<EntityPoolWriter>(true);

    public MyWaveSync(List<MyWave> waves) => this.waves = waves;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.waves.Count)
            return;

        MyWave wave = this.waves[index];
        EntityPoolInput input = new EntityPoolInput
        {
            pool_key = wave.Key,
            name = wave.Name,
        };
        foreach (MyWaveEnemy enemy in wave.Enemies)
        {
            input.entries.Add(new EntityPoolEntryInput
            {
                entity_definition_id = enemy.EntityDefUuid,
                weight = enemy.Weight,
            });
        }

        if (string.IsNullOrEmpty(wave.PoolUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                wave.PoolUuid = created.id;
                wave.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(wave, error, index));
        }
        else
        {
            // Saved id: update the same pool.
            this.writer.UpdateById(wave.PoolUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(wave, error, index));
        }
    }

    private void Fail(MyWave wave, string error, int index)
    {
        Debug.LogError($"{wave.Key}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyWave` and `MyWaveEnemy` stand for your own classes. Save each ID as soon as `Create` returns it: if a run stops halfway, the next run updates the pools already created instead of creating them again.

`Create` and `UpdateById` send more than one request: the pool, then its metadata and entries. If a later request fails after the pool was created, the error message gives the new pool's ID. Save it and call `UpdateById`.

The writer logs in with `.env` on the first call. If two-factor authentication is on, that call fails with `TWO_FACTOR_REQUIRED`: call `writer.VerifyTwoFactor(code, onSuccess, onError)`, then run again.

## Fields

- `pool_key` must be unique in the game: a lowercase letter, then lowercase letters, digits or `_`, 64 characters at most. It is sent on create only; update does not change it.
- `name` is 1 to 128 characters. `description` is 500 characters at most.
- `metadata` is a JSON object written as a string. Its values are strings, string arrays or nested objects. An empty `metadata` is not sent, so it cannot clear the server value.
- `entries` replaces every entry of the pool. On update, an empty list removes all entries. A pool holds 200 entries at most, each entity once.
- `weight` is 0 to 10000. A higher weight is picked more often.

## Errors

The error callback receives the HTTP status and the server message, for example `HTTP 409: pool_key already exists`.

| Status | Meaning | What to do |
| --- | --- | --- |
| 400 | `pool_key` or a `weight` is invalid. | Fix the value named in the message. |
| 403 | The game already has 1000 pools. | Delete pools you no longer use. |
| 404 | The saved pool ID, or an entry's entity definition, does not exist in this game. | Check `GAME_ID` and the IDs, or clear the pool ID to create it again. |
| 409 | The `pool_key` already exists, or an entity appears twice in `entries`. | Save the existing pool's ID, or remove the duplicate entry. |
| 422 | More than 200 entries. | Split the entities into more pools. |
| 500 | Often an empty or too long `name`, a too long `description`, or invalid `metadata`. | Check these fields. |
| No permission | The account lacks entity:manage. | Use a studio member with entity permissions. |

The writer waits and retries on its own when the server rate limit is reached, and renews an expired token.
