# Component & consistency audit

Nguồn: `frontend/src/shared/ui/` (đọc read-only), `kb/frontend/components.json`, và quan sát trên browser.

## Inventory & quyết định

| Component | Hiện tại | Quyết định | Ghi chú |
|---|---|---|---|
| Button (primary/secondary/ghost/destructive) | ui-sdk + shared/ui/button | **Giữ, chuẩn hoá** | 3 kích thước, bỏ biến thể text-đỏ đứng cạnh nút thường (I-33). |
| Input, Textarea, Select, Checkbox, Radio, Switch | ui-sdk + Radix fallback | **Giữ, chuẩn hoá** | Placeholder bắt buộc cho select (I-26); viền input ≥3:1. |
| PageHeader + Breadcrumb | shared/ui/page-header, breadcrumb | **Chuẩn hoá** | Dùng cho 100% route AppLayout (I-16, I-18). |
| Tabs / RoutedTabs / segmented / button-tabs | 3 cách làm | **Hợp nhất** | Tabs (underline) cho điều hướng, SegmentedControl cho filter (I-17). |
| Card (quiz card, subject card, KPI card) | shared/ui/card + views | **Thiết kế lại** | Bỏ dải trang trí; quiz card thành row/compact card; KPI card chỉ khi có so sánh. |
| DataTable + Pagination | shared/ui/data-table | **Giữ, thêm responsive list mode** | I-04. |
| EmptyState / LoadError / PageLoader | shared/ui/* | **Hợp nhất** | Một EmptyState pattern; LoadError phân biệt 404 vs network (I-03). |
| Dialog / FormDialog / ConfirmDialog / AlertDialog | shared/ui | **Giữ** | Rule dialog vs drawer vs page (consistency-rules). |
| Sheet (drawer) | shared/ui/sheet | **Giữ** | Dùng cho matrix builder, filter mobile. |
| StatusBadge / Badge | shared/ui | **Chuẩn hoá** | Tối đa 1 badge trạng thái/row; không pill cho metadata. |
| Toast (notify) | shared/notify | **Giữ** | Không trùng với inline error (I-03). |
| JoinCodeForm | shared/ui/join-code-form | **Thiết kế lại** | Compact (header) + ticket (lobby/home). |
| QuestionContent (markdown + KaTeX) | shared/ui/question-content | **Giữ** | Kiểm tra line-length & font size trong focus layout. |
| Navigation rail / Sidebar / App header | layouts/app-layout | **Thiết kế lại** | Nhóm Learn/Teach/Create/Admin; thu gọn tablet; bottom nav mobile. |
| ThemeModeControl | shared/ui/theme-mode-control | **Giữ** | — |
| TagInput, SearchBox, RowActions, ColorSwatch | shared/ui | **Giữ** | RowActions = overflow menu chuẩn. |
| Landing hero sample-session | features/landing | **Thiết kế lại** | Ngoại lệ đã ghi nhận (overlay.json); chuyển sang ngôn ngữ ô li. |
| 404 illustration (rocket/astronaut) | layouts/pages | **Loại bỏ** | Thay minh hoạ ô li (I-25). |

## Sai khác giữa các màn hình (bằng chứng)

| Chủ đề | Biến thể quan sát được | Route | Issue |
|---|---|---|---|
| Page header | breadcrumb+H1+subtitle / chỉ H1 / H1 + tabs ở trên | R07, R10, R26 vs R15, R16, R18, R22, R24, R33 vs R36 | I-16 |
| Tabs | segmented / outline buttons / toggle | R25 / R23, R36 / R22 | I-17 |
| Container | full width (R07, R10) / max-w ~880px căn giữa (R15, R16, R18, R23, R24) | — | I-16 |
| Empty state | thẻ + icon (R06) / text trơn (R15, R18, R23) / illustration (R39) | — | I-25 |
| Refresh | ≥10 trang có nút Refresh | xem I-10 | I-10 |
| Hành động phá huỷ | text đỏ inline (R23 Delete classroom), nút outline (R19 Delete) | R19, R23 | I-33 |
| Join code | uppercase / lowercase | R25 | I-19 |
| Icon rail | trùng icon cho mục khác nhau | R00 | I-20 |

## Pattern dùng sai ngữ cảnh

- Rule builder nhiều bước trong modal hẹp (R24 matrix) → nên là drawer/trang (I-14).
- Heatmap là route riêng nhưng trình bày như tab của classroom (R17) → tabs chung + breadcrumb (I-18).
- KPI card cho số liệu không có so sánh (R37) → stat inline (I-15).
- Toast + inline error đồng thời (R12, R14) → một kênh (I-03).
