対象ゲームの **Games → Matchmaking → Activity** を開き、各操作後に右の更新ボタンを押します。画像は A だけが待機中のサンプルです。

![Duel v3 の検索 1 件、対戦開始前](/tutorial-guides/matchmaking-modes/activity.png)

## 1. 4 つの一覧を確認する

- **Queue** はパーティー単位です。2 人組なら **Players in Queue** は 2、**Searches in Queue** は 1 増えます。**Mode**、バージョン、**Region / build**、**Expires at** を比べます。
- **Rooms** で部屋を確認します。B が A を見つけられない場合はモード、空席、状態を確認します。途中参加には **Joining a running match** がオンで、空席があり、終了投票前であることが必要です。
- **Matches** で進行中の対戦 ID を Unity と照合します。チケットは取り消しや期限切れでも消えます。
- **Finished** では `completed` と `aborted` を区別し、`mutual_finish` や `all_left` などの終了理由を確認します。報酬があれば処理状況も確認し、**Modes → Match reward** と **Event rules** を参照します。

## 2. 症状別の確認手順

**Load Modes に Duel がない。** Game ID、API 環境、**Mode Enabled**、ログイン、Gamer Progress を確認します。表示名ではなく **Mode Key** をコピーします。

**両方が待機中。** Queue の 2 行を比較します。地域やビルドが違えば取り消して同じ値で再検索します。一致していれば **Team forming**、開始人数、パーティー人数を確認します。**Max Queue Time** の `0` は無制限です。

**準備済みでも始まらない。** Pooling はリーダーが **Queue in Pool**、Room は部屋主が **Start Match** を押します。`No current party. Sync first.` なら **Sync Once** で所属を確認してから再試行します。

**切断された。** `SyncStatus` と `SecondsSinceLastSync` を見ます。15 秒間通信がないと `disconnected_seats` に入ることがあります。**Reconnect Window** 内に同じプロフィールで再接続し、同期を再開して `match_id` を確認します。期限後は `left_seats` を確認します。

## 3. 最後の確認

別々のプロフィールで再度試し、同じ対戦 ID、異なる席、同じ操作順、両者承認後の終了記録を確認します。問い合わせにはキー、ルールバージョン、時刻、エラーコードを添え、画像のトークンや招待コードは隠してください。

---

← [5. HTTP 対戦での操作送信と終了](/tutorials/guides/matchmaking-actions) · [1. マッチメイキングモードの作成と設定](/tutorials/guides/matchmaking-modes)
