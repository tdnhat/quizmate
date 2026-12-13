# Assumptions & substitutions

## Thay thế công cụ

| Yêu cầu | Thực tế | Hệ quả |
| --- | --- | --- |
| agent-browser | Không có trong phiên → built-in browser pane của Claude desktop + Chrome headless cho trang public | Screenshot pane là JPEG; mobile public từ headless bị clip nên đã loại |
| Claude Design | Canvas Design qua server claude-artifacts (private) | Link chỉ chủ sở hữu mở được tới khi chia sẻ |
| Đăng nhập bằng credentials | Agent không nhập mật khẩu; người dùng tự đăng nhập trong pane | Credentials không xuất hiện trong bất kỳ artefact nào |

## Giả định

1. Production (`thankful-glacier-…azurestaticapps.net`) phản ánh nhánh `main` hiện tại (commit 818c4f6). Chưa đối chiếu build hash.
2. Tài khoản audit là Admin; hành vi Student/Teacher/Parent suy ra từ code route + guard, không quan sát trực tiếp.
3. Chỉ dark theme được xác minh. Light theme đề xuất dựa trên token, chưa so với hiện trạng.
4. Dữ liệu QA có sẵn (quiz "Test", "QA Dogfood – Thủ đô các nước", class 1, assignment 1, session 10/11) đại diện đủ cho layout.
5. Brand hue cyan giữ nguyên là mong muốn (không có brand guideline nào được cung cấp).
6. UI copy tiếng Anh giữ nguyên; tài liệu viết tiếng Việt + thuật ngữ tiếng Anh.

## Riêng tư

- Ảnh Settings (chứa email) không lưu. Avatar làm mờ (header, leaderboard).
- Không lưu token/cookie; chỉ kiểm tra có tồn tại khoá `token` trong localStorage, không đọc giá trị.

## Không làm

Không sửa source, API, schema, dependency, config; không commit/push/deploy; không tạo/xoá dữ liệu production.
