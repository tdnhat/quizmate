# Kế hoạch UX thống nhất cho toàn bộ trang và tính năng

Trạng thái: **Đề xuất — thiết kế đã duyệt vòng 1, chưa triển khai.** Cập nhật: 2026-12-14.

- [Mẫu HTML tương tác trong repo](<QuizMate — authoring and publish flow.html>) · [Kế hoạch chi tiết cho các luồng quản lý, Studio và nghiệm thu G0–G4](quizmate-ux-refinement-plan.md)
- **Canvas thiết kế:** https://claude.ai/artifact/5ypKFwVYe5JdAo1osRAMwN
  - Quiz studio (bấm thử được): mẫu cho trang soạn có vòng đời.
  - All results (bấm thử được): mẫu cho mọi trang danh sách.
  - States and micro-details: bảng trạng thái để bàn giao.
- **Nền tảng:** [design system](design-system/README.md) và [consistency rules](design-system/consistency-rules.md). CR-18…CR-27 đã được thêm vào đó từ mục 3 của kế hoạch này (2026-12-14). Kế hoạch này không đổi giao diện (token, màu, font, radius). Nó thống nhất cách tổ chức màn hình và hành vi tương tác.
- **Phạm vi:** mọi route trong `frontend/src/app/router.tsx`. Draft/publish của quiz studio chỉ là một phần (mục 6).

## 1. Mục tiêu

1. Cùng một loại việc thì ở mọi trang trông và hoạt động giống nhau: lọc danh sách, mở chi tiết, tạo/sửa, đổi trạng thái, xác nhận, báo lỗi.
2. Không mất dữ liệu: rời trang khi còn thay đổi chưa lưu luôn được hỏi.
3. Không có control nào không rõ nghĩa: icon button nào cũng có tooltip, nút đang tắt nói được vì sao.
4. Không tràn ở mọi độ rộng từ 320px.
5. Biến các pattern thành rule trong design system (CR-18 trở đi) và thành component dùng chung, để trang mới làm đúng ngay từ đầu.

## 2. Hiện trạng

Khảo sát code toàn bộ route (2026-12-14) và bấm thử trên bản đang chạy. Mỗi dòng là một chỗ lệch, kèm các trang bị ảnh hưởng.

| # | Nhóm | Hiện trạng | Trang |
| --- | --- | --- | --- |
| H1 | Lọc danh sách | Ba kiểu control: SelectField có nhãn; Select không nhãn trong khung viền (hoặc dải `border-y`); control riêng lẻ (SegmentedControl, nút toggle, Checkbox, Popover). | Admin quizzes/results, Question bank, Arcade · Library, Subjects, Subject detail, All quizzes, Curriculum · Classrooms, Learning |
| H2 | Trạng thái lọc | Phần lớn lưu trên URL; Library "Mine" và Learning dùng state cục bộ; Question bank dùng localStorage. Tải lại trang hoặc gửi link là mất bộ lọc. | Library, Learning, Question bank |
| H3 | Hiển thị bảng | DataTable ở nhiều trang; `<table>` tự viết cho gradebook và heatmap; list rows cho question bank, classrooms, assignments. Chỉ admin results có row click. Không trang nào có chọn hàng loạt, trừ chế độ import của question bank. | Toàn bộ trang danh sách |
| H4 | Mở chi tiết | Lúc thì sang trang riêng (results, assignments), lúc mở Dialog (question bank), lúc mở Sheet (question map). Không có drawer chung giữ nguyên danh sách. | Admin results, Question bank, Library |
| H5 | Trạng thái | `StatusBadge` chỉ dùng ở 3 chỗ. Nơi khác: Badge thô in enum tiếng Anh, Badge tô màu tay, hoặc chữ thường. | Library, Hosted sessions, Admin quizzes, Session report, Subjects, Assignments, Classrooms, Levels |
| H6 | Hành động trên header | Đặt trong thân trang hoặc trong một flex riêng, không trong PageHeader; kebab chỉ có một mục "Refresh"; nút Create chỉ hiện trên mobile; Tabs nằm trên PageHeader; hai thanh hành động trong studio; nút primary đổi theo vai trò. | Quiz detail, Results, Host session, Arcade, Admin, Library, Curriculum, Quiz studio |
| H7 | Hành động trên dòng | Kebab RowActions ở phần lớn trang; nút inline ở Family; trộn cả hai ở Levels và Classroom members. | Family, Levels, Classroom detail |
| H8 | Xác nhận | Không hỏi khi: kết thúc live session, xoá câu hỏi, bỏ lưu quiz, bật/tắt subject/level/topic, kích hoạt lại quiz. Lại hỏi khi: lưu trữ/khôi phục lớp, mở lại assignment. Gõ tên để xác nhận chỉ có ở xoá lớp. | Host session, Studio, Library, Curriculum, Classrooms |
| H9 | Thay đổi chưa lưu | `useBlocker` chỉ có ở màn làm bài. Studio và Settings chỉ chặn khi đóng tab, bấm link trong app là mất thay đổi. | Quiz studio, Settings |
| H10 | Lưu | Studio vừa tự lưu (2 giây) vừa có nút Save draft. Settings lưu riêng từng card. FormDialog lưu bằng nút Submit. | Studio, Settings, mọi FormDialog |
| H11 | Lỗi và phản hồi | Lỗi server trong form lúc là `<p role=alert>` inline, lúc là toast. Nhiều query thiếu `skipGlobalError` nên vừa có toast vừa có lỗi inline (trái CR-05). ConfirmDialog lúc đặt lỗi vào `errorMessage`, lúc thay vào `message`. Question bank và một số thao tác lớp học không có toast thành công. | Settings, Persona, Learning, Heatmap, Classrooms, Family, Question bank, Subject/topic forms, Reviews |
| H12 | Empty / error | `EmptyState` so với `<p>` thường; `LoadError` so với div `role=alert` tự viết. Question bank chưa có câu nào vẫn báo "No questions match these filters". | Classrooms, Classroom members/groups, Levels, Topics dialog, Question bank |
| H13 | Tooltip | `shared/ui/tooltip` chỉ được sidebar dùng. Không icon button nào trong feature có tooltip: bỏ lưu (library), sắp xếp ↑↓ (subjects, studio, answer input), xoá câu/đáp án, tài khoản, menu mobile, xoá search, hiện mật khẩu, Prev trên mobile. | Toàn app |
| H14 | Component | Nhiều file dùng thẳng `@ui-sdk/react/button` bỏ qua `shared/ui/button`. Arcade có token chữ và độ rộng trang riêng. | Reviews, Studio, Question bank, Subject form, Arcade |
| H15 | Điều hướng | Mở quiz từ Manage quizzes thì sidebar sáng sai mục và breadcrumb ghi "Library". 403 trong shell hiển thị khác trang 403 riêng. | Studio, DetailError |

Phần đã tốt, cần giữ và nhân rộng: lọc qua URL (Subjects, All quizzes, Admin), FormDialog có hỏi trước khi bỏ thay đổi, ConfirmDialog có `errorMessage`, kiểm tra trước khi xuất bản ở studio, xử lý xung đột draft, Skeleton theo hình nội dung.

## 3. Pattern chung

Mỗi pattern đã thành một rule trong `consistency-rules.md` (mã ghi ở tiêu đề mục). Rule là bản ngắn để review; mục này giữ chi tiết và lý do.

### 3.1 Khung trang (mở rộng CR-01, CR-02) — CR-18

- Mọi trang trong AppLayout có đúng một `PageHeader`: breadcrumb (khi sâu ≥2 cấp), tiêu đề, mô tả tuỳ chọn, badge trạng thái (nếu entity có vòng đời), vùng action bên phải.
- Vùng action theo thứ tự cố định: hành động phụ (outline) → icon button có tooltip → kebab "…" → **một** primary ở cuối. Hành động thứ ba trở đi và mọi hành động phá huỷ vào kebab.
- Không đặt nút hành động của trang trong thân trang hay trong một flex riêng. Primary không đổi theo vai trò; vai trò không có quyền thì nút không hiện.
- Tabs điều hướng nằm ngay dưới PageHeader, không bao giờ ở trên.
- Kebab không bao giờ chỉ có một mục; một mục thì hiện thành nút. Bỏ "Refresh" (CR-06).

### 3.2 Trang danh sách — CR-19, CR-20, CR-21

Mẫu: artboard All results. Áp cho Library (mọi tab), Question bank, Classrooms, Assignments, Subjects, All quizzes, Admin quizzes/results, Curriculum, Family reports, Arcade history, Learning (mistakes).

**Thanh công cụ (CR-19, component mới `ListToolbar`):**
- Trái: `SearchBox` (một ô; question bank gộp tìm theo tag vào cùng ô bằng cú pháp `#tag`).
- Phải: nút **Filter** mở popover chứa các SelectField có nhãn, nút hiện số bộ lọc đang bật; nút **Sort** mở menu một lựa chọn có dấu ✓.
- Dưới thanh: chip cho từng bộ lọc đang bật (nút × riêng) và "Clear all".
- Một bộ lọc dùng thường xuyên có ≤4 giá trị (ví dụ trạng thái quiz) được phép là `SegmentedControl` ngay trên thanh, theo CR-03. Checkbox kiểu "Include archived" đưa vào popover Filter.
- Mọi trạng thái lọc, sắp xếp, trang và số dòng mỗi trang nằm trên URL. Không dùng state cục bộ hay localStorage cho bộ lọc. Subject dùng gần nhất được phép nhớ làm giá trị mặc định, nhưng URL luôn thắng.

**Nội dung:**
- Dữ liệu có ≥3 thuộc tính để so sánh: `DataTable`. Ít hơn: list rows. Card grid chỉ cho nội dung để khám phá (Home, Quizzes, Subjects, Arcade).
- `DataTable` có thêm: cột checkbox tuỳ chọn, `onRowClick`, sắp xếp theo cột (nối với nút Sort), list mode dưới 768px (CR-07). Heatmap là ngoại lệ duy nhất được dùng bảng riêng; gradebook chuyển sang `DataTable`.
- Chọn hàng loạt chỉ bật khi có ít nhất một hành động hàng loạt thật. Có chọn thì hiện thanh "N selected" với các hành động và "Clear selection".

**Chân danh sách:** luôn dùng `Pagination` với chọn số dòng (20/50/100), "1–20 of 37", ô nhập trang, nút trước/sau có tooltip. Không cố định 12 dòng.

**Mở chi tiết (CR-20, component mới `DetailDrawer` dựa trên `sheet.tsx`):**
- Bấm dòng mở drawer 560px bên phải, danh sách giữ nguyên phía sau.
- URL đổi sang route chi tiết, nên link gửi đi mở đúng bản ghi; vào thẳng URL thì hiện trang đầy đủ.
- Drawer có ‹ › để chuyển bản ghi trong danh sách đang lọc, Esc để đóng, link "Open full page".
- Áp cho: kết quả bài làm, câu hỏi trong question bank (thay Dialog thô), submission của assignment, review, thành viên lớp.
- Chỉ sang trang riêng khi chi tiết là một không gian làm việc: quiz studio, classroom, assignment, live session.

**Empty (CR-21):** hai biến thể của `EmptyState`, luôn phân biệt: "chưa có gì" (kèm hành động tạo) và "không khớp bộ lọc" (kèm "Clear filters"). Không dùng `<p>` thường.

### 3.3 Trạng thái và vòng đời — CR-22

Mọi entity có trạng thái hiện bằng `StatusBadge`, chữ đã dịch, có icon hoặc chấm màu kèm chữ (CR-16), tối đa một badge trên một dòng (CR-13). Không in enum thô.

| Entity | Trạng thái | Tone | Đổi trạng thái bằng |
| --- | --- | --- | --- |
| Quiz | Draft · Published · Unpublished changes · Archived | neutral · success · attention · neutral | Publish (primary), kebab: Archive / Reactivate |
| Assignment | Scheduled · Open · Late · Closed · Released | info · success · attention · neutral · info | kebab: Close / Reopen |
| Live session | Lobby · Live · Ended | info · success · neutral | Start / Next / End (End có xác nhận) |
| Classroom | Active · Archived | (chỉ hiện Archived) · neutral | kebab: Archive / Restore |
| Thành viên lớp | Pending · Member | attention · (không hiện) | Approve inline, kebab: Remove |
| Subject, level, topic | Active · Inactive · Featured | (không hiện) · neutral · info | kebab: Activate / Deactivate / Feature |
| Liên kết gia đình | Invited · Linked | attention · (không hiện) | kebab: Unlink |

Quy tắc đổi trạng thái:
- Thao tác làm người khác mất quyền truy cập hoặc dừng việc đang chạy thì **luôn** xác nhận: Archive, Deactivate, Close, End session, Unlink, Remove. Thao tác ngược lại (Restore, Reactivate, Reopen, Activate) không cần xác nhận; toast có nút Undo trong 5 giây.
- Hộp xác nhận nói ai bị ảnh hưởng và sẽ ra sao ("12 students lose access to this classroom").

### 3.4 Tạo, sửa và lưu — CR-23

| Loại | Dùng khi | Lưu |
| --- | --- | --- |
| FormDialog | ≤5 field, tác vụ ngắn (CR-04) | Nút Submit; Esc / Cancel khi có thay đổi thì hỏi "Discard changes?" (đã có) |
| Sheet | Builder hoặc thuộc tính phụ cần nhìn nền (matrix, question settings) | Áp dụng ngay khi đổi, toast có Undo |
| Trang soạn có vòng đời | Nội dung dài, có bản nháp và bản công bố (quiz) | Tự lưu nháp + Publish riêng (mục 6) |
| Trang cài đặt | Settings, persona | Mỗi section một nút Save, chỉ bật khi section có thay đổi |

- Rời trang khi còn thay đổi chưa lưu (hoặc đang lưu, hoặc lưu lỗi) luôn hỏi trước, cả với link trong app (`useBlocker`) lẫn khi đóng tab. Hook `useUnsavedChanges(isDirty)` làm cả hai, dùng `ConfirmDialog` chung "Leave without saving?".
- "Đã thay đổi" so theo giá trị, không theo việc đã chạm vào field: sửa rồi trả lại như cũ thì không còn là thay đổi.
- Nút lưu/publish tắt khi không có gì để lưu, kèm tooltip nói lý do.
- Phần tử mới tạo (dòng, câu hỏi, đáp án, nhóm) nhận focus ngay.

### 3.5 Kiểm tra dữ liệu và phản hồi — CR-24

- **Lỗi field:** inline dưới field, hiện khi rời field hoặc khi submit; submit thất bại thì focus vào field lỗi đầu tiên.
- **Lỗi server của form:** map vào field nếu được (`applyApiFormErrors`), phần còn lại hiện một `Alert` trong form. Không toast.
- **Lỗi tải dữ liệu:** `LoadError` tại chỗ. Query/mutation nào có UI lỗi riêng phải đặt `meta.skipGlobalError` (hoặc `onError`), để toast toàn cục chỉ còn cho lỗi không có chỗ hiện (CR-05).
- **ConfirmDialog:** lỗi luôn vào `errorMessage`, không thay `message`.
- **Toast thành công:** mọi thao tác ghi đều có, đặt trong hook mutation, không trong container. Câu chữ là động từ quá khứ kèm đối tượng ("Archived classroom"). Mỗi lần một toast, giữa đáy, 3,5 giây (5 giây khi có Undo), có nút đóng.
- **Checklist trước khi công bố:** entity nào có bước công bố (quiz; sau này assignment release) đều có nút "N issues / Ready" trên header, chạy liên tục, mỗi mục dẫn tới chỗ cần sửa.

### 3.6 Hành động trên dòng — CR-25

- Một hành động chính hay dùng (Approve, Open) được phép là nút inline; mọi hành động khác vào kebab `RowActions`. Không dòng nào có hai nút inline.
- Hành động phá huỷ luôn nằm cuối kebab, chữ danger, có xác nhận.
- Sắp xếp thứ tự dùng tay kéo (hiện khi rê chuột hoặc focus) kèm phím ↑↓ khi focus; bỏ cặp nút ↑↓.

### 3.7 Tooltip — CR-26

- Mọi icon button có `aria-label` và tooltip (`shared/ui/tooltip`) cùng chữ. Gộp vào component `IconButton` bắt buộc có `label`, để không thể tạo icon button thiếu tooltip.
- Nút đang tắt nằm trong lớp bọc mang tooltip giải thích lý do.
- Hiện sau 300ms khi rê chuột, ngay khi focus bằng bàn phím. Mặc định dưới control; gần mép phải thì canh theo cạnh phải. 12/500, tối đa 240px rồi xuống dòng. Không bao giờ là nơi duy nhất chứa một quy tắc.
- Thêm preview Tooltip và Toast vào design system.

### 3.8 Bố cục không tràn — CR-27

- Shell: rail 240px và vùng nội dung trong một hàng flex-wrap; vùng nội dung `flex: 999 1 560px; min-width: 0`.
- Thanh công cụ và cụm action trên header tự xuống dòng. Tiêu đề dài bị cắt trong breadcrumb và xuống dòng trong heading (`overflow-wrap: anywhere`).
- Bảng cuộn trong hộp riêng, list mode dưới 768px (CR-07). Popover tối đa 86vw. Dialog tối đa 100% trừ 16px mỗi bên. Lớp phủ dùng `position: fixed`.
- Chữ tiếng Việt bị line clamp có `padding-block: .1em` để không mất dấu.
- Kiểm tra mỗi trang ở 320, 768, 1024, 1440px.

### 3.9 Component dùng chung cần thêm hoặc sửa

| Component | Việc | Thay cho |
| --- | --- | --- |
| `ListToolbar` (mới) | Search, Filter popover, Sort menu, chip | Các khung filter tự viết ở từng trang |
| `useListParams` (mới) | Đọc/ghi search, filter, sort, page, page size trên URL | State cục bộ, localStorage |
| `DataTable` | Thêm cột chọn, thanh hàng loạt, `onRowClick`, sort, list mode | `<table>` tự viết, list rows cho dữ liệu dạng bảng |
| `DetailDrawer` (mới) | Drawer gắn route, ‹ ›, Esc, "Open full page" | Dialog thô, chuyển trang |
| `StatusBadge` | Bảng map trạng thái → tone và chữ cho mọi entity | Badge thô, Badge tô màu tay |
| `IconButton` (mới) | `label` bắt buộc, tự gắn tooltip | `@ui-sdk/react/button` dùng thẳng, icon button thiếu tooltip |
| `useUnsavedChanges` | Thêm `useBlocker` + ConfirmDialog | Chỉ beforeunload |
| `EmptyState` | Hai biến thể `none` và `noResults` | `<p>` thường, div tự viết |
| `notify` | Hỗ trợ nút Undo | — |

## 4. Áp dụng theo trang

✓ = cần sửa theo pattern đó.

| Trang | 3.1 Header | 3.2 Danh sách | 3.3 Trạng thái | 3.4 Lưu | 3.5 Phản hồi | 3.6 Dòng | 3.7 Tooltip | Việc riêng |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Quiz studio | ✓ | | ✓ | ✓ | ✓ | ✓ | ✓ | Mục 6 |
| Library (4 tab) | ✓ | ✓ | ✓ | | | | ✓ | Create hiện ở mọi độ rộng; bỏ lưu có Undo |
| Question bank | | ✓ | ✓ | | ✓ | | | Drawer thay Dialog; sửa empty state; bỏ localStorage |
| Admin quizzes / results | ✓ | ✓ | ✓ | | | | | Bỏ kebab "Refresh"; results mở drawer |
| Quiz detail | ✓ | | | | ✓ | | | Đưa nút từ hero card lên PageHeader |
| Quiz results / admin result | ✓ | | | | | | | Thành trang đầy đủ của drawer |
| Classrooms | | ✓ | ✓ | | ✓ | | | EmptyState thay `<p>` |
| Classroom detail | | ✓ | ✓ | | ✓ | ✓ | | Members: Approve inline + kebab |
| Assignments / class assignments | | ✓ | ✓ | | | | | Thêm search, filter trạng thái; gradebook dùng DataTable |
| Assignment detail | | ✓ | ✓ | | | | | Submissions mở drawer |
| Host session | ✓ | | ✓ | | | | | Action vào PageHeader; End có xác nhận |
| Session report | | | ✓ | | | | | Badge thô → StatusBadge |
| My learning / Heatmap | | ✓ | | | ✓ | | | Subject vào URL; `skipGlobalError` |
| Family | | ✓ | ✓ | | ✓ | ✓ | | Nút inline → kebab; ConfirmDialog dùng `errorMessage` |
| Settings | ✓ | | | ✓ | ✓ | | | Chặn rời trang trong app; bỏ toast trùng |
| Subjects / subject detail / All quizzes | | ✓ | | | | | | Filter về `ListToolbar` |
| Admin curriculum | ✓ | ✓ | ✓ | | ✓ | ✓ | ✓ | Tabs xuống dưới header; tay kéo thay ↑↓; Deactivate có xác nhận |
| Take quiz / assignment take | | | | | | | ✓ | Giữ blocker hiện có |
| Arcade | | ✓ | | | | | | Về token chữ và độ rộng chung |
| Login / Register / Join | | | | | | | ✓ | Nút hiện mật khẩu có tooltip |
| 403 / 404 | | | | | | | | DetailError trong shell dùng cùng nội dung |

## 5. Đã duyệt trên canvas

| Mã | Quyết định | Ngày |
| --- | --- | --- |
| A1 | Ô đáp án dùng chung một màu viền; dấu ✓ đầy ở nút tròn là dấu duy nhất của đáp án đúng, không thêm chữ "Correct", không tô màu ô. Lỗi đáp án là dòng chữ dưới danh sách. Áp chung: trong một danh sách lựa chọn, trạng thái của một mục không đổi viền của mục đó. | 2026-12-14 |
| A2 | Cột mục lục bên trái (outline câu hỏi) hiện ít nhất có thể: số thứ tự, một dòng bị cắt, icon ⚠ khi cần. Áp chung cho mọi danh sách điều hướng phụ. | 2026-12-14 |

## 6. Quiz studio: draft và publish

Studio là mẫu cho trang soạn có vòng đời. Hiện trạng riêng: rời trang bằng link trong app mất thay đổi; Save Draft và Publish luôn sáng; gõ một ký tự đã thành "Unpublished changes"; không có giờ xuất bản; chỉ thấy lỗi sau khi bấm Publish; không chặn đáp án trùng; hai thanh hành động; sidebar sáng sai mục.

| Mã | Quyết định |
| --- | --- |
| S1 | Tự lưu nháp 0.9 giây sau lần sửa cuối, bỏ nút Save Draft. Publish là bước riêng. |
| S2 | Dòng trạng thái nói cả hai ý: "Draft saved 14:42 · last published 13/12/2026, 02:18". |
| S3 | Publish tắt khi không có gì mới, đang lưu, đang xuất bản; tooltip nói lý do. |
| S4 | Badge "Unpublished changes" chỉ khi bản nháp **đã lưu** khác bản xuất bản; trả về như cũ thì về "Published". |
| S5 | Checklist chạy liên tục ("N issues" / "Ready"). Publish khi còn lỗi mở checklist với "Publishing is paused until these are fixed", không mở hộp xác nhận. Mỗi mục dẫn tới câu hỏi; outline gắn ⚠. |
| S6 | Hộp xác nhận nói ai bị ảnh hưởng ("2 classrooms") và liệt kê thay đổi; lượt đang làm dở giữ phiên bản cũ. |
| S7 | Ba vùng: outline 200px, trình soạn, panel "Question settings" ẩn được. |
| S8 | Một header: breadcrumb, tiêu đề sửa tại chỗ, badge, trạng thái, Checklist, Preview, "…" (Generate with AI, Import questions from bank, Quiz details and visibility, Discard unpublished changes, Archive quiz), Publish. |
| S9 | Trình soạn đáp án: Enter thêm đáp án mới và focus; tay kéo và nút xoá hiện khi rê chuột; đổi loại câu hỏi giữ đáp án còn dùng được; quy tắc đáp án trùng ở cả client (`validate-for-publish.utility.ts`) và backend (`Question.FindProblems`). Xoá câu hỏi có Undo. |

| Trạng thái | Dòng trạng thái | Badge | Publish |
| --- | --- | --- | --- |
| Đã xuất bản, không đổi | "Published 13/12/2026, 02:18" | Published | Tắt · "Nothing new to publish" |
| Đang lưu | spinner + "Saving draft…" | giữ nguyên | Tắt · "Wait for the draft to save" |
| Nháp khác bản xuất bản | "Draft saved 14:42 · last published …" | Unpublished changes | Bật |
| Chưa xuất bản lần nào | "Draft saved 14:42 · not published yet" | Draft | Bật |
| Lưu thất bại | "Draft not saved. Check your connection." + Retry | giữ nguyên | Tắt · rời trang sẽ hỏi |
| Đang xuất bản | "Publishing…" + lớp phủ | — | Tắt, có spinner |

Backend cần: `lastPublishedAt` và số lớp/assignment đang dùng quiz trong draft response; quy tắc đáp án trùng.

## 7. Triển khai theo giai đoạn

| Giai đoạn | Nội dung | Kết quả kiểm tra được |
| --- | --- | --- |
| G0 — Rule và component | ~~Thêm CR-18…CR-27 vào `consistency-rules.md`~~ (xong 2026-12-14). Làm `IconButton`, `useListParams`, `ListToolbar`, `DetailDrawer`; mở rộng `DataTable`, `EmptyState`, `StatusBadge`, `useUnsavedChanges`, `notify` (Undo). Thêm preview vào UI gallery (`/__ui`) và design system. | Component có test; gallery hiển thị mọi biến thể |
| G1 — Sửa lỗi dễ thấy | Chặn rời trang trong app (studio, settings). Bỏ toast trùng (`skipGlobalError`). ConfirmDialog dùng `errorMessage`. EmptyState thay `<p>`; sửa empty state question bank. Xác nhận cho End session, Deactivate; xoá câu hỏi có Undo. Mọi icon button chuyển sang `IconButton`. | Không còn `@ui-sdk/react/button` dùng thẳng trong `features/`; không còn icon button thiếu `label` |
| G2 — Trang danh sách | Library, Question bank, Admin, Classrooms, Assignments, Subjects, All quizzes, Curriculum, Family, Learning, Arcade history về `ListToolbar` + `DataTable`/list rows + `Pagination` + URL state. Results, question bank, submissions mở `DetailDrawer`. | Gửi link một danh sách đã lọc mở đúng bộ lọc; mọi danh sách có hai loại empty |
| G3 — Header và trạng thái | PageHeader cho quiz detail, results, host session, arcade, curriculum. StatusBadge cho mọi entity theo bảng 3.3. Hành động trên dòng theo 3.6. Sửa sidebar/breadcrumb. | Mỗi header tối đa một primary; không còn enum thô trên UI |
| G4 — Quiz studio | Toàn bộ mục 6 và phần backend đi kèm. | Test tự lưu (debounce, xung đột phiên bản), test quy tắc đáp án trùng ở hai phía |

Mỗi giai đoạn: test cho container/utility đã đổi, chạy `npm test` ở frontend, chụp mỗi trang đã sửa ở 320 và 1440px.

## 8. Câu hỏi còn mở

1. Tự lưu có cần giới hạn tần suất phía server, hay debounce 0.9 giây phía client là đủ?
2. Hộp xác nhận publish chỉ hiện khi quiz đang được giao cho lớp, hay lần nào cũng hiện?
3. Viền đỏ ở ô câu hỏi khi để trống: giữ hay bỏ để đồng bộ với A1?
4. Undo thay cho xác nhận ở thao tác đảo ngược được (Restore, Reactivate, bỏ lưu, xoá câu hỏi) cần API hỗ trợ; làm ngay ở G1 không?
5. Gõ tên để xác nhận: áp cho xoá quiz, xoá subject, xoá lớp, hay chỉ khi có dữ liệu học sinh đi kèm?
6. "Allow a retake" và các hành động hàng loạt khác cần API mới; làm trong G2 hay để sau?
