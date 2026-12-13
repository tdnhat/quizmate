# 3 design directions

Cả ba áp dụng trên **cùng 4 màn**: Home (R08), làm bài (R29), tạo quiz (R27/R28), kết quả (R31).

- Canvas Claude Design (private, chủ sở hữu chia sẻ khi cần): <https://claude.ai/artifact/Jf2HrDTmfuCS52TgxzL7tC> — 5 artboard: Direction A, B, C, Take quiz mobile (interactive), Results mobile.
- Bản export độc lập trong repo: [direction-a.html](moodboards/direction-a.html), [direction-b.html](moodboards/direction-b.html), [direction-c.html](moodboards/direction-c.html).

> Mockup dùng UI copy tiếng Anh như sản phẩm hiện tại; nội dung quiz tiếng Việt. Nút "Retry the 1 you missed" là behavior mới, **PO đã duyệt** (Q1: lưu thành result mới, cần BE-01).

## A — "Ô li" (khuyến nghị)

| Mục | Nội dung |
| --- | --- |
| Concept | Vở ô li số: kẻ lưới, lề, mực trên giấy |
| Màu | ink `#10262E`, paper `#FBFCFB`, brand giữ `#007595`/`#00D3F2`, attention `#C2410C` |
| Typography | Be Vietnam Pro + JetBrains Mono |
| Hình khối | Radius 4–6px, border 1px, không shadow nghỉ |
| Dấu ấn | Texture ô li ở results band, join ticket, empty, landing, 404 |
| Home | "Next up" (assignment/session), "Continue" (bài dở), lối tắt join code dạng ticket |
| Làm bài | Focus layout, segmented progress, phím A–D, action bar dưới |
| Tạo quiz | 3 cột: outline câu hỏi · editor · settings; autosave indicator |
| Kết quả | Band ô li + điểm display + danh sách sai trước |
| Điểm mạnh | Gắn văn hoá học Việt, mở rộng tốt cho admin/data-dense, rủi ro a11y thấp |
| Điểm yếu | Ít "vui" cho học sinh nhỏ; texture phải tiết chế |

## B — "Signal"

| Mục | Nội dung |
| --- | --- |
| Concept | Bảng điểm sân vận động / tín hiệu: nền teal đậm, số lớn |
| Màu | `#041E25` nền, cyan, vàng `#FACC15` cho timer |
| Typography | Lexend (hỗ trợ tiếng Việt), numerals lớn |
| Hình khối | Radius 12–16px, khối lớn |
| Điểm mạnh | Rất mạnh cho live session/projector, năng lượng cao |
| Điểm yếu | Dark-first khó cho form/admin dài; vàng trên nền sáng khó đạt AA; dễ thành "game show" chung chung |

## C — "Tactile tiles"

| Mục | Nội dung |
| --- | --- |
| Concept | Thẻ giấy xếp chồng, cảm giác chạm |
| Màu | Giấy ấm `#FFF8EC`, màu khối mạnh |
| Typography | Space Grotesk (**không hỗ trợ đầy đủ tiếng Việt**: điểm trừ lớn) |
| Hình khối | Bóng offset cứng 3px, viền đậm |
| Điểm mạnh | Thân thiện, vui cho học sinh |
| Điểm yếu | Font phải đổi; bóng cứng gây nhiễu ở bảng dày; khó scale cho admin |

Chấm điểm: [decision-matrix.md](decision-matrix.md). Kết luận: [selected-direction.md](selected-direction.md).
