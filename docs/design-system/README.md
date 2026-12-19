# QuizMate design system — source of truth

> **Hiện hành về thiết kế.** Dùng tài liệu này cho nhận diện, token và quy tắc tương tác, kể cả Arcade. Tra [hướng dẫn triển khai](../../kb/architecture/frontend-design-system.md) để biết thư viện đang dùng. Preview minh họa thiết kế và không xác nhận trạng thái triển khai.

- **Artifact (bản online, xem trực quan):** https://claude.ai/artifact/QGR5tifTUQ7QHFrttfwSW3
- **Bản lưu trong repo:** [`artifact/`](artifact/), bản sao đúng từng file của thư mục `project/` trong artifact. Bản đã đồng bộ: `1797216655-64e0`, ngày 2026-12-14.
- **Canvas áp dụng:** QuizMate Arcade (https://claude.ai/artifact/MCuBeud8bYPbxaM7Rofov7) đã cài design system này.

## Đọc gì trước

| Cần | File |
| --- | --- |
| Định vị, giọng văn, nguyên tắc, quy tắc màu/chữ/layout/icon/motion | [artifact/README.md](artifact/README.md) (brand book) |
| Giá trị token (light/dark, type, spacing, radius, shadow, motion) | [artifact/tokens.json](artifact/tokens.json) |
| Token dưới dạng CSS variables | [tokens.css](tokens.css) (sinh tự động) |
| Guideline từng component | `artifact/components/<Tên>/README.md` |
| Xem tất cả component, đổi light/dark | Mở [gallery.html](gallery.html) trong trình duyệt |
| Logo | [artifact/assets/Logos/](artifact/assets/Logos/) |
| Consistency rules CR-01…CR-27 (được brand book và guideline tham chiếu) | [consistency-rules.md](consistency-rules.md) |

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

## Quan hệ với tài liệu cũ

Thư mục `docs/redesign` (audit, nghiên cứu, spec màn hình R00–R40, roadmap M1–M9) đã triển khai xong và được xóa ngày 2026-12-14. Xem lại trong lịch sử git nếu cần lý do thiết kế. Danh sách consistency rule được giữ lại ở [consistency-rules.md](consistency-rules.md).
