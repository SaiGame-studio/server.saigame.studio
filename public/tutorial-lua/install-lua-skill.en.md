Install the **ss-go Lua** skill so your AI coding agent (Claude Code or Codex) can write, review and debug Sai Server Lua scripts for you. The skill teaches the agent the server's Lua API contract, the sandbox rules and the return schemas of the `game.*` functions.

The skill is published in the [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins) repository.

**In this guide you will:**
- add the SaiGame plugin marketplace to your agent,
- install the **ss-go Lua** plugin,
- ask the agent to write a Lua script,
- keep the plugin up to date.

## Before you start

- [Claude Code](https://claude.com/claude-code) or [Codex](https://github.com/openai/codex) installed and signed in.
- Read [Hello World](/tutorials/lua-guides/hello-world) to see how scripts are created and run on Sai Server.

## Option A: Claude Code

1. Add the marketplace and install the plugin:

```sh
claude plugin marketplace add SaiGame-studio/agent-plugins
claude plugin install ss-go-lua@saigame
```

2. Start a **new** Claude Code session.
3. Run `/ss-go-lua:ss-go-lua`, or simply ask Claude to write a SaiGame Lua script.

## Option B: Codex

1. Add the marketplace:

```sh
codex plugin marketplace add SaiGame-studio/agent-plugins
```

2. Start `codex`, run `/plugins`, open the **SaiGame** tab and install **ss-go Lua**.
   In the Codex app, open **Plugins** and add it from the same marketplace.
3. Start a **new** session and ask Codex to use the **ss-go Lua** skill.

## Ask the agent for a script

Describe the game logic and the expected `payload` and `output`. For example:

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**Expected result:** the agent returns a Lua script body that follows the server's sandbox rules. Paste it into the web Lua editor, save, and run it with a test payload as in [Hello World](/tutorials/lua-guides/hello-world).

## Update the plugin

| Agent | Command |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

## Common problems

- **The skill is not listed.** Start a new session after installing.
- **The plugin is not found.** Check that the marketplace was added: the marketplace name is `saigame` and the plugin name is `ss-go-lua`.
- **The script fails on the server.** Always run the generated script in the web editor with a test payload before using it in your game.

## Next steps

- [Hello World](/tutorials/lua-guides/hello-world)
- [Lua API overview](/tutorials/lua-guides/overview)
