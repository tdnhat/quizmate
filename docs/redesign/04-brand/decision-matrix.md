# Decision matrix

Điểm 1–10 do design đánh giá (định tính, dựa trên audit + mockup; **chưa** có user testing). Điểm có trọng số = điểm × trọng số / 100.

| Tiêu chí | Trọng số | A Ô li | B Signal | C Tactile |
| --- | --- | --- | --- | --- |
| Brand fit (khác biệt, gắn bối cảnh Việt) | 25 | 9 | 7 | 8 |
| Usability (hierarchy, mật độ, form dài) | 25 | 8 | 7 | 7 |
| Learning effectiveness (tập trung, phản hồi) | 15 | 8 | 8 | 7 |
| Scalability (41 route, admin, data) | 15 | 9 | 6 | 6 |
| Accessibility (contrast, font VN) | 10 | 9 | 7 | 7 |
| Feasibility (ui-sdk, Tailwind 4, token hiện có) | 10 | 8 | 6 | 7 |
| **Tổng có trọng số** | 100 | **8.50** | **6.90** | **7.10** |

## Lý do chính

- A thắng ở Scalability và Feasibility: giữ brand hue, chủ yếu đổi token + font + quy tắc, áp được cho cả admin.
- B mạnh cho live/projector: **mượn** cách hiển thị số lớn của B cho màn host live/leaderboard trong A (ghi trong [selected-direction.md](selected-direction.md)).
- C bị trừ vì Space Grotesk thiếu glyph tiếng Việt và bóng cứng không hợp bảng dày.

## Độ nhạy

Nếu tăng Learning lên 25 và giảm Scalability xuống 5, A vẫn dẫn (A 8.40, B 7.10, C 7.20). Kết luận không phụ thuộc mạnh vào trọng số.

**Trạng thái: PO đã duyệt direction A (2026-12-13).**
