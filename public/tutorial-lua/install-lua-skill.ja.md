**ss-go Lua** スキルをインストールすると、AI コーディングエージェント（Claude Code または Codex）が Sai Server の Lua スクリプトを作成・レビュー・デバッグできるようになります。このスキルは、サーバーの Lua API 仕様、サンドボックスのルール、`game.*` 関数の戻り値スキーマをエージェントに提供します。

スキルは [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins) リポジトリで公開されています。

**このガイドで行うこと：**
- SaiGame のプラグインマーケットプレイスをエージェントに追加する
- **ss-go Lua** プラグインをインストールする
- エージェントに Lua スクリプトを書いてもらう
- プラグインを最新に保つ

## 始める前に

- [Claude Code](https://claude.com/claude-code) または [Codex](https://github.com/openai/codex) をインストールし、サインインしておく。
- [Hello World](/tutorials/lua-guides/hello-world) を読み、Sai Server でのスクリプトの作成と実行方法を確認しておく。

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

## エージェントにスクリプトを依頼する

ゲームロジックと、想定する `payload` と `output` を説明します。例：

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**期待される結果：** エージェントがサーバーのサンドボックスルールに従った Lua スクリプト本体を返します。Web Lua エディターに貼り付けて保存し、[Hello World](/tutorials/lua-guides/hello-world) と同様にテスト用ペイロードで実行します。

## プラグインの更新

| エージェント | コマンド |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

## よくある問題

- **スキルが表示されない。** インストール後に新しいセッションを開始してください。
- **プラグインが見つからない。** マーケットプレイスが追加されているか確認してください。マーケットプレイス名は `saigame`、プラグイン名は `ss-go-lua` です。
- **サーバーでスクリプトが失敗する。** 生成されたスクリプトは、ゲームで使う前に必ず Web エディターでテスト用ペイロードを使って実行してください。

## 次のステップ

- [Hello World](/tutorials/lua-guides/hello-world)
- [Lua API 概要](/tutorials/lua-guides/overview)
