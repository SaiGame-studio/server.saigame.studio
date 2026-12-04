Use **Item Definition Writer** to create and update item definitions from your own Unity classes, with the same result as editing each item on the Sai Server dashboard. It runs in the Unity Editor, with or without Play mode. A built game cannot call it.

## Before you start

1. Put these keys in the `.env` file at your Unity project root:

   ```
   GAME_ID=your-game-id
   USERNAME=your-sai-account
   PASSWORD=your-password
   ```

2. The account must be a member of the game's studio with the **items:create** and **items:update** permissions.
3. To use a server other than production, also set `SERVER_ENDPOINT` in `.env` and turn on **Override server endpoint** on SaiServer.

`.env` stays out of git. The writer never saves the password or its token to a scene or prefab.

## Check it in the Inspector

![Item Definition Writer on the Item child of SaiServer](/tutorial-tips/item-definition-writer/inspector.png)

1. Select the **Item** child of **SaiServer** and open **Item Definition Writer**.
2. `.env GAME_ID`, `.env USERNAME` and `.env PASSWORD` must show a green check.
3. Press **Login**. **Studio access token** turns green. If it shows **no permission**, the account lacks items:create or items:update on this game.
4. If your studio requires two-factor authentication, enter the authenticator code and press **Verify**.
5. Press **Fill Test Data**, then **Create**. The new item's ID fills **Item definition ID**, and **Update by ID** updates it.

## Call it from your class

Save the `id` that `Create` returns with each item in your own data, then use it with `UpdateById`. Send one item at a time:

```csharp
using System.Collections.Generic;
using SaiGame.Services;
using UnityEngine;

public class MyItemSync
{
    private readonly List<MyItem> items;
    private readonly ItemDefinitionWriter writer =
        SaiServer.Instance.GetComponentInChildren<ItemDefinitionWriter>(true);

    public MyItemSync(List<MyItem> items) => this.items = items;

    public void Run() => this.SyncNext(0);

    private void SyncNext(int index)
    {
        if (index >= this.items.Count)
            return;

        MyItem item = this.items[index];
        ItemDefinitionInput input = new ItemDefinitionInput
        {
            item_code = item.Code,
            name = item.Name,
            category = "weapon",
            rarity = "common",
            base_stats = "{\"attack\": 10}",
        };

        if (string.IsNullOrEmpty(item.ItemDefUuid))
        {
            // No saved id yet: create, then save the id right away.
            this.writer.Create(input, created =>
            {
                item.ItemDefUuid = created.id;
                item.Save();
                this.SyncNext(index + 1);
            }, error => this.Fail(item, error, index));
        }
        else
        {
            // Saved id: update the same item.
            this.writer.UpdateById(item.ItemDefUuid, input,
                updated => this.SyncNext(index + 1),
                error => this.Fail(item, error, index));
        }
    }

    private void Fail(MyItem item, string error, int index)
    {
        Debug.LogError($"{item.Code}: {error}");
        this.SyncNext(index + 1);
    }
}
```

`MyItem` stands for your own item class. Save each ID as soon as `Create` returns it: if a run stops halfway, the next run updates the items already created instead of creating them again.

The writer logs in with `.env` on the first call. If two-factor authentication is on, that call fails with `TWO_FACTOR_REQUIRED`: call `writer.VerifyTwoFactor(code, onSuccess, onError)`, then run again.

## Fields

- `category` and `rarity` take the values the dashboard offers, for example `weapon` and `common`.
- `base_stats` and `metadata` are JSON objects written as strings. On update they replace the whole object on the server.
- An empty `base_stats` or `metadata`, and a `max_stack_size` or `max_owned_quantity` of 0, are not sent.
- A generator item lists its output items by ID, so create the output items first.

## Errors

The error callback receives the HTTP status and the server message, for example `HTTP 409: item_code already exists`.

| Status | Meaning | What to do |
| --- | --- | --- |
| 400 | A field is invalid. | Fix the field named in the message. |
| 404 | The saved ID does not exist in this game. | Check `GAME_ID`, or clear the ID to create the item again. |
| 409 | The `item_code` already exists. | Usually an earlier ID was not saved: find the item on the dashboard and save its ID. |
| 422 | The game reached its item limit. | Raise the limit from the game's Plugins page. |
| No permission | The account lacks items:create or items:update. | Use a studio member with item permissions. |

The writer waits and retries on its own when the server rate limit is reached, and renews an expired token.
