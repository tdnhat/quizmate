# Design patterns

Mỗi pattern: nguồn, sản phẩm, pattern, vấn đề giải quyết, vì sao hiệu quả, trade-off, khả năng áp dụng, cách điều chỉnh cho QuizMate.

## P-01 Join bằng PIN + QR + link trong lobby

- **Nguồn:** [Kahoot support](https://support.kahoot.com/hc/en-us/articles/360000109048) · **Sản phẩm:** Kahoot!
- **Vấn đề:** Người chơi vào phòng nhanh từ thiết bị khác nhau.
- **Vì sao:** Ba kênh vào phù hợp projector (PIN), điện thoại (QR), từ xa (link).
- **Trade-off:** Lobby phải đọc được từ xa → chữ rất lớn.
- **Áp dụng:** Cao. QuizMate đã có code + QR ở host lobby (R32).
- **Điều chỉnh:** JoinTicket mono uppercase, 2 cột (code+QR | participants), Start enabled khi ≥1 người (giữ logic hiện có; chỉ đổi trình bày).

## P-02 Report theo câu, đánh dấu câu khó

- **Nguồn:** [Kahoot blog 2020](https://kahoot.com/blog/2020/05/06/analytics-new-free-kahoot-reports-formative-assessment/) · **Sản phẩm:** Kahoot!
- **Vấn đề:** Giáo viên cần biết dạy lại phần nào.
- **Vì sao:** Chuyển dữ liệu thành hành động.
- **Trade-off:** Cần dữ liệu theo câu từ API.
- **Áp dụng:** Cao: API report đã trả correctCount/incorrectCount/unansweredCount theo câu (đã kiểm tra `quiz-session.response.ts`).
- **Điều chỉnh:** Bảng câu hỏi sắp theo tỉ lệ đúng tăng dần; nhãn "Needs review" khi thấp. Ngưỡng mặc định 35% (Q7 đã duyệt).

## P-03 Học lại câu sai

- **Nguồn:** [Quizlet help](https://help.quizlet.com/hc/en-au/articles/360030841732-Studying-on-Quizlet) · **Sản phẩm:** Quizlet
- **Vấn đề:** Kết quả là ngõ cụt.
- **Vì sao:** Vòng lặp sửa sai ngắn tăng ghi nhớ.
- **Trade-off:** Behavior mới, ảnh hưởng chấm điểm/lưu kết quả.
- **Áp dụng:** PO duyệt Q1: retry câu sai, lưu thành result mới (BE-01, M5-07). Vẫn giữ link "Review mistakes" tới R14.

## P-04 Answer streak / phản hồi khích lệ có căn cứ

- **Nguồn:** [Quizlet Answer Streaks](https://help.quizlet.com/hc/en-au/articles/40011154960653-Studying-with-Answer-Streaks), [ustwo — Brilliant](https://ustwo.com/work/brilliant)
- **Vấn đề:** Động lực khi tự học.
- **Trade-off:** Dễ trượt sang gamification nặng.
- **Áp dụng:** **Avoid** cho giai đoạn này (feature mới). Chỉ áp dụng giọng copy cụ thể.

## P-05 Đánh giá mức nhớ bằng phím 1–4

- **Nguồn:** [Anki manual](https://docs.ankiweb.net/studying.html) · **Sản phẩm:** Anki
- **Vấn đề:** Thao tác nhanh bằng bàn phím.
- **Áp dụng:** Adapt: QuizMate dùng phím A–D / 1–4 để chọn đáp án, ←/→ chuyển câu, F flag (đã có trong prototype). Không thêm tự đánh giá mức nhớ.

## P-06 Tab chính tối giản trên mobile

- **Nguồn:** [Duolingo blog](https://blog.duolingo.com/core-tabs-redesign) · **Sản phẩm:** Duolingo
- **Vấn đề:** Drawer ẩn tác vụ chính (I-21).
- **Trade-off:** QuizMate có 4 vai trò → bottom nav phải theo persona.
- **Áp dụng:** Adapt: bottom nav ≤5 mục theo vai trò + "More" (PO duyệt Q3).

## P-07 Giảm nhiễu, tăng hierarchy cho app dày dữ liệu

- **Nguồn:** [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)
- **Vấn đề:** Rail 13 mục phẳng, header nhiều hành động (I-20, I-33).
- **Áp dụng:** Adopt: nhóm nav, giảm màu, 1 primary action.

## P-08 Tonal roles container/on-container

- **Nguồn:** [Material 3 color (Android)](https://developer.android.com/design/ui/mobile/guides/styles/color)
- **Áp dụng:** Adapt: cặp `brand.subtle` / `brand.onSubtle`, `success.subtle` / text green.800.

## P-09 Đặt tên token theo vai trò

- **Nguồn:** [Atlassian design tokens](https://atlassian.design/foundations/tokens/design-tokens/)
- **Áp dụng:** Adopt: `background.*`, `text.*`, `border.*` trong [design-tokens.json](../05-design-system/design-tokens.json).

## P-10 Target size & focus not obscured

- **Nguồn:** [W3C — What's new in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/), [WebAIM WCAG 2.2](https://webaim.org/standards/wcag/wcag22)
- **Áp dụng:** Adopt: 2.5.8 (24×24), 2.4.11 (sticky bar không che focus, sửa I-13).

## P-11 Font thiết kế cho tiếng Việt

- **Nguồn:** [Be Vietnam Pro — Google Fonts](https://fonts.google.com/specimen/Be+Vietnam+Pro)
- **Áp dụng:** Adopt (PO đã duyệt Q5, 2026-12-13).
