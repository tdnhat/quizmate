# Overlays

Nguồn hiện tại: `shared/ui dialog, sheet`. Xem thêm [consistency-rules](../consistency-rules.md).

## Dialog / FormDialog

- **Variants:** sm 400 · md 560
- **States:** Open; Submitting; Error; Closing
- **Accessibility:** Focus trap, Esc đóng (trừ đang submit), trả focus về trigger
- **Tokens:** `dialog`

## ConfirmDialog

- **Variants:** neutral · destructive
- **States:** Open; Confirming
- **Accessibility:** Nút xác nhận ghi rõ hành động ('Delete classroom'); destructive = button.danger
- **Tokens:** `button.danger`

## Sheet (drawer)

- **Variants:** right (desktop) · bottom (mobile)
- **States:** Open; Scrolling (header/footer cố định); Closing
- **Accessibility:** Như dialog; dùng cho matrix builder, question map, filter (CR-04)
- **Tokens:** `dialog`

## Popover / Tooltip

- **Variants:** —
- **States:** Hover/focus mở; Esc đóng
- **Accessibility:** Tooltip không chứa thông tin duy nhất
- **Tokens:** `elevation.overlay`
