# Colors

> Proposed. Giá trị gốc trong [design-tokens.json](design-tokens.json). Tỷ lệ tương phản tính theo công thức WCAG 2.x relative luminance (script Python trong phiên audit, không phải ước lượng).

## Brand giữ nguyên

Brand hiện tại đọc từ computed style trên production: `--brand: light-dark(cyan-700, cyan-400)`:

| Mode | OKLCH (Tailwind 4) | HEX xấp xỉ |
| --- | --- | --- |
| Light | `oklch(52% .105 223.128)` | `#007595` |
| Dark | `oklch(78.9% .154 211.53)` | `#00D3F2` |

## Palette primitive

| Token | HEX | Vai trò |
| --- | --- | --- |
| ink.900 | `#10262E` | Text chính (light) |
| ink.700 | `#3A535C` | Text phụ |
| ink.500 | `#5A7078` | Text mờ |
| ink.400 | `#7A8F8D` | Viền control |
| ink.200 | `#DDE5E3` | Divider |
| paper.50 / 100 / 150 | `#FBFCFB` / `#F4F7F6` / `#EEF2F1` | Nền, sunken, muted |
| ink.950 | `#0E1A1F` | Nền dark |
| night.900 / 800 | `#152429` / `#1C2F35` | Surface dark |
| night.100 / 300 / 500 / 600 | `#E6EEF0` / `#A3B5BA` / `#859BA1` / `#627E86` | Text & viền dark |
| cyan.50 / 700 / 800 / 900 / 950 | `#E2F0F3` / `#007595` / `#005A73` / `#00475B` / `#062A33` | Brand light |
| cyan.300 / 400 | `#5EC8DD` / `#00D3F2` | Brand dark |
| orange.700 / 400 | `#C2410C` / `#FB923C` | Attention |
| red.50 / 700 / 400 | `#FDECEA` / `#B42318` / `#F87171` | Danger |
| green.50 / 700 / 800 / 400 | `#F0FAF3` / `#147B3B` / `#166534` / `#4ADE80` | Success |

## Bảng tương phản đã tính

### Light (nền `#FBFCFB` nếu không ghi khác)

| Cặp | Tỷ lệ | Dùng cho | Kết quả |
| --- | --- | --- | --- |
| `#10262E` text.default | 15.25 | Body | AA/AAA |
| `#3A535C` text.subtle | 7.94 | Metadata | AA/AAA |
| `#5A7078` text.muted | 5.07 | Caption | AA |
| `#5A7078` trên `#EEF2F1` | 4.62 | Caption trên muted | AA (sát ngưỡng, không giảm thêm) |
| Trắng trên `#007595` | 5.28 | Nút primary | AA |
| `#007595` trên paper | 5.13 | Link, brand text | AA |
| `#005A73` brand.strong | 7.53 | Hover/link | AAA |
| `#00475B` trên `#E2F0F3` | 8.77 | Nav active, option chọn | AAA |
| `#C2410C` attention | 5.04 | Flag, timer | AA |
| `#B42318` danger | 6.39 | Lỗi, sai | AA |
| `#B42318` trên `#FDECEA` | 5.75 | Lỗi inline | AA |
| `#147B3B` success trên paper | 5.20 | Đúng | AA |
| `#147B3B` trên trắng | 5.35 | Đúng trên card | AA |
| `#166534` trên `#F0FAF3` | 6.68 | Text trong nền success | AA |
| `#7A8F8D` border.control | 3.32 | Viền input (non-text 3:1) | Đạt 1.4.11 |
| ~~`#9FB2B0`~~ | 2.16 | Viền input dự kiến ban đầu | **Trượt**, đã thay bằng `#7A8F8D` |

> Mockup và prototype đã được cập nhật sang `#7A8F8D`. Implementation dùng token `border.control`.

### Dark (nền `#0E1A1F`)

| Cặp | Tỷ lệ | Kết quả |
| --- | --- | --- |
| `#E6EEF0` text.default | 15.05 | AAA |
| `#A3B5BA` text.subtle | 8.33 | AAA |
| `#859BA1` text.muted | 6.07 | AA |
| `#00D3F2` brand | 9.78 | AAA |
| `#062A33` trên `#00D3F2` (nút primary) | 8.36 | AAA |
| `#5EC8DD` brand.strong | 9.09 | AAA |
| `#F87171` danger | 6.40 | AA |
| `#4ADE80` success | 10.16 | AAA |
| `#FB923C` attention | 7.82 | AAA |
| `#627E86` border.control | 4.09 | Đạt 3:1 |
| `#4F6B76` | 3.12 | Đạt 3:1, sát ngưỡng (không dùng) |
| Trắng trên `#00D3F2` | 1.81 | **Trượt**: cấm |
| `#007595` trên nền dark | 3.35 | **Trượt cho text**: không dùng brand light trong dark |

## Quy tắc sử dụng

1. Brand chỉ cho: primary action, focus, trạng thái chọn, link. Không tô nền section lớn bằng brand.
2. Success/danger chỉ cho đúng/sai, pass/fail, kết quả validation. Nút "Delete" ngoài dialog dùng ghost + text danger trong overflow menu.
3. Attention (cam) cho flag review, đồng hồ sắp hết, cảnh báo không phá huỷ.
4. Không truyền nghĩa chỉ bằng màu (WCAG 1.4.1): kèm icon/nhãn.
5. Data viz (heatmap mastery): thang 5 bậc tuần tự trên hue cyan + nhãn số; không dùng đỏ-xanh lá đối lập cho mastery (mù màu đỏ-lục).
6. Grid texture `grid.line` chỉ ở các bề mặt liệt kê trong [consistency-rules.md](consistency-rules.md).

## Chưa xác minh

- Light theme production **chưa được xác minh** (tài khoản audit chỉ ở dark; ép `data-theme` cho render lẫn). Bảng light ở trên là cho palette đề xuất, không phải hiện trạng.
