# Implementation plan

> **M5-01 đến M5-06 đã triển khai, chờ nghiệm thu.** BE-01 và M5-07 phụ thuộc [hợp đồng làm lại câu sai](retry-missed-contract.md). Backlog chi tiết (AC, tests, DoD từng task): [task-backlog.md](task-backlog.md). Tiến độ và thứ tự: [milestones.md](milestones.md). Phụ thuộc: [dependency-map.md](dependency-map.md).

## Quy tắc khi implement

1. Đọc `AGENTS.md`, `frontend/AGENTS.md`, skill `quizmate-frontend-feature`, `quizmate-astryx` (ui-sdk) trước mỗi milestone.
2. Branch `feat/redesign-<milestone>`; commit `feat(<scope>): ...`.
3. **Không đổi** route, guard, response shape, SignalR, business logic. Những mục trong [open-questions.md](../09-review/open-questions.md) chỉ làm khi PO đã duyệt.
4. Mỗi task: spec route liên quan (`06-screen-designs/specifications/Rxx.md`) là nguồn sự thật cho layout/state/AC.
5. Review unslop-anything mode `review` trước khi bàn giao màn (AGENTS.md).
6. Chạy build/test chỉ khi được yêu cầu; báo đúng những gì đã chạy.

## File có khả năng bị ảnh hưởng (đã kiểm tra tồn tại 2026-12-13)

| Milestone | File / thư mục |
| --- | --- |
| M1 | `frontend/src/styles/theme.css`, `frontend/src/styles/tailwind.css`, `frontend/package.json` (Be Vietnam Pro, JetBrains Mono đã duyệt ở Q5), `frontend/src/app/ui-gallery.page.tsx`. Các control ui-sdk dùng class semantic của QuizMate, không cần provider riêng. |
| M2 | `frontend/src/shared/ui/button.tsx`, `input.tsx`, `select.tsx`, `select-field.tsx`, `checkbox.tsx`, `radio.tsx`, `switch.tsx`, `textarea.tsx`, `page-header/`, `breadcrumb.tsx`, `routed-tabs/`, `card.tsx`, `data-table/`, `table.tsx`, `pagination/`, `empty-state/`, `load-error/`, `page-loader/`, `skeleton.tsx`, `row-actions/`, `dropdown-menu.tsx`, `confirm-dialog/`, `status-badge.tsx`, `badge.tsx`, `join-code-form/`; `frontend/src/app/ui-gallery.page.tsx` |
| M3 | `frontend/src/layouts/app-layout/app-header.tsx`, `app-layout.tsx`, `nav-groups.ts`, `navigation-rail.tsx`, `frontend/src/shared/ui/sidebar.tsx` |
| M4 | `frontend/src/layouts/auth-layout/`, `frontend/src/layouts/public-layout/`, `frontend/src/features/landing/`, `frontend/src/features/account/` |
| M5 | `frontend/src/features/quizzes/` (take, results, detail), `frontend/src/features/quiz-sessions/` (host lobby, participate), `frontend/src/layouts/play-layout/`, `frontend/src/features/discover/`, `frontend/src/features/reviews/`, `frontend/src/shared/ui/question-content/`, `progress.tsx` |
| M6 | `frontend/src/features/quiz-studio/` (gồm `views/studio-action-bar.view.tsx`: sticky overlap I-13), `frontend/src/features/question-bank/`, `frontend/src/features/library/` |
| M7 | `frontend/src/features/classrooms/`, `assignments/`, `analytics/` (heatmap), `family/`, `account/`, `curriculum-management/`, `leaderboards/` |
| System | `frontend/src/layouts/pages/forbidden.page.tsx`, `not-found.page.tsx` |

Đường dẫn trong feature folder (containers/views cụ thể) xác định khi implement bằng `python3 tools/kb.py fe-area <area>`.

## Chiến lược chuyển đổi

- **Token song song:** thêm token mới, alias token cũ → token mới, chuyển từng component; xoá alias ở M9.
- **Feature flag hiển thị** không cần: thay đổi chủ yếu là trình bày; dùng branch + review từng milestone.
- **Font:** bật Be Vietnam Pro ở M1-02 sau QA tiếng Việt; giữ Inter làm fallback tới khi xác nhận.
- **Visual regression:** chụp baseline hiện tại (đã có ở `01-discovery/screenshots`) và chụp lại sau mỗi milestone cùng viewport.

## Rủi ro

| Rủi ro | Tác động | Giảm thiểu |
| --- | --- | --- |
| ui-sdk giữ theme riêng (quan sát khi ép data-theme) | Màu lệch giữa ui-sdk và Tailwind | Map token tại theme provider ui-sdk ở M1-01; spike 1 ngày trước |
| Light theme chưa xác minh | Lỗi tương phản chỉ lộ khi implement | Test cả 2 theme trong RT-X* |
| Font mới đổi độ rộng chữ | Vỡ layout chặt | QA 41 route ở M8-01 |
| Thay đổi behavior lén vào | Vi phạm phạm vi | Mọi mục Q* cần PO duyệt bằng văn bản |
| Bottom nav theo persona | Logic vai trò phức tạp | Chỉ dùng dữ liệu role hiện có; không thêm API |
