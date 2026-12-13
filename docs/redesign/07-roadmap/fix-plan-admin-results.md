# Plan sửa · All results (R34)

Nguồn: [nghiệm thu production 2026-12-13](../08-testing/execution-report.md). Trạng thái: **chưa triển khai**.

## Lỗi cần sửa

| Mã | Lỗi | Spec |
| --- | --- | --- |
| AR-1 | Không có tìm kiếm, bộ lọc, sắp xếp | R34 §9, §13 |
| AR-2 | Chỉ link ở cột Attempt; bấm vào hàng không mở chi tiết | R34 §13 |
| AR-3 | Bảng thiếu caption ẩn | R34 §17 |
| AR-4 | Nút ⋯ rơi xuống dòng riêng dưới H1 ở mobile/tablet | CR-01 |
| AR-5 | Chưa xác minh cột Student là display name hay username | R34 §14, Q10 |

## Hiện trạng code

- `GET /results` (Admin) nhận `PagingRequest` (chỉ có page, pageSize) → `IResultQueryService.ListAllAsync`.
- `admin-results.container.tsx` chỉ đọc `page` từ query string.
- Manage quizzes đã có mẫu sẵn: `ListQuizzesRequest : PagingRequest` (Search, SortBy, IsDescending) và `admin-quizzes.container.tsx` (`SearchBox`, filter select, query string, `replace` khi gõ search). Làm theo mẫu này.
- `DataTable` có `onRowClick`, nhưng khi truyền nó thì `mobileLayout` mặc định chuyển sang `'table'` → phải truyền `mobileLayout="cards"` để giữ list mode.
- `PageHeader` dùng `flex-col` dưới `@3xl`, nên actions luôn xuống dòng. Header này có 18 container dùng `actions=`.

## Các bước

### 1. Backend: thêm tham số lọc (BE-03, thay đổi kiểu cộng thêm)

- Thêm `ListAllResultsRequest : PagingRequest` gồm `Search?` (tên hiển thị, username, tên quiz), `Source?` (Solo / Live / Assignment), `SortBy` (`attemptedAt` | `score`, mặc định `attemptedAt`), `IsDescending` (mặc định `true`).
- `ResultController.GetAllResults` nhận request mới; `GetAllResultsQuery` và `ListAllAsync` lọc + sắp xếp bằng LINQ trước khi phân trang.
- Response shape, route, quyền Admin giữ nguyên. Gọi không truyền tham số mới thì kết quả như hiện tại.
- Test integration: search theo tên, filter theo source, sort theo score, và gọi không có tham số.
- Skill: [backend change](../../../skills/quizmate-backend-change/SKILL.md), [query endpoint](../../../kb/patterns/query-endpoint.md). Không cần migration (nếu cần index cho search, theo [EF migration skill](../../../skills/quizmate-ef-migration/SKILL.md)).

### 2. Frontend: toolbar (AR-1)

- `quizzesApi.allResults` và `useAllResults` nhận filter; query key có filter.
- Container: `SearchBox` + select Source + select Sort, lưu trong query string; đổi filter thì về page 1. Chép cách `admin-quizzes.container.tsx` làm.
- Empty state khi lọc không ra kết quả: "No results match" + nút Clear filters (CR-05).
- Sort bằng select như Manage quizzes, **không** làm header sort. Sửa R34 §13/§17 cho khớp: bỏ "Sort header" và `aria-sort`, vì hai bảng admin nên sort cùng một kiểu.

### 3. Frontend: bấm cả hàng (AR-2)

- `AdminTable` nhận `onRowClick` tuỳ chọn và truyền xuống cùng `mobileLayout="cards"`.
- `admin-results.container.tsx` truyền `onRowClick={(r) => navigate(APP_ROUTES.adminResult(r.id) + '?page=' + page)}`.
- Kiểm tra trong list mode: thẻ bấm được và Enter mở chi tiết; nếu card view chưa hỗ trợ click thì giữ link ở tiêu đề thẻ (đã có).

### 4. Frontend: caption (AR-3)

- Thêm prop `caption?: string` cho `DataTable`, render `<caption className="sr-only">`. `AdminTable` truyền `label`. Mọi bảng admin đều có caption.

### 5. Frontend: vị trí nút ⋯ (AR-4)

- `PageHeader`: khi `actions` chỉ là một icon button (overflow), đặt nó cùng hàng với H1 ở mọi kích thước. Cách ít rủi ro nhất là thêm prop `compactActions` thay vì đổi layout cho cả 18 trang.
- Chụp lại 375/768 cho các trang có `actions`, không chỉ trang này.

### 6. Xác minh display name (AR-5)

- Gọi `GET /results` bằng tài khoản Admin trên local/staging, kiểm tra `studentDisplayName` có giá trị. Nếu display name trống mà đang hiện username thì đúng fallback; nếu cần hiện cả hai (spec R34 §19 "display name + username") thì cần thêm `studentUserName` vào response → thay đổi contract, cần PO duyệt.

## Câu hỏi cho PO

1. Có cần filter **Outcome** (Passed / Not passed) như trang mẫu không? Backend phải tính pass/fail theo passing score của từng quiz, nên tốn công hơn search/source/sort. Đề xuất: để sau.
2. Có cần hiện cả display name lẫn username (AR-5) không?

## Nghiệm thu lại

- RT-R34: toolbar hoạt động, URL giữ filter khi reload và khi Back từ trang chi tiết.
- RT-X01: Tab qua toolbar, Enter trên hàng mở chi tiết.
- RT-X03: 375 / 768 / 1440 không cuộn ngang; nút ⋯ cùng hàng H1.
- Chạy lại trên production sau khi deploy, ghi vào [execution-report.md](../08-testing/execution-report.md).
