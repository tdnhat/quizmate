# MASTER PLAN — input cho implementation agent

> **IMPLEMENTATION NOT STARTED.** Tất cả câu hỏi PO đã có quyết định 2026-12-13. Trước đây chặn bởi [open-questions.md](09-review/open-questions.md) (Q5 font và Q13 direction A đã duyệt 2026-12-13: M1 có thể bắt đầu khi được yêu cầu). Mục nào phụ thuộc Q* chưa duyệt → chỉ làm phương án "nếu không duyệt" ghi trong bảng đó.

## 1. Bối cảnh trong 1 phút

- App: React 19 + Vite + Tailwind 4 + ui-sdk + TanStack Query + SignalR (`frontend/`). Đọc `AGENTS.md`, `frontend/AGENTS.md`, `kb/frontend/digest.md`.
- 41 route (R00–R40): [route-inventory.md](01-discovery/route-inventory.md). Spec mỗi route: `06-screen-designs/specifications/Rxx.md` (21 mục: mục tiêu, hierarchy, wireframe, component, states, responsive, a11y, token, AC, test…).
- Vấn đề: 34 issue, [issue-priority-matrix.md](02-audit/issue-priority-matrix.md).
- Direction: A "Ô li", [selected-direction.md](04-brand/selected-direction.md).

## 2. Ràng buộc bất biến

1. Không đổi route path, guard, API contract, response shape, SignalR event, business logic. **Ngoại lệ PO đã duyệt:** BE-01 (retry missed lưu result, Q1) và BE-02 (display name trong admin results, Q10), làm theo skill `quizmate-backend-change`.
2. Không thêm feature. Behavior mới chỉ khi Q* tương ứng được duyệt.
3. Dependency font (fontsource Be Vietnam Pro, JetBrains Mono) đã duyệt (Q5); dependency khác cần duyệt riêng.
4. Credentials không vào code, log, screenshot, test.
5. Build/test chạy khi được yêu cầu; báo đúng thứ đã chạy.
6. Mỗi màn bàn giao qua [design-review-checklist.md](09-review/design-review-checklist.md) + unslop-anything review.

## 3. Nguồn sự thật

| Cần | File |
| --- | --- |
| Token | [design-tokens.json](05-design-system/design-tokens.json) (primitive → semantic → component) |
| Màu & contrast | [colors.md](05-design-system/colors.md) |
| Font, scale | [typography.md](05-design-system/typography.md) |
| Grid, breakpoint, container | [layout.md](05-design-system/layout.md) |
| Motion | [motion.md](05-design-system/motion.md) |
| Icon nav | [iconography.md](05-design-system/iconography.md) |
| Component states | [components/](05-design-system/components/README.md) |
| Quy tắc nhất quán CR-01..17 | [consistency-rules.md](05-design-system/consistency-rules.md) |
| Điều hướng | [sitemap.md](06-screen-designs/sitemap.md), [navigation.md](06-screen-designs/navigation.md) |
| Layout/state từng màn | `06-screen-designs/specifications/Rxx.md` |
| Hình tham chiếu | [mockups/README.md](06-screen-designs/mockups/README.md), prototype [take-quiz-mobile.html](06-screen-designs/prototypes/take-quiz-mobile.html), **trang mẫu** [reference-pages/](06-screen-designs/reference-pages/README.md) (R08, R29, R31, R32, R34) |

## 4. Thứ tự thực hiện

| # | Milestone | Task | Phụ thuộc | Done khi |
| --- | --- | --- | --- | --- |
| 1 | M1 Foundations | M1-01 tokens (giữ alias cũ), M1-02 font, M1-03 spacing/motion/focus, M1-04 texture ô li | — | Token song song, không vỡ UI hiện có |
| 2 | M2 Core components | M2-01..07 | M1 | States đủ trên `/__ui` local |
| 3 | M3 Shell | M3-01 rail nhóm, M3-02 skeleton shell (I-01), M3-03 header gọn + bỏ Refresh (Q6), M3-04 tablet/mobile nav theo defaultPersona (Q8), M3-05 logomark ô li (Q11) | M2 | RT-R00 |
| 4 | M5 Learning core | M5-01 focus layout, M5-02 phím tắt, M5-03 results, M5-04 play/lobby, M5-05 Home, M5-06 discover, M5-07 retry missed | M3, M1-04, M2-04, BE-01 | RT-F01..F03 |
| 5 | M6 Creation | M6-01 studio (I-13), M6-02 bank/matrix sheet (I-14), M6-03 library | M2 | RT-F04 |
| 6 | M7 Teach/family/admin | M7-01..05 | M2, BE-02 | RT-F05, F06 |
| 7 | M4 Public & auth | M4-01, M4-02 | M2-01, M1-04 | RT-R01/04/05/09 |
| 8 | M8 Responsive & a11y | M8-01, M8-02 | M3–M7 | axe 0 serious; 390/768/1440 OK |
| 9 | M9 Verification | M9-01 visual regression, M9-02 chạy toàn bộ RT | M8 | Không còn Pending |

Chi tiết AC/tests/DoD/rủi ro từng task: [task-backlog.md](07-roadmap/task-backlog.md). File bị ảnh hưởng: [implementation-plan.md](07-roadmap/implementation-plan.md#file-có-khả-năng-bị-ảnh-hưởng-đã-kiểm-tra-tồn-tại-2026-12-13). Đồ thị: [dependency-map.md](07-roadmap/dependency-map.md).

## 5. P1 phải đóng

| Issue | Task | Spec |
| --- | --- | --- |
| I-01 flash guest shell | M3-02 | [R00](06-screen-designs/specifications/R00.md) |
| I-02 làm bài giữ app shell | M5-01 | [R29](06-screen-designs/specifications/R29.md) |
| I-03 not found + toast trùng | M2-06 | [R12](06-screen-designs/specifications/R12.md) |
| I-04 bảng mobile mất cột | M2-05 | [R25](06-screen-designs/specifications/R25.md) |
| I-06 Home không cá nhân hoá | M5-05 (Q2 đã duyệt) | [R08](06-screen-designs/specifications/R08.md) |
| I-11 "Your answer" cho admin | M7-04 + BE-02 → M7-05 (Q10) | [R35](06-screen-designs/specifications/R35.md) |
| I-05 nhãn join code dài trên mọi header | M3-03 | [R00](06-screen-designs/specifications/R00.md) |
| I-07 lưới subject×grade trùng tên | M5-06 | [R07](06-screen-designs/specifications/R07.md) |
| I-09 My learning thông báo processing sai ngữ cảnh | M7-02 | [R16](06-screen-designs/specifications/R16.md) |
| I-13 sticky bar đè input | M6-01 | [R28](06-screen-designs/specifications/R28.md) |
| P2 nên làm cùng đợt | I-12 cúp cho bài trượt (M5-03), I-15 metric report (M7-04, Q7 đã duyệt) | [R31](06-screen-designs/specifications/R31.md), [R37](06-screen-designs/specifications/R37.md) |
| Còn lại | xem [issue-priority-matrix.md](02-audit/issue-priority-matrix.md) | — |

## 6. Kiểm thử

- Mỗi task liệt kê RT trong backlog. Cập nhật [redesign-test-cases.md](08-testing/redesign-test-cases.md): Actual + Status + evidence (`08-testing/evidence/`).
- Chạy cả light và dark (light chưa từng được xác minh trên production).
- Không đánh dấu Passed khi chưa chạy.

## 7. Câu hỏi mở chặn

M1 không còn bị chặn (Q5, Q13 đã duyệt). Q2/Q3/Q4 đã duyệt: M3 và M5-05 làm theo phương án đề xuất. Q7 đã duyệt: làm trong M7-04, frontend-only. Q1 và Q10 đã duyệt **kèm backend**: BE-01 → M5-07, BE-02 → M7-05. Q6, Q8, Q9, Q11, Q12 đã duyệt (Q11 thêm M3-05 logomark). **Không còn câu hỏi PO mở.**
