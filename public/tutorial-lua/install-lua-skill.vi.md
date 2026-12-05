Cài skill **ss-go Lua** để AI coding agent của bạn (Claude Code hoặc Codex) có thể viết, review và debug script Lua cho Sai Server. Skill này cung cấp cho agent hợp đồng Lua API của server, các quy tắc sandbox và schema trả về của các hàm `game.*`.

Skill được phát hành trong repository [SaiGame-studio/agent-plugins](https://github.com/SaiGame-studio/agent-plugins).

**Trong bài này bạn sẽ:**
- thêm marketplace plugin của SaiGame vào agent,
- cài plugin **ss-go Lua**,
- nhờ agent viết một script Lua,
- cập nhật plugin.

## Trước khi bắt đầu

- Đã cài và đăng nhập [Claude Code](https://claude.com/claude-code) hoặc [Codex](https://github.com/openai/codex).
- Đọc [Hello World](/tutorials/lua-guides/hello-world) để biết cách tạo và chạy script trên Sai Server.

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

## Nhờ agent viết script

Mô tả logic game cùng `payload` và `output` mong muốn. Ví dụ:

```text
Use the ss-go-lua skill. Write a script that reads payload.player_name
and returns output.greeting = "Hello, <name>!".
```

**Kết quả mong đợi:** agent trả về phần thân script Lua tuân theo quy tắc sandbox của server. Dán vào web Lua editor, lưu lại và chạy thử với payload như trong bài [Hello World](/tutorials/lua-guides/hello-world).

## Cập nhật plugin

| Agent | Lệnh |
|---|---|
| Claude Code | `claude plugin marketplace update saigame` |
| Codex | `codex plugin marketplace upgrade saigame` |

## Lỗi thường gặp

- **Không thấy skill.** Mở phiên mới sau khi cài.
- **Không tìm thấy plugin.** Kiểm tra đã thêm marketplace chưa: tên marketplace là `saigame`, tên plugin là `ss-go-lua`.
- **Script lỗi khi chạy trên server.** Luôn chạy thử script do agent tạo trong web editor với payload thử trước khi dùng trong game.

## Bước tiếp theo

- [Hello World](/tutorials/lua-guides/hello-world)
- [Tổng quan Lua API](/tutorials/lua-guides/overview)
