# Route inventory & Route Coverage Matrix

Nguồn: `frontend/src/app/router.tsx` (qua `python3 tools/kb.py fe-routes`, đọc read-only), `frontend/src/config/app-routes.ts`, `layouts/app-layout/nav-groups.ts`, đối chiếu với phiên duyệt bằng browser pane ngày 2026-12-13 trên `https://thankful-glacier-086d82100.6.azurestaticapps.net` (tài khoản Admin, dark theme) và headless Chrome cho route public.

> Công cụ: yêu cầu ghi "agent-browser"; phiên này không có tool tên đó. Đã dùng **built-in browser pane của Claude desktop** (`mcp__Claude_Browser__*`) cho mọi tương tác đã đăng nhập, và **Chrome headless local** cho ảnh public. Xem [assumptions](../09-review/assumptions.md).

## Tổng quan

- 41 entry trong router (+ `/__ui` chỉ có ở dev build) → **40 screen ID** (R00 là app shell; `/404` và `*` gộp R39; R13 dùng chung container với R12; R21 dùng chung với R18; R35 dùng chung với R31).
- **Verified**: 31
- **Partially verified**: 6
- **Discovered but unverified**: 3
- **Inaccessible**: 1

Định nghĩa: *Verified* = đã mở trên browser và có bằng chứng (ảnh hoặc a11y tree); *Partially verified* = chỉ thấy một phần state (ví dụ chỉ empty/not-found); *Discovered but unverified* = thấy trong source, chưa mở (có lý do); *Inaccessible* = không tồn tại trên production build.

## Route Coverage Matrix

| ID | Route | Screen | Role | Entry point | Features | UI states seen | Browser verified | Screenshot | Redesign status |
|---|---|---|---|---|---|---|---|---|---|
| R00 | `(global shell)` | App shell: header, rail, drawer | Signed-in / guest | Mọi route trong AppLayout | Rail điều hướng, header join code, Create quiz, user menu, collapse, mobile drawer | Guest shell khi cold load, signed-in admin, drawer mobile | Verified | [desktop/R00-cold-load-guest-shell.jpg](screenshots/desktop/R00-cold-load-guest-shell.jpg), [mobile/R00-nav-drawer.jpg](screenshots/mobile/R00-nav-drawer.jpg) | Specified → [spec](../06-screen-designs/specifications/R00.md) |
| R01 | `/` | Landing | Guest | URL gốc, logo | Hero, CTA Create quiz (register?returnUrl), Join code form, sample session preview, #features | Default (guest) | Verified | [public/landing-desktop.png](screenshots/public/landing-desktop.png), [public/landing-tablet.png](screenshots/public/landing-tablet.png) | Specified → [spec](../06-screen-designs/specifications/R01.md) |
| R02 | `/join/:joinCode` | Join session | Guest / Signed-in | Join code form (header, landing, home), QR, link | Session preview (quiz, host, status), display name (guest), Join Room / Join as Guest, sign-in link | Signed-in waiting, guest waiting | Verified | [desktop/R02-join-signed-in.jpg](screenshots/desktop/R02-join-signed-in.jpg), [public/join-guest-desktop.png](screenshots/public/join-guest-desktop.png) | Specified → [spec](../06-screen-designs/specifications/R02.md) |
| R03 | `/quizzes/participate/:sessionId` | Participate (live) | Guest / Signed-in participant | Sau khi join | Waiting room, câu hỏi live, submit answer, score, participant count, kết thúc | Waiting only | Partially verified | [desktop/R03-participate-waiting.jpg](screenshots/desktop/R03-participate-waiting.jpg) | Specified → [spec](../06-screen-designs/specifications/R03.md) |
| R04 | `/account/complete-upgrade` | Complete account upgrade | Managed child | Link email do phụ huynh gửi | Hoàn tất nâng cấp tài khoản con (token trong link) | No-token state | Partially verified | [desktop/R04-complete-upgrade.jpg](screenshots/desktop/R04-complete-upgrade.jpg) | Specified → [spec](../06-screen-designs/specifications/R04.md) |
| R05 | `/login` | Sign in | Guest (RequireGuest) | Header Log in, 401 redirect ?returnUrl | Email/username, password, returnUrl, link Register | Default | Verified | [public/login-desktop.png](screenshots/public/login-desktop.png), [public/login-tablet.png](screenshots/public/login-tablet.png) | Specified → [spec](../06-screen-designs/specifications/R05.md) |
| R06 | `/subjects/:slug` | Subject detail | All | Subjects grid, Home subjects | Search/filter quiz trong subject, difficulty, sort, My topics | Empty (no quizzes) | Verified | [desktop/R06-subject-detail-empty.jpg](screenshots/desktop/R06-subject-detail-empty.jpg) | Specified → [spec](../06-screen-designs/specifications/R06.md) |
| R07 | `/subjects` | Subjects | All | Rail Subjects, Home View all | Search, curriculum, grade filter, paging 12/page (50 subjects) | Default, paged | Verified | [desktop/R07-subjects.jpg](screenshots/desktop/R07-subjects.jpg) | Specified → [spec](../06-screen-designs/specifications/R07.md) |
| R08 | `/home` | Home (discover) | Signed-in | Sau login, rail Home | Explore subjects, recommended quizzes, join code (mobile) | Default desktop, mobile | Verified | [desktop/R08-home.jpg](screenshots/desktop/R08-home.jpg), [mobile/R08-home.jpg](screenshots/mobile/R08-home.jpg) | Specified → [spec](../06-screen-designs/specifications/R08.md) |
| R09 | `/register` | Create account | Guest (RequireGuest) | Landing CTA, login link | Username, email, password x2, persona checkboxes, returnUrl | Default | Verified | [public/register-desktop.png](screenshots/public/register-desktop.png), [public/register-tablet.png](screenshots/public/register-tablet.png) | Specified → [spec](../06-screen-designs/specifications/R09.md) |
| R10 | `/quizzes` | Quizzes overview | All | Rail Quizzes | Popular, Recently added, Browse all, View all | Default | Verified | [desktop/R10-quizzes.jpg](screenshots/desktop/R10-quizzes.jpg) | Specified → [spec](../06-screen-designs/specifications/R10.md) |
| R11 | `/quizzes/all` | All quizzes | All | Quizzes View all | Search, subject, difficulty, sort | Default | Verified | [desktop/R11-quizzes-all.jpg](screenshots/desktop/R11-quizzes-all.jpg) | Specified → [spec](../06-screen-designs/specifications/R11.md) |
| R12 | `/quizzes/:quizId` | Quiz detail | All (owner thấy Edit) | Quiz card, results Back to quiz | Meta, Start, Host live, Save, Edit, questions overview, leaderboard (realtime), reviews | Loading, default, not found | Verified | [desktop/R12-quiz-detail.jpg](screenshots/desktop/R12-quiz-detail.jpg), [desktop/R12-quiz-detail-scrolled.jpg](screenshots/desktop/R12-quiz-detail-scrolled.jpg) | Specified → [spec](../06-screen-designs/specifications/R12.md) |
| R13 | `/quizzes/by-slug/:slug` | Quiz detail (by slug) | All | Link chia sẻ theo slug | Giống R12 | — | Discovered but unverified | — | Specified → [spec](../06-screen-designs/specifications/R13.md) |
| R14 | `/quizzes/:quizId/reviews/:reviewId` | Review detail | All | Reviews list trên quiz detail | Một review, link về quiz | Not available (no reviews exist) | Partially verified | [desktop/R14-review-not-found.jpg](screenshots/desktop/R14-review-not-found.jpg) | Specified → [spec](../06-screen-designs/specifications/R14.md) |
| R15 | `/family` | Family | Parent / Student / Admin | Rail Family (family persona hoặc admin) | Children (invite code, create child account), Parents (accept invitation), weekly reports | Empty | Verified | [desktop/R15-family.jpg](screenshots/desktop/R15-family.jpg) | Specified → [spec](../06-screen-designs/specifications/R15.md) |
| R16 | `/learning` | My learning | Signed-in | Rail My learning | Subject picker, skill map, smart practice, mistake notebook (include resolved) | No subject selected | Partially verified | [desktop/R16-learning.jpg](screenshots/desktop/R16-learning.jpg) | Specified → [spec](../06-screen-designs/specifications/R16.md) |
| R17 | `/classrooms/:classroomId/heatmap` | Topic mastery (heatmap) | Teacher (owner) | Classroom detail tab Topic mastery | Curriculum/grade/subject picker, heatmap, Refresh | Empty | Verified | [desktop/R17-heatmap.jpg](screenshots/desktop/R17-heatmap.jpg) | Specified → [spec](../06-screen-designs/specifications/R17.md) |
| R18 | `/assignments` | My assignments | Student | Rail Assignments | Danh sách bài được giao, Refresh | Empty | Verified | [desktop/R18-assignments.jpg](screenshots/desktop/R18-assignments.jpg) | Specified → [spec](../06-screen-designs/specifications/R18.md) |
| R19 | `/assignments/:assignmentId` | Assignment detail | Teacher / Student | Class assignments list | Opens/Due/Attempts, submissions, Edit, Close, Delete, Refresh | No submissions | Partially verified | [desktop/R19-assignment-detail.jpg](screenshots/desktop/R19-assignment-detail.jpg) | Specified → [spec](../06-screen-designs/specifications/R19.md) |
| R20 | `/assignments/:assignmentId/take` | Take assignment | Student | Assignment detail Start | Làm bài pinned theo publishedId (dùng chung take UI) | — | Discovered but unverified | — | Specified → [spec](../06-screen-designs/specifications/R20.md) |
| R21 | `/classrooms/:classroomId/assignments` | Class assignments | Teacher | Classroom detail tab Assignments | List, Gradebook, New assignment, Refresh | Default (1 item) | Verified | [desktop/R21-class-assignments.jpg](screenshots/desktop/R21-class-assignments.jpg) | Specified → [spec](../06-screen-designs/specifications/R21.md) |
| R22 | `/classrooms` | Classrooms | Teacher / Student | Rail Classrooms | Tabs Teaching/Enrolled (?tab), search, archived, page, Join classroom, New classroom | Teaching default | Verified | [desktop/R22-classrooms.jpg](screenshots/desktop/R22-classrooms.jpg) | Specified → [spec](../06-screen-designs/specifications/R22.md) |
| R23 | `/classrooms/:classroomId` | Classroom detail | Teacher / Student | Classroom list | Tabs Students/Assignments/Topic mastery, join code + replace, students, groups, Start live quiz, Edit, Archive, Delete | Empty roster | Verified | [desktop/R23-classroom-detail.jpg](screenshots/desktop/R23-classroom-detail.jpg) | Specified → [spec](../06-screen-designs/specifications/R23.md) |
| R24 | `/question-bank` | Question bank | Teacher / Admin | Rail Question bank | Filters (curriculum/grade/subject/topic/source/type/cognitive/tag), New question, Build from matrix, import | No results, dialogs | Verified | [desktop/R24-question-bank.jpg](screenshots/desktop/R24-question-bank.jpg), [desktop/R24-new-question-dialog.jpg](screenshots/desktop/R24-new-question-dialog.jpg) | Specified → [spec](../06-screen-designs/specifications/R24.md) |
| R25 | `/library` | Library | Signed-in | Rail Library, studio Back to Library | Tabs ?tab=mine|saved|results|sessions; status filter; row menu; paging | Mine, saved empty, results, sessions; mobile results | Verified | [desktop/R25-library-mine.jpg](screenshots/desktop/R25-library-mine.jpg), [desktop/R25b-library-results.jpg](screenshots/desktop/R25b-library-results.jpg) | Specified → [spec](../06-screen-designs/specifications/R25.md) |
| R26 | `/settings` | Account settings | Signed-in | Rail Settings, user menu | Profile (avatar, display name, username, email, phone), roles (make default/activate), student profile, password, appearance (light/dark/system) | Default | Verified | withheld (PII) | Specified → [spec](../06-screen-designs/specifications/R26.md) |
| R27 | `/quizzes/create` | Quiz studio — create | Signed-in | Header Create quiz, landing CTA | Details form, questions, import from bank, Generate with AI dialog, Save Draft, Publish | Empty form, AI dialog | Verified | [desktop/R27-studio-create.jpg](screenshots/desktop/R27-studio-create.jpg), [desktop/R27-ai-draft-dialog.jpg](screenshots/desktop/R27-ai-draft-dialog.jpg) | Specified → [spec](../06-screen-designs/specifications/R27.md) |
| R28 | `/quizzes/:id/edit` | Quiz studio — edit | Owner | Quiz detail Edit, library row menu | Như R27 + trạng thái Published, View quiz, sticky action bar | Published quiz | Verified | [desktop/R28-studio-edit.jpg](screenshots/desktop/R28-studio-edit.jpg), [desktop/R28-studio-edit-sticky-overlap.jpg](screenshots/desktop/R28-studio-edit-sticky-overlap.jpg) | Specified → [spec](../06-screen-designs/specifications/R28.md) |
| R29 | `/quizzes/:quizId/take` | Take quiz (solo) | Signed-in | Quiz detail Start Quiz, results Retake | Timer, progress, question nav, flag, prev/next, submit confirm (unanswered/flagged), leave guard | Q1–Q3, confirm, leave guard, mobile | Verified | [desktop/R29-take-q1.jpg](screenshots/desktop/R29-take-q1.jpg), [desktop/R29-take-q2.jpg](screenshots/desktop/R29-take-q2.jpg) | Specified → [spec](../06-screen-designs/specifications/R29.md) |
| R30 | `/quizzes/:quizId/host` | Start hosting (transient) | Owner / Teacher | Quiz detail Host Live Session | Tạo session khi mount rồi redirect sang R32; lỗi → LoadError + retry | Not visited (creates a session) | Discovered but unverified | — | Specified → [spec](../06-screen-designs/specifications/R30.md) |
| R31 | `/quizzes/:quizId/results/:resultId` | Quiz results | Taker | Sau submit, Library My results | Score, pass/fail, counts, Retake, Back to quiz, question review | Not passed | Verified | [desktop/R31-quiz-results.jpg](screenshots/desktop/R31-quiz-results.jpg), [desktop/R31-quiz-results-review.jpg](screenshots/desktop/R31-quiz-results-review.jpg) | Specified → [spec](../06-screen-designs/specifications/R31.md) |
| R32 | `/quiz-sessions/:sessionId/host` | Host live session | Host | R30 redirect, Library Resume | Lobby: QR, join code, copy code/link, participants, Start (cần ≥1), câu hỏi live, kết thúc | Lobby waiting (desktop, mobile) | Partially verified | [desktop/R32-host-lobby.jpg](screenshots/desktop/R32-host-lobby.jpg), [mobile/R32-host-lobby.jpg](screenshots/mobile/R32-host-lobby.jpg) | Specified → [spec](../06-screen-designs/specifications/R32.md) |
| R33 | `/admin/quizzes` | Manage quizzes | Admin | Rail Admin › Manage quizzes | Search, status, visibility, sort, table, Refresh | Default | Verified | [desktop/R33-admin-quizzes.jpg](screenshots/desktop/R33-admin-quizzes.jpg) | Specified → [spec](../06-screen-designs/specifications/R33.md) |
| R34 | `/admin/results` | All results | Admin | Rail Admin › All results | Table attempts, Refresh, paging | Default | Verified | [desktop/R34-admin-results.jpg](screenshots/desktop/R34-admin-results.jpg) | Specified → [spec](../06-screen-designs/specifications/R34.md) |
| R35 | `/admin/results/:resultId` | Admin result detail | Admin | All results row | Như R31, header Attempt # · Student ID, Back to all results | Not passed | Verified | [desktop/R35-admin-result-detail.jpg](screenshots/desktop/R35-admin-result-detail.jpg) | Specified → [spec](../06-screen-designs/specifications/R35.md) |
| R36 | `/admin/curriculum` | Curriculum management | Admin | Rail Admin › Manage Curriculum | Tabs Curriculums/Grades/Subjects (?params), search, filters, table, order, topics dialog, New subject | Subjects tab desktop/tablet | Verified | [desktop/R36-admin-curriculum.jpg](screenshots/desktop/R36-admin-curriculum.jpg), [tablet/R36-admin-curriculum.jpg](screenshots/tablet/R36-admin-curriculum.jpg) | Specified → [spec](../06-screen-designs/specifications/R36.md) |
| R37 | `/quiz-sessions/:sessionId/report` | Session report | Host | Library Hosted sessions View report, kết thúc host | KPI, final standings, per-question breakdown, Back to Library | Completed | Verified | [desktop/R37-session-report.jpg](screenshots/desktop/R37-session-report.jpg) | Specified → [spec](../06-screen-designs/specifications/R37.md) |
| R38 | `/forbidden` | Access denied | Any | RequireRole thất bại | Go back, Go to Home | Default | Verified | [desktop/R38-forbidden.jpg](screenshots/desktop/R38-forbidden.jpg) | Specified → [spec](../06-screen-designs/specifications/R38.md) |
| R39 | `/404, *` | Page not found | Any | URL sai | Illustration, Go back, Go to Home | Default | Verified | [desktop/R39-not-found.jpg](screenshots/desktop/R39-not-found.jpg), [public/not-found-desktop.png](screenshots/public/not-found-desktop.png) | Specified → [spec](../06-screen-designs/specifications/R39.md) |
| R40 | `/__ui` | UI gallery (dev only) | Developer | Chỉ dev build | Gallery shared UI | Không có trên production build | Inaccessible | — | Out of scope → [spec](../06-screen-designs/specifications/R40.md) |

## Query-parameter driven screens

| Route | Param | Giá trị | Ghi chú |
|---|---|---|---|
| `/library` | `tab` | mine, saved, results, sessions | Verified cả 4 |
| `/classrooms` | `tab`, `page`, `search`, `archived` | teaching/enrolled; mặc định theo defaultPersona | Verified teaching |
| `/subjects`, `/quizzes/all`, `/subjects/:slug` | filter/sort/page | — | Verified mặc định |
| `/admin/curriculum` | tab + filters | curriculums/grades/subjects | Verified subjects |
| `/admin/quizzes`, `/admin/results` | filters, `page` | — | Verified |
| `/quizzes/:id/take` | `publishedId` | pinned attempt (assignment) | Source only |
| `/quizzes/:id/results/:rid` | (đọc params) | — | Verified |
| `/login`, `/register` | `returnUrl` | — | Verified link `register?returnUrl=%2Fquizzes%2Fcreate` |

## Overlays đóng vai trò màn hình

| ID | Thuộc route | Overlay | Trạng thái | Bằng chứng |
|---|---|---|---|---|
| O01 | R27/R28 | Generate quiz with AI dialog | Verified | [desktop/R27-ai-draft-dialog.jpg](screenshots/desktop/R27-ai-draft-dialog.jpg) |
| O02 | R24 | Build from matrix dialog | Verified | [desktop/R24-matrix-dialog.jpg](screenshots/desktop/R24-matrix-dialog.jpg) |
| O03 | R24 | New question dialog | Verified | [desktop/R24-new-question-dialog.jpg](screenshots/desktop/R24-new-question-dialog.jpg) |
| O04 | R29 | Submit quiz confirm | Verified | [desktop/R29-take-submit-confirm.jpg](screenshots/desktop/R29-take-submit-confirm.jpg) |
| O05 | R29 | Leave quiz guard | Verified | [desktop/R29-take-leave-guard.jpg](screenshots/desktop/R29-take-leave-guard.jpg) |
| O06 | R00 | Mobile navigation drawer | Verified | [mobile/R00-nav-drawer.jpg](screenshots/mobile/R00-nav-drawer.jpg) |
| O07 | R00 | User menu (avatar) | Discovered but unverified | — |
| O08 | R22/R23 | New/Join classroom, Edit, Archive, Delete classroom, New group dialogs | Discovered but unverified | — |
| O09 | R15 | Create invite code / child account / accept invitation dialogs | Discovered but unverified | — |
| O10 | R21/R19 | Assignment form, gradebook | Discovered but unverified | — |
| O11 | R36 | Subject form, topics dialog, levels | Discovered but unverified | — |
| O12 | R25 | Library row menu (…) | Discovered but unverified | — |
| O13 | global | Toast (notify) | Verified | [desktop/R12-quiz-not-found.jpg](screenshots/desktop/R12-quiz-not-found.jpg) |

## Redirects & guards

- `RequireGuest` (/login, /register) → người đã đăng nhập bị chuyển hướng (quan sát: /login đang đăng nhập → /home).
- `RequireAuth` → 401 xoá session, chuyển `/login?returnUrl=`.
- `RequireRole Admin` (/admin/*) → `/forbidden` nếu không đủ quyền (chưa thể kiểm chứng vì tài khoản là Admin).
- `/quizzes/:quizId/host` tạo session khi mount rồi `replace` sang `/quiz-sessions/:id/host` (đọc source, cố ý không mở).
