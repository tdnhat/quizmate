# Feedback

Nguồn hiện tại: `shared/ui, shared/notify`. Xem thêm [consistency-rules](../consistency-rules.md).

## EmptyState

- **Variants:** inline (trong card) · page (texture ô li)
- **States:** Static với 0–1 action
- **Accessibility:** Tiêu đề nói điều gì trống + câu hướng dẫn hành động
- **Tokens:** `grid.line`

## LoadError

- **Variants:** not-found · network · forbidden
- **States:** Not found (không Retry); Network (Retry); Forbidden (link về Home)
- **Accessibility:** Focus vào heading khi xuất hiện; không toast song song (I-03)
- **Tokens:** `danger.*`

## Skeleton / PageLoader

- **Variants:** theo hình nội dung
- **States:** Animating; Reduced-motion (tĩnh)
- **Accessibility:** `aria-busy` trên vùng; text ẩn 'Loading…'
- **Tokens:** `surface.muted`

## Toast

- **Variants:** success · error · info
- **States:** Enter; Visible (5s, dừng khi hover/focus); Exit
- **Accessibility:** `role=status`/`alert`; không chứa hành động bắt buộc duy nhất
- **Tokens:** `elevation.overlay`

## InlineAlert / ValidationSummary

- **Variants:** danger · attention · info
- **States:** Static; có link nhảy tới field lỗi
- **Accessibility:** Focus vào summary sau submit lỗi
- **Tokens:** `danger.subtle`
