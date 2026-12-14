# QuizMate redesign — design audit & master plan

> **Trạng thái: DESIGN PLAN READY FOR REVIEW · IMPLEMENTATION NOT STARTED.** Không có thay đổi source code. Tài liệu chưa commit.

Ngày audit: 2026-12-13 · Sản phẩm: production Azure Static Web Apps · Tài khoản: Admin (dark theme).

## Đọc theo vai trò

| Bạn là | Đọc |
| --- | --- |
| Product Owner | [09-review/open-questions.md](09-review/open-questions.md) → [04-brand/decision-matrix.md](04-brand/decision-matrix.md) → [09-review/final-report.md](09-review/final-report.md) |
| Implementation agent | **[MASTER-PLAN.md](MASTER-PLAN.md)** |
| Designer | [04-brand/](04-brand/selected-direction.md) → [docs/design-system](../design-system/README.md) (canonical; [05-design-system/](05-design-system/foundations.md) là nền tảng nghiên cứu) → [06-screen-designs/screen-index.md](06-screen-designs/screen-index.md) |
| QA | [08-testing/test-strategy.md](08-testing/test-strategy.md) |

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| [01-discovery](01-discovery/product-overview.md) | Product overview, [feature inventory](01-discovery/feature-inventory.md), [route inventory](01-discovery/route-inventory.md) (41 route), [user flows](01-discovery/user-flows.md), 64 screenshot |
| [02-audit](02-audit/issue-priority-matrix.md) | [UX](02-audit/ux-audit.md), [visual](02-audit/visual-audit.md), [consistency](02-audit/consistency-audit.md), [a11y](02-audit/accessibility-audit.md); 34 issue (10 P1, 16 P2, 8 P3) |
| [03-research](03-research/competitive-analysis.md) | Đối thủ, [patterns](03-research/design-patterns.md), [Adopt/Adapt/Avoid](03-research/reference-matrix.md) |
| [04-brand](04-brand/brand-strategy.md) | Strategy, [principles + anti-slop](04-brand/design-principles.md), [3 directions](04-brand/design-directions.md), [decision matrix](04-brand/decision-matrix.md), [selected](04-brand/selected-direction.md), moodboards |
| [05-design-system](05-design-system/foundations.md) — **canonical: [docs/design-system](../design-system/README.md)** | [Colors](05-design-system/colors.md), [typography](05-design-system/typography.md), [layout](05-design-system/layout.md), [motion](05-design-system/motion.md), [icons](05-design-system/iconography.md), [tokens JSON](05-design-system/design-tokens.json), [components](05-design-system/components/README.md), [consistency rules](05-design-system/consistency-rules.md) |
| [06-screen-designs](06-screen-designs/screen-index.md) | [Sitemap](06-screen-designs/sitemap.md), [navigation](06-screen-designs/navigation.md), 41 spec, [mockups](06-screen-designs/mockups/README.md), [trang mẫu](06-screen-designs/reference-pages/README.md), [prototype](06-screen-designs/prototypes/take-quiz-mobile.html) |
| [07-roadmap](07-roadmap/implementation-plan.md) | [Milestones](07-roadmap/milestones.md) M1–M9, [backlog](07-roadmap/task-backlog.md) 39 task, [dependency map](07-roadmap/dependency-map.md) |
| [08-testing](08-testing/test-strategy.md) | [Baseline](08-testing/baseline-test-cases.md), [redesign](08-testing/redesign-test-cases.md), [coverage](08-testing/route-coverage.md), [traceability](08-testing/traceability-matrix.md), [report](08-testing/execution-report.md) |
| [09-review](09-review/final-report.md) | [Checklist](09-review/design-review-checklist.md), [open questions](09-review/open-questions.md), [assumptions](09-review/assumptions.md), [final report](09-review/final-report.md) |

Canvas mockup (private): <https://claude.ai/artifact/Jf2HrDTmfuCS52TgxzL7tC>

## Tóm tắt 5 dòng

1. Sản phẩm dùng được, nhưng thiếu bản sắc và quy tắc nhất quán (header, tab, empty/error, hành động).
2. P1 lớn nhất: flash guest khi tải lạnh, làm bài giữ app shell, bảng mobile mất cột, not found kèm toast trùng, Home không cá nhân hoá, sticky bar đè input, admin thấy "Your answer".
3. Đề xuất direction **A "Ô li"**: giữ brand cyan, font Be Vietnam Pro, góc vuông, texture ô li có liều lượng.
4. 9 milestone, 39 task (gồm 2 backend); đường găng: tokens → controls → shell → focus layout.
5. 13 quyết định PO; đã duyệt Q1–Q5, Q7, Q10, Q13 ngày 2026-12-13 (Q1, Q10 kèm thay đổi backend), và Q6, Q8, Q9, Q11, Q12: **13/13 đã quyết**.
