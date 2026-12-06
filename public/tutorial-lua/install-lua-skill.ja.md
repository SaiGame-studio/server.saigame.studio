**ss-go Lua** スキルをインストールすると、AI コーディングエージェント（Claude Code または Codex）が Sai Server の Lua スクリプトを作成・レビュー・デバッグできるようになります。このスキルは、サーバーの Lua API 仕様、サンドボックスのルール、`game.*` 関数の戻り値スキーマをエージェントに提供します。

**このガイドで行うこと：**
- **ss-go Lua** スキルをインストールする（エージェントから GitHub 経由で、またはリリースをプロジェクトにコピーして）
- エージェントに Lua スクリプトを書いてもらう
- スキルを最新に保つ

## 始める前に

- [Claude Code](https://claude.com/claude-code) または [Codex](https://github.com/openai/codex) をインストールし、サインインしておく。
- [Hello World](/tutorials/lua-guides/hello-world) を読み、Sai Server でのスクリプトの作成と実行方法を確認しておく。

<!-- tab: git | GitHub からインストール -->
スキルは [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins) リポジトリでプラグインとして公開されています。

## 方法 A：Claude Code

1. マーケットプレイスを追加し、プラグインをインストールします：

```sh
claude plugin marketplace add SaiGame-studio/agent-plugins
claude plugin install ss-go-lua@saigame
```

2. Claude Code の **新しい** セッションを開始します。
3. `/ss-go-lua:ss-go-lua` を実行するか、SaiGame の Lua スクリプトを書くよう Claude に依頼します。

## 方法 B：Codex

1. マーケットプレイスを追加します：

```sh
codex plugin marketplace add SaiGame-studio/agent-plugins
```

2. `codex` を起動し、`/plugins` を実行して **SaiGame** タブを開き、**ss-go Lua** をインストールします。
   Codex アプリでは **Plugins** を開き、同じマーケットプレイスから追加します。
3. **新しい** セッションを開始し、**ss-go Lua** スキルを使うよう Codex に依頼します。

## 方法 C：エディター拡張機能

エディター拡張機能（VS Code の Claude Code や Codex など）を使っている場合は、リンク `https://github.com/SaiGame-studio/agent-plugins` を AI エージェントに渡し、**ss-go-lua** プラグインのインストールを依頼するだけで構いません。

## プラグインの更新

| エージェント | コマンド |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

**プラグインが見つからない場合：** マーケットプレイスが追加されているか確認してください。マーケットプレイス名は `saigame`、プラグイン名は `ss-go-lua` です。

<!-- tab: release | リリースをダウンロード -->
マーケットプレイスを追加したくない場合は、スキルのファイルをダウンロードしてゲームプロジェクトにコピーします。

## スキルをダウンロードする

1. [SaiGame-studio/ss-unity のリリース](https://github.com/SaiGame-studio/ss-unity/releases) を開きます。
2. 最新リリースの **Assets** から `ss-go-lua-ai-contract-pack-vX.X.X.zip` をダウンロードします。
3. 解凍します。`.agents` フォルダーと `.saigame` フォルダーを含む `ss-go-lua-ai-contract-pack/` フォルダーができます。

## プロジェクトにコピーする

1. `ss-go-lua-ai-contract-pack/` の **中身**（外側のフォルダーではなく `.agents` と `.saigame`）を、Unity プロジェクトのルートフォルダー（`Assets/` があるフォルダー）にコピーします。同名のフォルダーが既にある場合は統合します。

```text
<your-unity-project>/
├── Assets/
├── .agents/skills/ss-go-lua/
└── .saigame/
```

2. **Claude Code のみ：** Claude Code はプロジェクトのスキルを `.claude/skills/` から読み込むため、`.agents/skills/ss-go-lua` を `.claude/skills/ss-go-lua` にもコピーします。Codex は `.agents/skills/` をそのまま読み込みます。
3. プロジェクトフォルダーで **新しい** エージェントセッションを開始し、**ss-go-lua** スキルを使うよう依頼します。

名前がドットで始まるフォルダーは非表示です。エクスプローラーで隠しファイルの表示をオンにするか、Finder で `Cmd + Shift + .` を押してください。これらは `Assets/` の外にあるため、Unity にはインポートされません。

## スキルを更新する

最新リリースの zip をダウンロードし、古いファイルを上書きしてコピーし直します。インストール済みのバージョンは `.saigame/manifest.json` で確認できます。

**スキルが見つからない場合：** `SKILL.md` が `.agents/skills/ss-go-lua/SKILL.md`（Claude Code では `.claude/skills/ss-go-lua/SKILL.md`）にあり、余分な `ss-go-lua-ai-contract-pack` フォルダーの中に入っていないか確認してください。

<!-- /tabs -->

## エージェントにスクリプトを依頼する

ゲームロジックと、想定する `payload` と `output` を説明します。例：

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**期待される結果：** エージェントがサーバーのサンドボックスルールに従った Lua スクリプト本体を返します。Web Lua エディターに貼り付けて保存し、[Hello World](/tutorials/lua-guides/hello-world) と同様にテスト用ペイロードで実行します。

## よくある問題

- **スキルが表示されない。** インストール後に新しいセッションを開始してください。
- **サーバーでスクリプトが失敗する。** 生成されたスクリプトは、ゲームで使う前に必ず Web エディターでテスト用ペイロードを使って実行してください。

## 次のステップ

- [Hello World](/tutorials/lua-guides/hello-world)
- [Lua API 概要](/tutorials/lua-guides/overview)
