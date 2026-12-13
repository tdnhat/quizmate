# Product overview

> Nguồn: duyệt sản phẩm thật (production, tài khoản Admin, dark theme) trong browser pane ngày 2026-12-13, kết hợp đọc `frontend/src/config/app-routes.ts`, `kb/frontend/digest.md`, `python3 tools/kb.py fe-routes`. Không sửa source.

## QuizMate là gì

Nền tảng quiz cho học tập và kiểm tra, nội dung theo chương trình (curriculum → subject × grade → topic). Hỗ trợ tự học, live session có join code, lớp học & assignment, gia đình (phụ huynh theo dõi con, tài khoản con được quản lý), tạo quiz (thủ công, question bank, AI draft), và quản trị.

## Stack (liên quan thiết kế)

| Lớp | Công nghệ |
| --- | --- |
| Frontend | React 19, Vite, Tailwind 4, React Router data router, TanStack Query |
| UI kit | ui-sdk (`@ui-sdk/core`, `@ui-sdk/react`, trước là Astryx) + Radix fallback, lucide icons |
| Theme | `frontend/src/styles/theme.css` với `light-dark()`; `--brand` cyan-700/cyan-400; radius 0.625rem; Inter Variable |
| Realtime | SignalR (live session, lobby) |
| Backend | ASP.NET Core 8 + PostgreSQL + Identity; AI service riêng |

## Vai trò

| Vai trò | Mục tiêu chính | Route trọng tâm |
| --- | --- | --- |
| Guest | Xem landing, join session bằng code | R01, R02, R03, R05, R09 |
| Student | Làm quiz, assignment, xem tiến bộ | R08, R10–R12, R16, R18, R20, R29, R31 |
| Teacher | Lớp học, assignment, host live, tạo quiz | R21–R25, R27, R28, R32, R37, R17 |
| Parent | Theo dõi con, quản lý tài khoản con | R15 |
| Admin | Quản trị quiz, kết quả, curriculum | R33–R36 |

Persona chọn khi đăng ký bằng checkbox Student/Teacher/Parent (I-34).

## Layout & guard

- `PublicLayout` (landing), `AuthLayout` (login/register/upgrade), `PlayLayout` (join/participate), `AppLayout` (còn lại).
- Guard: `RequireGuest`, `RequireAuth`, `RequireRole Admin`.

## Quy mô

41 route (R00–R40) + 13 overlay chính (O01–O13). Chi tiết: [route-inventory.md](route-inventory.md), [feature-inventory.md](feature-inventory.md).

## Giới hạn discovery

Chỉ tài khoản Admin; chỉ dark theme; không tạo dữ liệu (không submit quiz, không join phòng, không mở `/quizzes/:id/host` vì route tạo session khi mount). Xem [assumptions.md](../09-review/assumptions.md).
