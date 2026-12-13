# Data display

Nguồn hiện tại: `shared/ui/card, data-table`. Xem thêm [consistency-rules](../consistency-rules.md).

## ListRow / CompactCard

- **Variants:** quiz, subject, session, classroom
- **States:** Default; Hover (surface.muted); Focus (toàn row là link); Selected
- **Accessibility:** Một link chính/row; metadata small text.subtle
- **Tokens:** `card`

## DataTable

- **Variants:** table ≥768 · list mode <768
- **States:** Loading (skeleton rows); Empty; Error; Sorted (`aria-sort`); Row hover; Paginated
- **Accessibility:** Header `scope=col`; không ẩn cột hành động (I-04)
- **Tokens:** `card, typography.small`

## StatusBadge

- **Variants:** neutral · brand · success · danger · attention
- **States:** Static
- **Accessibility:** Có chữ, không chỉ chấm màu
- **Tokens:** `badge.status`

## KPI / StatTile

- **Variants:** value + label + so sánh
- **States:** Default; Loading; No data ('—' + giải thích)
- **Accessibility:** Chỉ dùng khi có so sánh hoặc hành động; số mono
- **Tokens:** `typography.numeric`

## MasteryHeatmap

- **Variants:** 5 bậc tuần tự cyan
- **States:** Cell default; Hover/focus (tooltip giá trị); No data (pattern gạch)
- **Accessibility:** Mỗi cell có nhãn text (%), bảng thay thế cho screen reader
- **Tokens:** `brand.*`
