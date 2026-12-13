# Reference pages (Direction A)

5 trang HTML mẫu dựng trên token và component spec đã duyệt. Mục đích: cho implementation agent thấy layout, states, responsive (390 / 768 / 1440), light/dark và thao tác bàn phím. **Không phải production code**: app implement lại bằng React + ui-sdk + token trong `theme.css` (M1–M7).

| Trang | Route / template | Thể hiện | Quyết định PO |
| --- | --- | --- | --- |
| [home-student.html](home-student.html) | R08 · T-DASH | Rail nhóm, rail thu gọn ở tablet, bottom nav mobile, join ticket, Due soon, Recent results, Subjects theo grade | Q2, Q3, Q4, Q11 |
| [take-quiz.html](take-quiz.html) | R29 · T-FOCUS | Không rail; segmented progress kiêm question map; flag; Review & submit dialog (đếm câu trống/flag); leave guard; timer chỉ đọc mốc 60s/10s; phím A–D / 1–4, ← →, F | CR-10 |
| [quiz-results.html](quiz-results.html) | R31 · T-RESULT | Trạng thái Not passed (không cúp), vạch pass mark trên bar, câu sai trước, Retry câu sai | Q1 |
| [host-lobby.html](host-lobby.html) | R32 · T-PLAY | Play shell, join code lớn, người chơi xuất hiện realtime (mô phỏng), quy tắc Start ≥1 người, End session có confirm | Q4 |
| [admin-results.html](admin-results.html) | R34 · T-TABLE | Search, segmented filter, bảng chuyển list mode <1024 (bảng >5 cột), tên học sinh, fallback "Student #id" | Q10 |

Dùng chung: [qm.css](qm.css) (token + component, giá trị khớp [design-tokens.json](../../05-design-system/design-tokens.json)), [qm.js](qm.js) (icon sprite, theme toggle, toast).

## Xem

Mở [index.html](index.html). Nên serve qua HTTP (ví dụ `python -m http.server` trong thư mục này) để script chạy đầy đủ; mở trực tiếp bằng file:// trong một số viewer chỉ hiện bản tĩnh. Font tải từ Google Fonts, offline thì dùng font hệ thống.

## Đã kiểm tra (2026-12-13, browser pane)

- 1440, 768, 375: không cuộn ngang. Admin ở 768 ban đầu bị cuộn ngang (753/768 sau sửa) nên thêm `table--wide` và cập nhật CR-07.
- Light và dark.
- Take quiz: chọn bằng phím, chuyển câu, flag, dialog review báo đúng "2 not answered and 1 flagged"; không lỗi console.

Chưa chạy axe hay screen reader.

## Giới hạn

- Logomark lưới + dấu check là concept cho M3-05, chưa phải asset chính thức.
- QR là placeholder; app đã render QR thật.
- Tên và dữ liệu là hư cấu hoặc lấy từ quiz QA dùng trong audit.
- Màn câu hỏi live, quiz studio, classroom chưa có trang mẫu.
