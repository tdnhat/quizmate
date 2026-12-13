# Reference matrix: Adopt / Adapt / Avoid

| ID | Pattern | Nguồn | Quyết định | Route áp dụng | Lý do |
| --- | --- | --- | --- | --- | --- |
| P-01 | Lobby PIN + QR + link | Kahoot | **Adopt** | R02, R03, R32 | Đã có dữ liệu, chỉ đổi trình bày |
| P-02 | Report câu khó | Kahoot | **Adapt** | R37 | API đã có dữ liệu; ngưỡng 35% |
| P-03 | Học lại câu sai | Quizlet | **Adapt** (PO duyệt Q1) | R31, R14, R16 | Lưu thành result mới; cần BE-01 |
| P-04 | Answer streak | Quizlet, Brilliant | **Avoid** | — | Feature ngoài phạm vi |
| P-05 | Phím tắt 1–4 | Anki | **Adapt** | R29, R20 | Chọn đáp án, không tự đánh giá |
| P-06 | Bottom tab mobile | Duolingo | **Adapt** | R00 | Theo persona |
| P-07 | Giảm nhiễu, hierarchy | Linear | **Adopt** | Toàn bộ | — |
| P-08 | Tonal container roles | Material 3 | **Adapt** | Tokens | — |
| P-09 | Token naming theo vai trò | Atlassian | **Adopt** | Tokens | — |
| P-10 | WCAG 2.2 target & focus | W3C, WebAIM | **Adopt** | Toàn bộ | Bắt buộc |
| P-11 | Font tiếng Việt | Be Vietnam Pro | **Adopt** (PO duyệt Q5) | Toàn bộ | — |
| — | Gamification (điểm, huy hiệu, streak mascot) | Duolingo (tái dựng không chính thức) | **Avoid** | — | Ngoài phạm vi, nguồn tin cậy thấp |
| — | Projector "game show" toàn app | Kahoot | **Avoid** | Chỉ mượn cho chế độ present | Không hợp admin/form |

Chi tiết từng pattern: [design-patterns.md](design-patterns.md). Thư mục [references/](references/) để trống có chủ đích: không lưu ảnh chụp sản phẩm đối thủ (bản quyền, và không chụp được trong phiên này).
