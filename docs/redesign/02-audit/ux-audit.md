# UX audit

Phương pháp: heuristic Nielsen (10) + kiểm tra flow trên production, 3 viewport. Mỗi phát hiện trỏ tới issue trong [issue-priority-matrix.md](issue-priority-matrix.md) (34 issue: 10 P1, 16 P2, 8 P3, không P0).

## Theo heuristic

| Heuristic | Phát hiện | Issue | Mức |
| --- | --- | --- | --- |
| H1 Visibility of system status | Shell hiện guest 2–5s khi tải lạnh; "Results are being processed" khi chưa chọn subject; progress làm bài không nhãn | I-01, I-09, I-29 | P1/P2 |
| H2 Match real world | "Answered every question: 0" mâu thuẫn dữ liệu; cúp cho bài trượt | I-15, I-12 | P2 |
| H3 User control & freedom | Play layout không lối thoát; nút Submit đổi chỗ ở câu cuối | I-23, I-29 | P2 |
| H4 Consistency & standards | 3 kiểu tab, header không đồng nhất, empty state 3 kiểu, join code lẫn hoa/thường | I-16, I-17, I-25, I-19 | P2 |
| H5 Error prevention | Delete classroom dạng text đỏ cạnh Archive | I-33 | P2 |
| H6 Recognition over recall | Rail 13 mục phẳng, icon trùng; "Student ID 2" thay tên | I-20, I-11 | P1/P2 |
| H7 Flexibility & efficiency | Không phím tắt làm bài; mobile chỉ drawer | I-21 | P2 |
| H8 Aesthetic & minimalist | Quiz lặp 3 section; KPI ít giá trị; dải màu trang trí; nhãn header dài | I-08, I-15, I-31, I-05 | P1 (I-05) / P2 / P3 |
| H9 Error recovery | Not found hiện cả "Try again" và toast | I-03 | P1 |
| H10 Help | Persona đăng ký không giải thích hệ quả | I-34 | P3 |

## Theo flow

| Flow | Điểm ma sát chính | Đề xuất (spec) |
| --- | --- | --- |
| F01 làm bài | App shell gây xao nhãng (I-02); Submit đổi chỗ (I-29); kết quả không dẫn tới bước tiếp (I-12) | [R29](../06-screen-designs/specifications/R29.md), [R31](../06-screen-designs/specifications/R31.md) |
| F02 host | Start disabled hint nhỏ; mobile Start trên QR (I-23); report metric sai (I-15) | [R32](../06-screen-designs/specifications/R32.md), [R37](../06-screen-designs/specifications/R37.md) |
| F03 join | Nhãn header dài trên mọi trang (I-05) | [R00](../06-screen-designs/specifications/R00.md), [R02](../06-screen-designs/specifications/R02.md) |
| F04 tạo quiz | Sticky bar đè input (I-13); select rỗng không placeholder (I-26); matrix modal hẹp (I-14) | [R28](../06-screen-designs/specifications/R28.md), [R24](../06-screen-designs/specifications/R24.md) |
| F05 lớp học | Breadcrumb thiếu gốc, heatmap như tab (I-18); 5 hành động header (I-33) | [R23](../06-screen-designs/specifications/R23.md), [R17](../06-screen-designs/specifications/R17.md) |
| Home | Không có việc cần làm (I-06) | [R08](../06-screen-designs/specifications/R08.md) |
| Admin | "Your answer" sai ngữ cảnh (I-11); bảng mất cột ở tablet (I-04) | [R35](../06-screen-designs/specifications/R35.md), [R36](../06-screen-designs/specifications/R36.md) |

## Điểm tốt cần giữ

- Take quiz đã có confirm khi còn câu chưa trả lời/flag và leave guard (`useBlocker`).
- Host lobby có cả code và QR.
- Quiz content render markdown + KaTeX.
- Dark theme nhất quán trong app (trừ landing).
