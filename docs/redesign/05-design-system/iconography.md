# Iconography

- Bộ icon: **lucide** (đã có trong dependencies). Không thêm bộ icon thứ hai.
- Stroke 2px (mặc định lucide; nhất quán, không trộn 1.5/2), kích thước 16 (inline), 20 (nav, button), 24 (empty state).
- Icon trang trí `aria-hidden="true"`; nút chỉ icon bắt buộc `aria-label` và tooltip.
- Không dùng emoji làm icon UI (prototype đã thay ⚑ bằng SVG flag).

## Mỗi mục nav một icon duy nhất (sửa I-20)

Hiện trạng `frontend/src/layouts/app-layout/nav-groups.ts`: House dùng cho Home và Family; BookOpen cho Library, My learning, Manage quizzes; BookCheck cho Quizzes, Assignments, All results.

| Nhóm đề xuất | Mục | Icon lucide đề xuất |
| --- | --- | --- |
| Learn | Home | `house` |
| Learn | Subjects | `library-big` |
| Learn | Quizzes | `list-checks` |
| Learn | My learning | `chart-line` |
| Learn | Assignments | `clipboard-list` |
| Teach | Classrooms | `school` |
| Teach | Family | `users-round` |
| Create | Library | `folder-open` |
| Create | Question bank | `database` |
| Create | Create quiz | `square-pen` |
| Admin | Manage quizzes | `file-cog` |
| Admin | All results | `clipboard-check` |
| Admin | Manage curriculum | `network` |
| Account | Settings | `settings` |

> Tên icon cần xác minh với phiên bản lucide trong `frontend/package.json` khi implement (một số tên đổi giữa các bản).

## Icon trạng thái

| Ý nghĩa | Icon | Màu |
| --- | --- | --- |
| Đúng / passed | `check` | success |
| Sai / not passed | `x` | danger |
| Flag for review | `flag` | attention |
| Chưa trả lời | `circle-dashed` | text.muted |
| Live | dot 8px + chữ "Live" | brand |

Không dùng cúp (trophy) cho kết quả trượt (I-12).
