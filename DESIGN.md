# DESIGN.md — QuizMate Studio (Precision Pro Dark Studio)

> Hệ thống thiết kế cho đợt **thiết kế lại QuizMate Studio từ con số 0** theo **Phương án 2**, tham khảo trực tiếp ảnh mẫu `Q-BANK STUDIO` của người dùng.
> Áp dụng riêng cho `frontend/src/features/quiz-studio/` (scope `.studio-workbench` & `.studio-workbench-overlay`) để **không ảnh hưởng** các màn hình QuizMate khác.

---

## 1. Visual Theme & Atmosphere

**Precision Pro Dark Studio** — Bàn làm việc soạn thảo đề thi mật độ thông tin cao, sắc nét kiểu **Linear / Raycast / Q-Bank Studio**.

- **Chủ đích loại bỏ:** Không kế thừa Aqua Pop bo tròn dày hay bảng màu sáng ấm của Phương án 1.
- **Bầu không khí:** Tối giản Obsidian Dark (`#111216`) có độ phân tách lớp rõ ràng bằng viền `1px` sắc mảnh (`#22252E` / `#2E3240`) thay vì bóng đổ rườm rà. Vùng nhập đề bài/LaTeX thụt sâu (`#0D0E12`) giúp mắt nhận biết ngay đâu là trình soạn thảo mã/công thức và đâu là thẻ xem trước/phương án.
- **Điểm nhấn duy nhất:** **Electric Periwinkle Indigo (`#585CE6`)** cho CTA primary (**Xuất bản**), hàng đang chọn trong Command Palette, đường viền phương án đúng/đang chọn; biến thể sáng **`#818CF8`** cho nhãn mono, badge `Q-n` và trạng thái tương tác trên nền tối.

---

## 2. Color Palette & Roles (Obsidian Dark — WCAG 2.2 AA)

Toàn bộ hex đặt tại `frontend/src/features/quiz-studio/styles/studio-theme.css`. Tuyệt đối không viết hex hoặc raw Tailwind palette class trong `.ts`/`.tsx`.

### Surfaces & Borders

| Token | Hex | Vai trò |
| --- | --- | --- |
| `--studio-bg-deep` | `#0D0E12` | Ô nhập đề bài / LaTeX raw / vùng thụt sâu |
| `--studio-bg` | `#111216` | Nền workspace chính, Inspector rail, Top Bar |
| `--studio-surface-subtle` | `#13151B` | Left Outline Rail |
| `--studio-surface` | `#16181E` | Card câu hỏi, option card A/B/C/D, input thường |
| `--studio-overlay` | `#181B24` | Command Palette (`Ctrl+K`), Popover Checklist, Preview Modal |
| `--studio-hover` | `#1C1F28` | Hover hàng, nền phím tắt `.studio-kbd` |
| `--studio-border` | `#22252E` | Đường phân chia cột/hàng hairline `1px` |
| `--studio-border-strong` | `#2E3240` | Viền card, ô nhập, dialog, keycap |

### Typography Ink

| Token | Hex | Vai trò | Tương phản trên `#111216` |
| --- | --- | --- | --- |
| `--studio-ink` | `#F1F3F9` | Văn bản chính, tiêu đề câu, nội dung option | `> 16:1` (AAA) |
| `--studio-ink-muted` | `#9CA3B4` | Nhãn phụ, metadata, icon nghỉ | `> 7.0:1` (AAA) |
| `--studio-ink-subtle` | `#6E768A` | Placeholder, phím tắt, chú thích phụ | `> 4.1:1` (cân nhắc `#80889C` nếu dùng text body nhỏ) |

### Single Primary Accent (Electric Periwinkle Indigo)

| Token | Hex | Vai trò |
| --- | --- | --- |
| `--studio-accent` | `#585CE6` | CTA primary (**Xuất bản**), active item Command Palette, selected ring |
| `--studio-accent-hover` | `#4C50D6` | Hover CTA primary |
| `--studio-accent-bright` | `#818CF8` | Chữ/icon accent nổi trên nền tối (`Q-1`, icon status) |
| `--studio-accent-soft` | `#1B1E34` | Nền câu hỏi active trong Outline, nền option được chọn |
| `--studio-accent-border` | `#585CE6` | Viền full `1px` cho mục active (không dùng thanh vạch một bên) |

### Semantic Roles

| Vai trò | Ink / Border | Soft Tint | Border Tint |
| --- | --- | --- | --- |
| Success | `#34D399` | `#102822` | `#1F5B48` |
| Warning | `#FBBF24` | `#292011` | `#5C461A` |
| Error | `#F87171` | `#2C1518` | `#69262C` |

---

## 3. Typography & Mono Rules

- **UI & Tiếng Việt:** `'Be Vietnam Pro', system-ui, sans-serif` (bundled).
- **Mã câu hỏi, phím tắt, số liệu, LaTeX raw:** `'JetBrains Mono', ui-monospace, monospace` (bundled).
- **`tabular-nums` bắt buộc** cho số câu (`Q-1`), tổng điểm, bộ đếm thời gian, số lỗi Checklist.
- **Keycap `.studio-kbd`:** `font-mono text-[11px]`, nền `#1C1F28`, viền `1px` `#2E3240`, bo góc `4px`.

---

## 4. Final 3-Tab Obsidian Dark Split-Studio Architecture

Top Bar (`56px`, `#111216`, `border-b #22252E`) giữ định danh 2 dòng (Logo `Q` · `QUIZMATE STUDIO / Thư viện` · `#studio-title` inline + badge trạng thái), cụm **3 tab chính** ở giữa (**Soạn câu hỏi | Tổng quan & Ma trận | Cài đặt**), và bên phải là chấm lưu · `Công khai` · `Home / Checklist / AI / Xem trước (< xl) / Xuất bản ⇧P`.

1. **Tab 1 — Soạn câu hỏi (`Split-Studio 3 cột`):**
   - **Cột 1 (`17.5rem`, `#13151B`):** `CÂU HỎI (N)`, ô tìm kiếm có nút `Ctrl+K`, chip lọc dạng câu (khi có ≥ 2 dạng), danh sách chấm màu `.studio-type-dot` (hỗ trợ **section labels** nhóm outline), footer `+ Thêm câu hỏi`.
   - **Cột 2 (`1fr`, `#111216`):** Header `● CÂU n · LOẠI` + `QuestionTypePicker` + chips (`Q-n`, Môn, Điểm, Độ khó), mục **1. Câu hỏi** (hộp `#0D0E12`, Markdown chuyển sang source khi focus, tô sáng cú pháp fenced JS/TS), **2. Các phương án trả lời** (1 cột dọc kèm badge `Đáp án đúng` + `+ Thêm phương án`), **3. Tùy chọn nâng cao** (thu gọn), footer `Nhân bản câu` · `Xóa`.
   - **Cột 3 (`1fr`, `xl+`, `.studio-dot-grid`):** `Xem trước` + pill `LIVE · Xem trước (Học sinh)` + segmented `Desktop | Mobile` + nút Reset `↺`, thẻ bài thi dùng trực tiếp `QuestionContent`, `QuestionMedia`, `AnswerInputView` (tất định, local responses keyed by client IDs, tô sáng JS/TS) và phân trang `◀ Trước · X/N · Tiếp ▶` + `1..N`.
2. **Tab 2 — Tổng quan & Ma trận (`studio-overview-matrix.view.tsx`):**
   - **Cột 1 (`CẤU TRÚC ĐỀ`):** Tóm tắt `N câu · Xđ · Y phút`, nhóm theo chủ đề thật (bấm nhảy thẳng tới câu đầu nhóm), biểu đồ SVG Donut + tỷ lệ mức độ nhận thức thật (`Remember / Understand / Apply / Analyze`).
   - **Cột 2 (`Ma trận phân bổ`):** 4 thẻ số liệu (`Câu hỏi`, `Tổng điểm`, `Phút`, `TB / Câu`), bảng ma trận **Chủ đề × Mức độ nhận thức**, biểu đồ thanh ngang phân bổ theo dạng câu (`.studio-type-bar`), thao tác đảo thứ tự/xen kẽ mức độ, **xuất Matrix CSV**, và lưới thẻ câu hỏi để mở/nhân bản/xóa nhanh.
   - **Cột 3 (`CHỈ SỐ ĐỀ THI`):** Thời gian, thang điểm, điểm đạt (`passingScore%`), độ khó, ước tính hoàn thành, nút `Soạn câu hỏi` & `Cài đặt`.
3. **Tab 3 — Cài đặt (`studio-settings-workspace.view.tsx`):**
   - **Cột 1 (`CÀI ĐẶT ĐỀ THI`):** Điều hướng neo các nhóm thiết lập, **xuất Moodle XML**, và nút quản lý nháp (`Hủy nháp` / `Lưu trữ` nếu khả dụng).
   - **Cột 2:** Form `StudioSettingsPanelContainer` gồm cấu hình chung, thời gian & lịch mở/đóng đề theo múi giờ local, giới hạn lượt làm, yêu cầu đăng nhập, cảnh báo rời màn hình/focus, xáo trộn khi phát đề, hiển thị kết quả, mô tả & thẻ.
   - **Cột 3 (`TỔNG HỢP THIẾT LẬP`):** Tóm tắt thời gian, điểm đạt, độ khó, hiển thị, môn học, `#tags`, nút `Lưu bản nháp` và `Quay lại soạn câu hỏi`.

---

## 5. Component Specifications

- **Choice Options (`ChoiceAnswersView`):** Lưới **2 cột** trên `@md:grid-cols-2` (`gap-2.5`). Mỗi option là thẻ độc lập `[Grip/Letter | Input | Radio/Checkbox]` + dòng lỗi riêng bên dưới (`col-span-full`). Option đúng/đang chọn đổi sang viền `#585CE6` + nền `#1B1E34`.
- **Prompt Editor (`Textarea` & `FillBlankPromptView`):** Nền `#0D0E12` thụt sâu, viền `#2E3240`, focus chuyển viền `#585CE6`.
- **Left Outline Cards:** Ô tìm kiếm nhanh ở đầu (tự tắt drag khi đang lọc, luôn ánh xạ về index gốc). Mỗi thẻ hiển thị dòng meta mono `Q-n · Loại câu · nđ` và dòng tiêu đề truncate 1 dòng.
- **Right Inspector Rail (`xl+`):** Hiện thông tin thời gian thực (trạng thái, số câu, tổng điểm, câu hiện tại, phân loại, phím tắt) và nút mở Drawer Cài đặt.
- **Matching (XYFlow), Ordering, True/False, Fill-in-the-Blank:** Giữ nguyên toàn bộ hành vi kéo/chạm/phím mũi tên, phối lại theo token tối `#16181E` / `#2E3240` / `#585CE6` / `#818CF8`.

---

## 6. Depth, Borders & Elevation

- Level 0 (Base): `none` — mọi pane phân tách bằng đường viền `1px` `#22252E`.
- Level 1 (Popover / Drag): `0 8px 24px -4px rgb(0 0 0 / 0.55), 0 2px 6px rgb(0 0 0 / 0.4)`.
- Level 2 (Command Palette / Modal): `0 24px 64px -12px rgb(0 0 0 / 0.75), 0 4px 16px rgb(0 0 0 / 0.5)`.

---

## 7. Motion Grammar

- Hover/focus: `120ms cubic-bezier(0.2, 0, 0, 1)`.
- Modal/Palette/Drawer: `160ms–180ms cubic-bezier(0.2, 0, 0, 1)`.
- Tôn trọng tuyệt đối `prefers-reduced-motion: reduce`.

---

## 8. Responsive Breakpoints

- `≥ 1280px` (`xl`): 3 cột đầy đủ (Outline + Canvas + Inspector).
- `1024px – 1279px` (`lg`): 2 cột (Outline + Canvas); Inspector truy cập qua nút Cài đặt & `Ctrl+K`.
- `< 1024px`: 1 cột, Outline cuộn ngang trên đầu, option A/B/C/D tự xếp 1 cột khi `@md` hẹp, vùng chạm tối thiểu `44 × 44px`, giữ cặp **Cài đặt → Xem trước → Xuất bản** đi cùng nhau.

---

## 9. Scope & Guardrails

- Bảo toàn toàn bộ quy tắc trong `kb/frontend/areas/quiz-studio.md` và `docs/design-system/ui-ux-guardrails.md` (1 primary CTA, thứ tự `Cài đặt → Xem trước → Xuất bản`, badge lỗi chỉ bật sau lần bấm Xuất bản đầu tiên, tách lưu nháp với xuất bản).
- Mọi portal (`DialogContent`, `SheetContent`, `PopoverContent`, `SelectContent`) gắn class `.studio-workbench-overlay`.
