# Inputs

Nguồn hiện tại: `ui-sdk + Radix fallback`. Xem thêm [consistency-rules](../consistency-rules.md).

## TextField / Textarea

- **Variants:** md 40px; với label trên, hint dưới
- **States:** Default (border.control); Hover; Focus (2px focus.ring); Filled; Disabled; Read-only; Error (danger border + message `aria-describedby`)
- **Accessibility:** Label luôn hiển thị (không chỉ placeholder); lỗi bằng chữ + icon
- **Tokens:** `input`

## Select / Combobox

- **Variants:** single; có placeholder bắt buộc
- **States:** Empty-placeholder; Open; Option hover/selected; Disabled; Error
- **Accessibility:** Placeholder ví dụ 'Choose curriculum' (I-26)
- **Tokens:** `input`

## Checkbox / Radio / Switch

- **Variants:** —
- **States:** Unchecked; Checked; Indeterminate (checkbox); Focus; Disabled; Error
- **Accessibility:** Viền ≥3:1 (border.control); vùng bấm gồm cả label
- **Tokens:** `border.control, brand.default`

## JoinCodeForm

- **Variants:** compact (header) · ticket (home/lobby)
- **States:** Empty; Typing (auto-uppercase hiển thị); Invalid (danger + message); Submitting; Not found
- **Accessibility:** `inputmode=text`, `autocomplete=off`, `aria-invalid`; không nhãn câu hỏi dài trong header (I-05)
- **Tokens:** `joinTicket`

## SearchBox, TagInput

- **Variants:** —
- **States:** Default; Focus; Has value (nút clear); Loading kết quả
- **Accessibility:** Clear button có `aria-label`
- **Tokens:** `input`
