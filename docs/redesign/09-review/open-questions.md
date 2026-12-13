# Open questions — cần Product Owner quyết định

**Tất cả 13 câu đã có quyết định (2026-12-13).** Các mục dưới đây **thay đổi business behavior hoặc phạm vi**, nên tách riêng theo yêu cầu. Không implement trước khi PO duyệt.

> Q1 và Q10 đã duyệt kèm **thay đổi backend/API**: vượt phạm vi frontend-only ban đầu của redesign. Khi implement phải theo skill `quizmate-backend-change` và `quizmate-api-endpoints`, trace frontend callers bằng `python3 tools/kb.py show <operationId>`, và (nếu Q1 cần lưu thêm dữ liệu) skill `quizmate-ef-migration`.

| ID | Câu hỏi | Đề xuất của design | Ảnh hưởng nếu không duyệt | Route |
| --- | --- | --- | --- | --- |
| Q1 | Thêm "Retry the N you missed" (làm lại chỉ câu sai) sau kết quả? | **Đã duyệt** (PO, 2026-12-13): **lưu thành result mới**. Cần backend (BE-01) + frontend (M5-07) | — | R31, R14 |
| Q2 | Home khác nhau theo persona (Next up / Continue / Teaching)? | **Đã duyệt** (PO, 2026-12-13): Home theo vai trò, chỉ dùng dữ liệu API hiện có | — | R08 |
| Q3 | Bottom nav mobile theo persona? | **Đã duyệt** (PO, 2026-12-13): 4 mục theo vai trò + More; đa vai trò ưu tiên Teacher > Parent > Student | — | R00 |
| Q4 | Nhóm rail Learn/Teach/Create/Admin và ẩn mục theo vai trò; host lobby sang Play shell | **Đã duyệt** (PO, 2026-12-13): nhóm + ẩn mục chỉ khi role không có quyền; host lobby R32 sang Play shell (không đổi route/SignalR) | — | R00, R32 |
| Q5 | Đổi font Inter → Be Vietnam Pro + JetBrains Mono (thêm dependency font) | **Đã duyệt** (PO, 2026-12-13) | — | Toàn bộ |
| Q6 | Bỏ nút Refresh thủ công (≥10 trang) | **Đã duyệt** (PO, 2026-12-13): bỏ, dựa vào TanStack Query refetch (focus/sau mutation) + SignalR nơi đã có | — | I-10 |
| Q7 | Session report: thay "Answered every question" bằng tỉ lệ đúng theo câu, ngưỡng "Needs review" | **Đã duyệt** (PO, 2026-12-13): bảng tỉ lệ đúng theo câu ngay trong M7-04. API report đã có `correctCount`/`incorrectCount`/`unansweredCount` mỗi câu nên **không cần backend**. Ngưỡng mặc định 35% (PO có thể đổi) | — | R37 |
| Q8 | Persona lúc đăng ký | **Đã duyệt** (PO, 2026-12-13): giữ checkbox đa vai trò (đúng schema `personas[]` + `defaultPersona`), thêm mô tả mỗi vai trò. Bottom nav mobile theo **`defaultPersona`** (thay thứ tự ưu tiên cố định ở Q3) | — | R09, R26, R00 |
| Q9 | Landing theo direction A? | **Đã duyệt** (PO, 2026-12-13): theo token A, giữ sample session | — | R01 |
| Q10 | Admin result detail hiển thị tên học sinh thay "Student ID n" | **Đã duyệt** (PO, 2026-12-13): **đổi API ngay** để trả display name (BE-02), frontend hiển thị tên (M7-05). Đây là thay đổi response shape | — | R34, R35 |
| Q11 | Wordmark/icon | **Đã duyệt** (PO, 2026-12-13): wordmark "QuizMate" sentence case, màu ink/night.100; **thay compa bằng icon lưới ô li** (cần thiết kế, task M3-05) | — | R00 |
| Q12 | Hosted sessions | **Đã duyệt** (PO, 2026-12-13): nhóm theo quiz; session 0 người ẩn mặc định, filter "Show empty sessions". Frontend-only, không xoá dữ liệu | — | R25 |
| Q13 | Duyệt direction A | **Đã duyệt: A** (PO, 2026-12-13) | — | — |
