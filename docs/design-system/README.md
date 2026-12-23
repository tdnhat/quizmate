> **QUI-97** · [Light Cyan](light-cyan.md) replaces the earlier visual guidance below. Start with 00.01 and the three Gallery references. Retain behavior, access rules and keyboard support.

# QuizMate design system — source of truth

## G3 · Kiu

P03–P04 giữ teal của G2. Xem [Gallery tương tác trong development](http://127.0.0.1:3199/__ui), [bảng ảnh sáng và tối](brand-review/g3/index.html) và [token đang chạy](../../frontend/src/styles/kiu.css). Các thông số của artifact cũ dưới đây áp dụng cho giao diện trước chuyển đổi. G3 đã duyệt. Xem [G4](brand-review/g4/index.html) để đối chiếu P05–P08 trên màn hình thật với API giả lập. G4 đã duyệt. [Bộ ảnh G5](brand-review/g5/index.html) và [báo cáo QA](brand-review/g5/review.md) đang chờ duyệt.

| Vai trò | Sáng | Tối |
| --- | --- | --- |
| Nền trang | `#F7F5EF` | `#151E1D` |
| Bề mặt | `#FFFEFB` | `#202E2D` |
| Chữ chính / phụ | `#004646` / `#466365` | `#F0F7F4` / `#BCCFCB` |
| Nút chính / chữ trên nút | `#006660` / `#FFFFFF` | `#61D8C9` / `#073332` |
| Nền lựa chọn | `#DCF3EB` | `#164A46` |
| Viền / viền điều khiển | `#D9E3DC` / `#748986` | `#364D4A` / `#819E98` |

- Gallery bật `data-design="kiu"`. Token được đặt ở gốc tài liệu khi màn hình này gắn vào DOM để cả dialog, menu và danh sách chọn nhận cùng theme. Dùng ThemeModeControl và tùy chọn hệ thống hiện có. Từ G5, tất cả layout sản phẩm và trang lỗi bật cờ. Studio và menu dùng chung chế độ sáng, tối hoặc hệ thống. Treasure Island giữ đồ họa riêng trong trò chơi. Các bố cục đã chuyển đổi dùng [study.css](../../frontend/src/styles/study.css).
- Tiêu đề Cal Sans 400, nội dung Alexandria, số liệu JetBrains Mono. Tiêu đề lớn 36–60 px, H1 30–42 px, H2 24–32 px, H3 22 px, nội dung 16 px. Font và giấy phép ở [shared/brand/fonts](../../frontend/src/shared/brand/fonts).
- Dùng bước 4 px, vùng bấm 44 px, bo điều khiển 14 px, lớp phủ 20 px, thẻ 20–24 px và banner 24–32 px. Màn hình rộng giới hạn nội dung ở 74 rem. Giữ chỉ báo focus. Khi giảm chuyển động, không phụ thuộc hiệu ứng để thông báo kết quả.
- [Kiu](../../frontend/src/shared/brand/kiu.tsx) dùng một trong 12 tư thế theo ngữ cảnh. Màn hình thi và trạng thái chờ công bố không biểu lộ kết quả. ScoreSummary chỉ nhận lời nhắn khi chưa công bố. StudyTimer hiển thị số giây do màn hình sở hữu cung cấp.
- [Gallery](../../frontend/src/app/ui-gallery.page.tsx) giữ các liên kết `?tab=` hiện có. Các ví dụ dùng component thật với dữ liệu mẫu. Kiểm tra cả thao tác bàn phím, trạng thái lỗi, khi đóng lớp phủ và khi giảm chuyển động. Bảng ảnh G3 ghi lại trạng thái ban đầu của từng mục.

## Tài liệu trước G3

> **Hiện hành về thiết kế.** Dùng tài liệu này cho nhận diện, token và quy tắc tương tác, kể cả Arcade. Tra [hướng dẫn triển khai](../../kb/architecture/frontend-design-system.md) để biết thư viện đang dùng. Preview minh họa thiết kế và không xác nhận trạng thái triển khai.

- **Artifact (bản online, xem trực quan):** https://claude.ai/artifact/QGR5tifTUQ7QHFrttfwSW3
- **Bản lưu trong repo:** [`artifact/`](artifact/), bản sao đúng từng file của thư mục `project/` trong artifact. Bản đã đồng bộ: `1797216655-64e0`, ngày 2026-12-14.
- **Canvas áp dụng:** QuizMate Arcade (https://claude.ai/artifact/MCuBeud8bYPbxaM7Rofov7) đã cài design system này.

Xem [Aqua Pop](aqua-pop.md) để tra trạng thái, bố cục Gallery và ngoại lệ Arcade đã duyệt.

## Đọc gì trước

Khi triển khai hoặc review giao diện, áp dụng [UI/UX Guardrails bắt buộc](ui-ux-guardrails.md) cho các trạng thái bị ảnh hưởng.

| Cần | File |
| --- | --- |
| Định vị, giọng văn, nguyên tắc, quy tắc màu/chữ/layout/icon/motion | [artifact/README.md](artifact/README.md) (brand book) |
| Giá trị token (light/dark, type, spacing, radius, shadow, motion) | [artifact/tokens.json](artifact/tokens.json) |
| Token dưới dạng CSS variables | [tokens.css](tokens.css) (sinh tự động) |
| Guideline từng component | `artifact/components/<Tên>/README.md` |
| Xem tất cả component, đổi light/dark | Mở [gallery.html](gallery.html) trong trình duyệt |
| Logo | [artifact/assets/Logos/](artifact/assets/Logos/) |
| Consistency rules CR-01…CR-27 (được brand book và guideline tham chiếu) | [Quy tắc CR](#consistency-rules) |

14 component: Button · TextField · Checkbox (Radio, Switch) · StatusBadge · ListRow · Tabs (SegmentedControl) · PageHeader · EmptyState · InlineAlert · ConfirmDialog · AnswerOption · SegmentedProgress · ScoreBand · JoinTicket.

## Quy tắc khi triển khai

1. **Chỉ dùng token theo vai trò** (`brand-default`, `text-subtle`, `border-control`, …), không dùng hex hay primitive (`cyan-700`, `ink-200`) trong component. Tên token trùng với CSS custom property trong `frontend/src/styles/theme.css`.
2. **Màu success/danger chỉ mang nghĩa đúng/sai, đạt/không đạt.** Khi người học đang trả lời, trạng thái được chọn dùng màu brand. Trạng thái không bao giờ chỉ dựa vào màu (CR-16).
3. **Radius:** 4px cho control, 6px cho container, bo tròn hoàn toàn (pill) chỉ cho avatar và chấm.
4. **Texture ô li** chỉ dùng ở results band, join ticket/lobby, empty state lớn, landing, 404/403 (CR-09).
5. Font Be Vietnam Pro và JetBrains Mono (số), icon lucide nét 2px, không emoji, sentence case, vùng chạm ≥44px.
6. Component React nằm ở `frontend/src/shared/ui` và các thư mục feature được ghi trong từng guideline. Preview trong `artifact/` là bản tĩnh dùng để đối chiếu, không phải code để import.

## Khi cần đổi design system

Sửa ở artifact trước rồi đồng bộ về repo, hoặc sửa trong repo rồi publish lại lên artifact. Hai bên phải luôn giống nhau.

1. Sửa token hoặc guideline (trong artifact, hoặc trong `artifact/` rồi publish lên artifact).
2. Đồng bộ lại `artifact/` cho khớp từng file, rồi chạy:

   ```bash
   python3 docs/design-system/build_local.py
   ```

3. Cập nhật `frontend/src/styles/theme.css` để code khớp token.
4. Ghi số version artifact và ngày đồng bộ ở đầu file này.

## Chưa đồng bộ / chưa có

Xem mục "Not synced" trong [artifact/README.md](artifact/README.md):

- **Token chưa đưa vào:** `chart-1…5`, `mastery-2`, `danger-hover`, `warning-*`.
- **Component chưa có preview:** Select, Textarea, Sheet, Tooltip, Toast, Skeleton, DataTable, Pagination, NavigationRail, BottomNav, Timer, QuestionMap, ParticipantList, MasteryHeatmap, các board Arcade.

Khi bổ sung, thêm vào artifact và vào đây.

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
