1 対 1 のモードを作成し、A と B が同じ対戦に入り、両方の端末に操作が反映されるところまで確認します。編集権限のある[ゲーム](/tutorials/guides/create-a-studio)を用意してください。

- [2. ss-unity の接続とプレイヤーの同期](/tutorials/guides/matchmaking-unity)
- [3. Pooling でソロとパーティーをマッチング](/tutorials/guides/matchmaking-pooling)
- [4. ルームの作成・参加・開始](/tutorials/guides/matchmaking-rooms)
- [5. HTTP 対戦での操作送信と終了](/tutorials/guides/matchmaking-actions)
- [6. Activity での確認とトラブル対応](/tutorials/guides/matchmaking-activity)

## 1. 参加方法を選ぶ

- **Pooling** は対戦相手を自動で探す方式です。サーバーが条件の合う検索を組み合わせます。例では `Duel` を使います。
- **Room** では A が部屋を作り、友人 B が参加してから A が開始します。第 4 回で `Friends` を別に作れば Duel の設定を残せます。

## 2. Duel を作成してキーをコピーする

1. **Games** でゲームを開き、剣のアイコンの **Matchmaking** から **Modes** を選びます。新しいゲームでは一覧が空の場合があります。

2. **New Mode** で `Duel` と入力し、**Create** を押します。一覧で作成したモードを選びます。

![対戦の表示名を入力](/tutorial-guides/matchmaking-modes/create.png)

3. **Mode Enabled** をオンにし、**Matching Style** で **Pooling** を選びます。確認画面が出たら確定し、**Mode Key** のコピーアイコンを押します。

![Duel を選び、2 列目のキーをコピー](/tutorial-guides/matchmaking-modes/overview.png)

このシリーズの画面はローカルの英語版 UI にサンプルデータを表示したものです。`duel` が使用済みなら `duel_2` などになります。**Mode Name** を変更してもキーは変わりません。両端末に実際のキーを貼り付けます。

## 3. 1 対 1 の条件を設定する

**Max Players** にカーソルを合わせて鉛筆を押し、2〜16 の偶数を選んでディスクアイコンで保存します。**×** でキャンセルします。鍵付きの項目は読み取り専用です。**?** で説明を開けます。

![Max Players · Save / Cancel](/tutorial-guides/matchmaking-modes/edit.png)

- **Max Players** と **Ready Players to Start** は両方 2 にします。A は B を待ちます。4 人そろってから始める 2 対 2 なら両方 4 です。
- **Team Setup** は **Versus**、**Teams per Match** は 2 にします。**Players per Team** が 1 になります。4 人を 2 チームに分ける場合は各 2 人です。全員同じチームなら Co-op、個人戦なら No teams を選びます。
- **Client Connection** に HTTP、カードの例では `turn_based` を使います。**Game Rules** は遊び方を示します。手番と操作の可否はゲーム側で判定します。
- 参加者を固定するため **Joining a running match** はオフにします。初回は **Win Packs** と **Lose Packs** を空にします。

![各チーム 1 人の Duel 設定](/tutorial-guides/matchmaking-modes/pool.png)

## 4. Unity を開く前に確認する

下の **Team forming** で **Details** を開きます。1 人なら待機、2 人なら開始、3 人なら 1 人が待機します。ここは設定のシミュレーションです。実際の検索は **Activity** で確認します。

![検索人数による結果の違い](/tutorial-guides/matchmaking-modes/scenarios.png)

保存後に **Rules Version** を確認します。進行中の検索と対戦には以前の条件が残ります。設定を変えたら古い検索をキャンセルし、両端末で検索し直します。

---

[2. ss-unity の接続とプレイヤーの同期](/tutorials/guides/matchmaking-unity) →
