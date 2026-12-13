# Actions

Nguồn hiện tại: `ui-sdk Button + shared/ui/button`. Xem thêm [consistency-rules](../consistency-rules.md).

## Button

- **Variants:** primary · secondary · ghost · danger; sm 32 / md 40 / lg 48
- **States:** Default; Hover (brand.strong); Focus-visible ring 2px offset 2px; Pressed (instant); Disabled (opacity .5 + `aria-disabled`, vẫn focus được nếu cần tooltip lý do); Loading (spinner thay icon trái, giữ chiều rộng, `aria-busy`)
- **Accessibility:** Nhãn động từ ('Start quiz', không 'OK'); 1 primary/vùng; icon-only cần `aria-label`.
- **Tokens:** `button.*`

## IconButton

- **Variants:** ghost, sm/md
- **States:** Như Button; tooltip khi hover/focus
- **Accessibility:** Hit area ≥ 32px desktop, 44px mobile
- **Tokens:** `button.ghost`

## OverflowMenu (RowActions)

- **Variants:** trigger `more-horizontal`
- **States:** Closed; Open; Item hover/focus; Item danger; Item disabled + lý do
- **Accessibility:** Radix menu: phím mũi tên, Esc, typeahead; item danger mở ConfirmDialog
- **Tokens:** `dialog, danger.default`
