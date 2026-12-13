# Visual audit

Nguồn: ảnh chụp trong [01-discovery/screenshots](../01-discovery/screenshots/) và computed style trên production (dark theme).

## Hiện trạng foundation

| Khía cạnh | Quan sát | Đánh giá |
| --- | --- | --- |
| Màu | Brand cyan-400 trên nền tối; card có dải màu xanh dương trang trí không thuộc brand; landing nền `#0F2D3A` riêng | Màu dùng trang trí nhiều hơn mang nghĩa (I-31, I-27) |
| Typography | Inter Variable, body 16px, H1 24/700; wordmark uppercase "QUIZMATE" brand nhạt | Ổn về cỡ; wordmark tương phản thấp (I-30) |
| Hình khối | Radius 10px (0.625rem) chung; pill nhiều | Mềm, ít cá tính |
| Mật độ | Card lớn ít nội dung (Leaderboard/Reviews ở quiz detail; KPI report) | Lãng phí không gian (I-24, I-15) |
| Icon | lucide, nhưng trùng nghĩa trên nav | I-20 |
| Minh hoạ | Tên lửa/phi hành gia ở 404; còn lại icon trong card | Lệch phong cách (I-25) |
| Hierarchy | Header nhiều hành động cùng trọng lượng | I-24, I-33 |

## Theo màn đại diện

| Màn | Ảnh | Nhận xét |
| --- | --- | --- |
| Home | [R08](../01-discovery/screenshots/desktop/R08-home.jpg) | 6 thẻ "Mathematics" giống nhau; không có điểm nhấn hành động |
| Take quiz | [R29 q1](../01-discovery/screenshots/desktop/R29-take-q1.jpg) | Câu hỏi nhỏ so với chrome xung quanh |
| Results | [R31](../01-discovery/screenshots/desktop/R31-quiz-results.jpg) | Cúp + pill "Not passed" đè nhau; điểm luôn màu brand |
| Studio | [R28 sticky](../01-discovery/screenshots/desktop/R28-studio-edit-sticky-overlap.jpg) | Thanh hành động đè input |
| Admin curriculum | [R36 tablet](../01-discovery/screenshots/tablet/R36-admin-curriculum.jpg) | Cột bị cắt; chấm màu không chú thích (I-28) |
| 404 | [R39](../01-discovery/screenshots/desktop/R39-not-found.jpg) | Minh hoạ lệch hệ |

## Kết luận

UI sạch và dùng được, nhưng thiếu bản sắc và quy tắc dùng màu/hành động. Redesign tập trung vào: quy tắc (consistency rules), font, hình khối, và vài khoảnh khắc có dấu ấn, không phải thay toàn bộ cấu trúc.
