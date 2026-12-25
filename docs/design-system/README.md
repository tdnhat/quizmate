# QuizMate design system — Light Cyan (QM-97)

Use [Light Cyan](light-cyan.md) and the Stitch specification (`stitch_quizmate_learning_platform_ui_ux/00.01_quizmate_h_th_ng_thi_t_k_light_mode.md`) as the visual source of truth. Open [Gallery](../../frontend/src/app/ui-gallery.page.tsx) at `/__ui` in development to inspect shared components. Apply [UI/UX Guardrails](ui-ux-guardrails.md) and the consistency rules below when implementing or reviewing UI.

Follow the [Stitch workflow](../workflow.md#ui-design-and-comparison) to confirm the frame, handle missing designs and compare the running screen.

Runtime tokens and components:
- Design tokens: [tokens.css](../../frontend/src/styles/tokens.css)
- Semantic theme mappings: [theme.css](../../frontend/src/styles/theme.css)
- Shared React UI primitives: `frontend/src/shared/ui`
- Screen/route mapping: [stitch-coverage.md](stitch-coverage.md)
- BE & FE integration notes (Draft): [be-fe-integration-notes.md](be-fe-integration-notes.md)

## Quy tắc khi triển khai

1. **Chỉ dùng token theo vai trò** (`brand-default`, `text-subtle`, `border-control`, …), không dùng hex hay primitive (`cyan-700`, `ink-200`) trong component. Tên token trùng với CSS custom property trong `frontend/src/styles/theme.css`.
2. **Màu success/danger chỉ mang nghĩa đúng/sai, đạt/không đạt.** Khi người học đang trả lời, trạng thái được chọn dùng màu brand. Trạng thái không bao giờ chỉ dựa vào màu (CR-16).
3. **Nền ô li thống nhất** cho mọi màn hình theo đặc tả Light Cyan (`00.01`).
4. Font Plus Jakarta Sans (tiêu đề), Be Vietnam Pro (nội dung) và JetBrains Mono (số), icon lucide, sentence case, vùng chạm ≥44px.

## Consistency rules

Dùng mã CR khi review giao diện và viết test. Cột "Sửa issue" đối chiếu với hai đợt khảo sát trong lịch sử Git. Mã `I-` thuộc đợt ngày 13/12/2026 và mã `H` thuộc đợt ngày 14/12/2026.

| Mã | Quy tắc | Sửa issue |
| --- | --- | --- |
| CR-01 | Mọi route AppLayout dùng `PageHeader` (breadcrumb nếu sâu ≥2 cấp + title + mô tả tuỳ chọn + vùng action phải). Breadcrumb luôn bắt đầu từ gốc nhóm ("Classrooms › Class 1 › Topic mastery"). | I-16, I-18 |
| CR-02 | Tối đa 1 primary button mỗi header; hành động thứ 3+ vào `OverflowMenu`; hành động phá huỷ chỉ trong overflow + `ConfirmDialog`. | I-24, I-33 |
| CR-03 | Tabs (underline) cho điều hướng giữa view/route; SegmentedControl cho filter trong cùng dữ liệu. Không dùng button outline làm tab. | I-17 |
| CR-04 | Dialog: tác vụ ngắn ≤5 field. Sheet (drawer): builder/filter phức tạp, cần xem nội dung nền. Page: tác vụ dài hoặc cần URL. Matrix builder → sheet. | I-14 |
| CR-05 | Một `EmptyState` (icon 24 + tiêu đề + 1 câu + tối đa 1 action). Một `LoadError` phân biệt: không tìm thấy (404, không có Retry) vs lỗi mạng (Retry). Không bắn toast song song với inline error. | I-03, I-09, I-25 |
| CR-06 | Không nút Refresh thủ công; dữ liệu làm mới qua TanStack Query (refetch on focus/invalidate) hoặc SignalR. Trường hợp cần thiết dùng icon button trong toolbar bảng. | I-10 |
| CR-07 | Bảng <768px chuyển list mode (row card: tiêu đề, 2 metadata, 1 hành động); bảng >5 cột chuyển list mode từ <1024px. Không cuộn ngang ẩn cột hành động. | I-04 |
| CR-08 | Join code luôn uppercase, mono, letter-spacing .12em (hiển thị); input chấp nhận mọi kiểu chữ. | I-19 |
| CR-09 | Grid texture ô li chỉ ở: results band, join ticket/lobby, empty state lớn, landing, 404/403. | — |
| CR-10 | Màn làm bài (take quiz, assignment) và play dùng layout riêng không rail, không global join code. | I-02, I-23 |
| CR-11 | Ngôi xưng theo ngữ cảnh: khi admin/teacher xem bài của người khác dùng "Student's answer" + tên hiển thị, không "Your answer", không "Student ID n". | I-11 |
| CR-12 | Select rỗng luôn có placeholder ("Choose curriculum"). Dấu * chỉ trong form thật sự submit. | I-26, I-09 |
| CR-13 | Card không dải màu trang trí, không shadow nghỉ; badge trạng thái tối đa 1/row. | I-31 |
| CR-14 | Sentence case cho nhãn, nút, nav. | I-20 |
| CR-15 | Số liệu (điểm, %, thời gian, join code) dùng `typography.numeric`. | — |
| CR-16 | Trạng thái không chỉ bằng màu: icon hoặc chữ đi kèm. | I-12 |
| CR-17 | Loading: skeleton theo hình nội dung cho list/detail; không render shell guest khi session đang resolve. | I-01 |
| CR-18 | Thứ tự vùng action của `PageHeader`: hành động phụ (outline) → icon button → overflow "…" → 1 primary ở cuối. Mọi nút hành động của trang nằm trong `PageHeader`, không trong thân trang hay flex riêng. Primary không đổi theo vai trò: vai trò không có quyền thì không hiện. Tabs điều hướng nằm ngay dưới header. Overflow không bao giờ chỉ có 1 mục. | H6 |
| CR-19 | Trang danh sách dùng `ListToolbar`: 1 `SearchBox` bên trái; Filter (popover gồm SelectField có nhãn, nút hiện số bộ lọc đang bật) và Sort (menu 1 lựa chọn) bên phải; chip cho từng bộ lọc đang bật + "Clear all". Bộ lọc ≤4 giá trị dùng thường xuyên được là SegmentedControl (CR-03). Search, filter, sort, trang, số dòng/trang luôn nằm trên URL, không state cục bộ hay localStorage. Chân danh sách luôn là `Pagination` có chọn số dòng (20/50/100). Chọn hàng loạt chỉ khi có hành động hàng loạt thật; có chọn thì hiện thanh "N selected". | H1, H2, H3 |
| CR-20 | Chi tiết một bản ghi trong danh sách mở `DetailDrawer` 560px, danh sách giữ nguyên phía sau: URL đổi sang route chi tiết (vào thẳng URL thì hiện trang đầy đủ), ‹ › chuyển bản ghi trong danh sách đang lọc, Esc đóng, có "Open full page". Chỉ sang trang riêng khi chi tiết là không gian làm việc (quiz studio, classroom, assignment, live session). | H4 |
| CR-21 | `EmptyState` có 2 biến thể, luôn phân biệt: "chưa có gì" (kèm hành động tạo) và "không khớp bộ lọc" (kèm "Clear filters"). Không dùng `<p>` thường hay div tự viết cho empty và lỗi tải. | H12 |
| CR-22 | Mọi trạng thái vòng đời hiện bằng `StatusBadge` với chữ đã dịch, theo bảng trạng thái của từng entity; không in enum thô, không Badge tô màu tay. Thao tác làm người khác mất quyền hoặc dừng việc đang chạy (Archive, Deactivate, Close, End session, Unlink, Remove) luôn qua `ConfirmDialog` nói ai bị ảnh hưởng; thao tác ngược lại (Restore, Reactivate, Reopen, Activate) không hỏi, toast có Undo. | H5, H8 |
| CR-23 | Rời trang khi còn thay đổi chưa lưu, đang lưu hoặc lưu lỗi luôn hỏi trước, với cả link trong app (`useBlocker`) lẫn đóng tab, qua `useUnsavedChanges`. "Đã thay đổi" so theo giá trị. Nút lưu/publish tắt khi không có gì để lưu, tooltip nói lý do. Phần tử mới tạo nhận focus ngay. Trang soạn có vòng đời tự lưu nháp và công bố bằng bước riêng; trang cài đặt lưu theo từng section. | H9, H10 |
| CR-24 | Lỗi field inline dưới field, submit thất bại thì focus field lỗi đầu tiên. Lỗi server của form map vào field, phần còn lại là `Alert` trong form, không toast. Query/mutation có UI lỗi riêng đặt `meta.skipGlobalError` (CR-05). Lỗi của `ConfirmDialog` vào `errorMessage`. Mọi thao tác ghi có toast thành công, đặt trong hook mutation, câu chữ "động từ quá khứ + đối tượng" ("Archived classroom"). Entity có bước công bố có checklist "N issues / Ready" chạy liên tục, mỗi mục dẫn tới chỗ cần sửa. | H11 |
| CR-25 | Mỗi dòng tối đa 1 nút inline (hành động chính hay dùng, như Approve); còn lại vào `RowActions`, hành động phá huỷ ở cuối, chữ danger, có xác nhận. Sắp xếp thứ tự bằng tay kéo (hiện khi hover/focus) + phím ↑↓, không cặp nút ↑↓. | H7 |
| CR-26 | Icon button chỉ tạo qua `IconButton` (bắt buộc `label`), có `aria-label` và tooltip cùng chữ. Nút đang tắt nằm trong lớp bọc mang tooltip nói lý do. Tooltip hiện sau 300ms khi hover, ngay khi focus; 12/500, tối đa 240px; không bao giờ là nơi duy nhất chứa một quy tắc. | H13, H14 |
| CR-27 | Không tràn ngang ở mọi độ rộng từ 320px: vùng nội dung `min-width: 0`; toolbar và action header tự xuống dòng; tiêu đề dài cắt trong breadcrumb, xuống dòng trong heading; bảng cuộn trong hộp riêng (CR-07); popover ≤86vw, dialog ≤100% trừ 16px mỗi bên, lớp phủ `position: fixed`. Chữ bị line clamp có `padding-block: .1em` để không mất dấu tiếng Việt. Kiểm tra ở 320, 768, 1024, 1440px. | — |
