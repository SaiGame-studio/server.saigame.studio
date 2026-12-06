Cài skill **ss-go Lua** để AI coding agent của bạn (Claude Code hoặc Codex) có thể viết, review và debug script Lua cho Sai Server. Skill này cung cấp cho agent hợp đồng Lua API của server, các quy tắc sandbox và schema trả về của các hàm `game.*`.

**Trong bài này bạn sẽ:**
- cài skill **ss-go Lua**, qua GitHub bằng agent hoặc bằng cách chép bản release vào dự án,
- nhờ agent viết một script Lua,
- cập nhật skill.

## Trước khi bắt đầu

- Đã cài và đăng nhập [Claude Code](https://claude.com/claude-code) hoặc [Codex](https://github.com/openai/codex).
- Đọc [Hello World](/tutorials/lua-guides/hello-world) để biết cách tạo và chạy script trên Sai Server.

<!-- tab: git | Cài từ GitHub -->
Skill được phát hành dưới dạng plugin trong repository [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins).

## Cách A: Claude Code

1. Thêm marketplace và cài plugin:

```sh
claude plugin marketplace add SaiGame-studio/agent-plugins
claude plugin install ss-go-lua@saigame
```

2. Mở một phiên Claude Code **mới**.
3. Chạy `/ss-go-lua:ss-go-lua`, hoặc chỉ cần nhờ Claude viết một script Lua cho SaiGame.

## Cách B: Codex

1. Thêm marketplace:

```sh
codex plugin marketplace add SaiGame-studio/agent-plugins
```

2. Chạy `codex`, gõ `/plugins`, mở tab **SaiGame** và cài **ss-go Lua**.
   Trong ứng dụng Codex, mở **Plugins** và thêm plugin từ cùng marketplace đó.
3. Mở một phiên **mới** và nhờ Codex dùng skill **ss-go Lua**.

## Cách C: Extension

Đang dùng extension (ví dụ Claude Code hoặc Codex trong VS Code)? Chỉ cần đưa link `https://github.com/SaiGame-studio/agent-plugins` cho AI agent và nhờ nó cài plugin **ss-go-lua** cho bạn.

## Cập nhật plugin

| Agent | Lệnh |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

**Không tìm thấy plugin?** Kiểm tra đã thêm marketplace chưa: tên marketplace là `saigame`, tên plugin là `ss-go-lua`.

<!-- tab: release | Tải bản release -->
Dùng cách này nếu bạn không muốn thêm marketplace: tải file skill về rồi chép vào dự án game.

## Tải skill

1. Mở [SaiGame-studio/ss-unity releases](https://github.com/SaiGame-studio/ss-unity/releases).
2. Ở bản release mới nhất, trong mục **Assets**, tải file `ss-go-lua-ai-contract-pack-vX.X.X.zip`.
3. Giải nén. Bạn sẽ có thư mục `ss-go-lua-ai-contract-pack/` chứa thư mục `.agents` và `.saigame`.

## Chép vào dự án

1. Chép **nội dung bên trong** `ss-go-lua-ai-contract-pack/` (thư mục `.agents` và `.saigame`, không chép thư mục ngoài cùng) vào thư mục gốc của dự án Unity, tức thư mục chứa `Assets/`. Gộp chung nếu các thư mục này đã có sẵn.

```text
<your-unity-project>/
├── Assets/
├── .agents/skills/ss-go-lua/
└── .saigame/
```

2. **Chỉ với Claude Code:** Claude Code đọc skill của dự án trong `.claude/skills/`, nên hãy chép thêm `.agents/skills/ss-go-lua` sang `.claude/skills/ss-go-lua`. Codex đọc thẳng `.agents/skills/`.
3. Mở một phiên agent **mới** trong thư mục dự án và nhờ agent dùng skill **ss-go-lua**.

Các thư mục có tên bắt đầu bằng dấu chấm bị ẩn: bật hiển thị mục ẩn trong File Explorer, hoặc nhấn `Cmd + Shift + .` trong Finder. Chúng nằm ngoài `Assets/` nên Unity không import.

## Cập nhật skill

Tải file zip ở bản release mới nhất và chép lại, ghi đè file cũ. Phiên bản đang cài nằm trong `.saigame/manifest.json`.

**Không tìm thấy skill?** Kiểm tra `SKILL.md` nằm ở `.agents/skills/ss-go-lua/SKILL.md` (hoặc `.claude/skills/ss-go-lua/SKILL.md` với Claude Code), không bị kẹp trong thêm một thư mục `ss-go-lua-ai-contract-pack`.

<!-- /tabs -->

## Nhờ agent viết script

Mô tả logic game cùng `payload` và `output` mong muốn. Ví dụ:

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**Kết quả mong đợi:** agent trả về phần thân script Lua tuân theo quy tắc sandbox của server. Dán vào web Lua editor, lưu lại và chạy thử với payload như trong bài [Hello World](/tutorials/lua-guides/hello-world).

## Lỗi thường gặp

- **Không thấy skill.** Mở phiên mới sau khi cài.
- **Script lỗi khi chạy trên server.** Luôn chạy thử script do agent tạo trong web editor với payload thử trước khi dùng trong game.

## Bước tiếp theo

- [Hello World](/tutorials/lua-guides/hello-world)
- [Tổng quan Lua API](/tutorials/lua-guides/overview)
