# Foundations — Direction A "Ô li"

> **Đã thay thế bởi [docs/design-system](../../design-system/README.md)** (source of truth từ 2026-12-14). Tài liệu này giữ lại lý do thiết kế; khi giá trị khác nhau, dùng `docs/design-system`.
>
> Trạng thái cũ: **Proposed**. Nguồn token cũ: [design-tokens.json](design-tokens.json).

## Ý tưởng

QuizMate là công cụ học và kiểm tra. Ngôn ngữ thị giác lấy cảm hứng từ giấy ô li của vở học sinh Việt Nam: rõ ràng, có kẻ, có lề, không trang trí thừa. Texture ô li là **dấu ấn**, chỉ xuất hiện ở khoảnh khắc có ý nghĩa (kết quả, phòng chờ, empty state, landing, 404). Còn lại là UI phẳng, mật độ vừa phải, hierarchy bằng typography và khoảng trắng.

## Nguyên tắc nền

| # | Nguyên tắc | Hệ quả thiết kế |
| --- | --- | --- |
| F1 | Nội dung câu hỏi là nhân vật chính | Focus layout bỏ rail; câu hỏi 18–20px; tối đa 72ch |
| F2 | Một hành động chính mỗi vùng | 1 `button.primary`; còn lại secondary/ghost/overflow |
| F3 | Màu mang nghĩa, không trang trí | Brand = chọn/hành động; success/danger chỉ cho đúng/sai, pass/fail; bỏ dải màu card |
| F4 | Trạng thái không chỉ bằng màu | Luôn kèm icon/chữ (✓/✕, "Flagged", "Not passed") |
| F5 | Số liệu dùng mono tabular | Timer, join code, điểm, % không nhảy chiều rộng |
| F6 | Góc vuông vắn | Radius 4px control, 6px container; pill chỉ avatar/dot |
| F7 | Chuyển động phục vụ phản hồi | ≤200ms; tôn trọng `prefers-reduced-motion` |

## Liên kết

- [Màu & tương phản](colors.md) · [Typography](typography.md) · [Layout](layout.md) · [Motion](motion.md) · [Iconography](iconography.md)
- [Component specs](components/README.md) · [Consistency rules](consistency-rules.md)
- Direction đã chọn: [selected-direction.md](../04-brand/selected-direction.md)

## Mapping vào code hiện tại (cho implementation agent)

- Token semantic hiện có trong `frontend/src/styles/theme.css` dùng `light-dark()`. Đề xuất thêm primitive + semantic mới, **giữ alias** `--brand`, `--radius` cũ trong giai đoạn chuyển (task M1-01).
- ui-sdk có theme riêng: cần map token ui-sdk sang semantic mới, không override từng component (rủi ro đã ghi ở [open-questions.md](../09-review/open-questions.md)).
- Brand hue giữ nguyên (#007595 / #00D3F2) để giảm rủi ro nhận diện; thay đổi nằm ở font, hình khối, mật độ, cách dùng màu.
