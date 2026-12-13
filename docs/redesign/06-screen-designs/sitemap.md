# Sitemap

**Không đổi URL.** Redesign chỉ đổi nhóm điều hướng và trình bày. Mọi route giữ path, guard và response như hiện tại (AGENTS.md).

## Hiện tại (rail phẳng)

```mermaid
flowchart TB
  root((QuizMate))
  root --> pub[Public: / · /login · /register · /join/:code]
  root --> core[Core rail: Home · Subjects · Quizzes · My learning · Assignments · Classrooms · Family · Library · Question bank]
  root --> admin[Admin: Manage quizzes · All results · Manage Curriculum]
  root --> acc[Account: Settings]
  root --> hidden[Ngoài nav: quiz detail · take · results · host · report · studio · review · heatmap · class assignments · upgrade · forbidden · 404]
```

## Đề xuất (nhóm theo mục tiêu)

```mermaid
flowchart TB
  root((QuizMate))
  root --> L[Learn]
  L --> L1[Home /home] & L2[Subjects /subjects] & L3[Quizzes /quizzes] & L4[My learning /learning] & L5[Assignments /assignments]
  root --> T[Teach]
  T --> T1[Classrooms /classrooms] & T2[Family /family]
  root --> C[Create]
  C --> C1[Library /library] & C2[Question bank /question-bank] & C3[Create quiz /quizzes/create]
  root --> A[Admin]
  A --> A1[Manage quizzes] & A2[All results] & A3[Manage curriculum]
  root --> S[Account: Settings · Theme · Sign out]
  root --> F[Focus layout, không rail: take quiz · take assignment]
  root --> P[Play layout: join · participate · host lobby]
```

| Nhóm | Hiện với | Mục | Ghi chú |
| --- | --- | --- | --- |
| Learn | Mọi signed-in | Home, Subjects, Quizzes, My learning, Assignments | Assignments hiện cho mọi role có quyền route (Q4: chỉ ẩn khi role không có quyền, không ẩn theo dữ liệu) |
| Teach | Teacher, Parent | Classrooms, Family | Student có quyền vào Classrooms/Family: với tài khoản chỉ có vai trò Student, 2 mục này nằm trong nhóm Learn (Q4) |
| Create | Mọi signed-in (Question bank: Teacher/Admin) | Library, Question bank, Create quiz | Theo quyền route hiện có: Library và Create quiz mở cho mọi signed-in (Q4) |
| Admin | Admin | 3 mục | Giữ `RequireRole Admin` |
| Account | Mọi signed-in | Settings | Trong user menu |

Host lobby (R32) chuyển trình bày sang Play shell không rail (CR-10). Thay đổi layout, không đổi route, guard hay SignalR. **PO đã duyệt (Q4, 2026-12-13).**
