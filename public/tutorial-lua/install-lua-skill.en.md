Install the **ss-go Lua** skill so your AI coding agent (Claude Code or Codex) can write, review and debug Sai Server Lua scripts for you. The skill teaches the agent the server's Lua API contract, the sandbox rules and the return schemas of the `game.*` functions.

**In this guide you will:**
- install the **ss-go Lua** skill, either from GitHub through your agent or by copying a release into your project,
- ask the agent to write a Lua script,
- keep the skill up to date.

## Before you start

- [Claude Code](https://claude.com/claude-code) or [Codex](https://github.com/openai/codex) installed and signed in.
- Read [Hello World](/tutorials/lua-guides/hello-world) to see how scripts are created and run on Sai Server.

<!-- tab: git | Install from GitHub -->
The skill is published as a plugin in the [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins) repository.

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

## Option C: Editor extension

Using an editor extension (for example Claude Code or Codex in VS Code)? Just give your AI agent the link `https://github.com/SaiGame-studio/agent-plugins` and ask it to install the **ss-go-lua** plugin for you.

## Update the plugin

| Agent | Command |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

**The plugin is not found?** Check that the marketplace was added: the marketplace name is `saigame` and the plugin name is `ss-go-lua`.

<!-- tab: release | Download a release -->
Use this when you prefer not to add a marketplace: download the skill files and copy them into your game project.

## Download the skill

1. Open [SaiGame-studio/ss-unity releases](https://github.com/SaiGame-studio/ss-unity/releases).
2. In the latest release, under **Assets**, download `ss-go-lua-ai-contract-pack-vX.X.X.zip`.
3. Unzip it. You get a folder `ss-go-lua-ai-contract-pack/` that holds a `.agents` folder and a `.saigame` folder.

## Copy it into your project

1. Copy the **contents** of `ss-go-lua-ai-contract-pack/` (the `.agents` and `.saigame` folders, not the outer folder) into the root folder of your Unity project, the folder that holds `Assets/`. Merge them with folders that already exist.

```text
<your-unity-project>/
├── Assets/
├── .agents/skills/ss-go-lua/
└── .saigame/
```

2. **Claude Code only:** Claude Code reads project skills from `.claude/skills/`, so also copy `.agents/skills/ss-go-lua` to `.claude/skills/ss-go-lua`. Codex reads `.agents/skills/` as it is.
3. Start a **new** agent session in the project folder and ask it to use the **ss-go-lua** skill.

Folders whose names start with a dot are hidden: turn on hidden items in File Explorer or press `Cmd + Shift + .` in Finder to see them. They sit outside `Assets/`, so Unity does not import them.

## Update the skill

Download the zip from the newest release and copy it again, replacing the old files. The installed version is in `.saigame/manifest.json`.

**The skill is not found?** Check that `SKILL.md` is at `.agents/skills/ss-go-lua/SKILL.md` (or `.claude/skills/ss-go-lua/SKILL.md` for Claude Code), not inside an extra `ss-go-lua-ai-contract-pack` folder.

<!-- /tabs -->

## Ask the agent for a script

Describe the game logic and the expected `payload` and `output`. For example:

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**Expected result:** the agent returns a Lua script body that follows the server's sandbox rules. Paste it into the web Lua editor, save, and run it with a test payload as in [Hello World](/tutorials/lua-guides/hello-world).

## Common problems

- **The skill is not listed.** Start a new session after installing.
- **The script fails on the server.** Always run the generated script in the web editor with a test payload before using it in your game.

## Next steps

- [Hello World](/tutorials/lua-guides/hello-world)
- [Lua API overview](/tutorials/lua-guides/overview)
