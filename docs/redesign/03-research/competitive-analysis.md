# Competitive analysis

## Phương pháp & giới hạn

- Nguồn: WebSearch (help center, blog chính thức, báo chí edtech) trong phiên audit 2026-12-13. **Không** đăng nhập hay chụp màn hình sản phẩm đối thủ; nhận định UI dựa trên tài liệu công khai.
- Độ tin cậy: **Cao** = tài liệu chính thức của hãng; **Trung bình** = báo chí/đơn vị thứ ba; **Thấp** = tái dựng không chính thức.
- Không có nguồn nào bị bịa. URL dưới đây xuất hiện trong kết quả tìm kiếm thật; nội dung tóm tắt từ snippet/trang kết quả, nên cần mở lại để trích dẫn chính xác trước khi dùng cho quyết định lớn.

## Đối thủ & sản phẩm tham chiếu

| Sản phẩm | Liên quan tới QuizMate | Quan sát chính | Nguồn | Tin cậy |
| --- | --- | --- | --- | --- |
| Kahoot! | Live session, join PIN, report | Người chơi vào bằng game PIN / QR / link từ lobby; report sau game có phân tích theo câu, đánh dấu câu "khó" khi tỉ lệ đúng thấp (ngưỡng ~35% theo tài liệu report) | [support.kahoot.com](https://support.kahoot.com/hc/en-us/articles/360000109048), [Kahoot blog: reports for formative assessment](https://kahoot.com/blog/2020/05/06/analytics-new-free-kahoot-reports-formative-assessment/) | Cao |
| Quizlet | Học cá nhân, ôn lỗi sai | Learn/Write modes; Answer Streaks; học lại thuật ngữ trả lời sai | [Studying on Quizlet](https://help.quizlet.com/hc/en-au/articles/360030841732-Studying-on-Quizlet), [Answer Streaks](https://help.quizlet.com/hc/en-au/articles/40011154960653-Studying-with-Answer-Streaks) | Cao |
| Wayground (trước là Quizizz) | Quiz tự học + lớp, AI | Đổi tên từ Quizizz tháng 6/2025, mở rộng tính năng AI cho giáo viên | [THE Journal 2025-06-24](https://thejournal.com/articles/2025/06/24/quizizz-rebrands-as-wayground-announces-new-ai-features.aspx), [Wayground help](https://help.wayground.com/support/solutions/articles/158000403867-quizizz-is-now-wayground-what-s-changing-and-what-s-not) | Cao |
| Brilliant | Phản hồi học tập, UI tương tác | Case study ustwo về hệ thống feedback component và giọng điệu khích lệ | [ustwo — Brilliant](https://ustwo.com/work/brilliant) | Trung bình (agency) |
| Anki | Ôn tập ngắt quãng | 4 nút Again/Hard/Good/Easy, phím 1–4 | [Anki manual — Studying](https://docs.ankiweb.net/studying.html) | Cao |
| Duolingo | Điều hướng mobile, gamification | Blog chính thức về thiết kế lại tab chính; các "design system Duolingo" khác là tái dựng không chính thức | [Duolingo blog — core tabs redesign](https://blog.duolingo.com/core-tabs-redesign), (không chính thức: opendesigner.io, shadcn.io) | Cao cho blog; **Thấp** cho tái dựng |
| Linear | Mật độ, hierarchy cho app dày dữ liệu | Thiết kế lại 2024: giảm nhiễu màu, tăng hierarchy, sidebar gọn | [How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui) | Cao |

## So sánh với QuizMate (hiện trạng)

| Năng lực | QuizMate | Kahoot | Quizlet | Wayground |
| --- | --- | --- | --- | --- |
| Join bằng code | Có (global header, I-05) | PIN + QR + link | — | Có |
| Lobby host | Có, Start disabled hint nhỏ (I-23) | Lobby chuyên dụng, projector-first | — | Có |
| Ôn lỗi sai | Mistake notebook (chưa có empty state, I-09) | Report theo câu | Học lại câu sai | Có |
| Report giáo viên | Session report (metric sai, I-15), heatmap | Phân tích câu khó | — | Có |
| Làm bài tập trung | Vẫn giữ app shell (I-02) | Màn riêng | Màn riêng | Màn riêng |
| Tiếng Việt | Nội dung VN, UI tiếng Anh | Đa ngôn ngữ | Đa ngôn ngữ | Đa ngôn ngữ |

## Khoảng trống cơ hội

1. Tập trung khi làm bài: mọi đối thủ tách màn làm bài khỏi điều hướng → QuizMate nên làm (CR-10, M5-01).
2. Câu "khó" trong report: dùng tỉ lệ đúng theo câu thay KPI "Answered every question" (I-15) → đề xuất, cần PO (Q7).
3. Học lại câu sai ngay sau kết quả: pattern của Quizlet → "Retry the one you missed" là **behavior mới**, PO duyệt (Q1).
4. Bản sắc Việt: không đối thủ nào khai thác → direction A.
