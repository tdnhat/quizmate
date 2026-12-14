# PR 6 · Nghiệm thu local ngày 14/12/2026

**Đạt một phần trên local.** [Checklist PR 6](ux-completion-plan.md#pr-6--nghiệm-thu-trước-phát-hành) tách các ca đã kiểm tra và các ca còn mở.

Nhánh `base`, commit `4e570090`, Docker Compose trên localhost, agent-browser 0.42.0. Web dùng `node:20-alpine` (fb4cd12c85ee), API dùng `mcr.microsoft.com/dotnet/sdk:8.0` (1b955f179b02). Hai container mount mã nguồn. Build lại API không dùng cache sau lỗi CS1061, 0 lỗi và 0 cảnh báo biên dịch. Health ready trả 200. Chưa xác minh CI hoặc Azure.

## Bằng chứng

Gói tạm `/tmp/qm-pr6-4e570090.zip` trên máy chạy QA có index.html, matrix.log, 169 ảnh PNG và selection.csv. Gói này nằm ngoài Git. Bằng chứng thuộc môi trường local, không lưu thông tin đăng nhập. Ảnh ma trận chụp trước khi tạo dữ liệu. Các ảnh retake-fixed và results-size100 chụp sau sửa lỗi thông báo trong PR 6.

- Admin mở /library, /admin/results, /admin/quizzes, /question-bank, /settings, /classrooms, /assignments, /subjects, /quizzes/all, /learning, /family và /admin/curriculum.
- Mỗi trang chụp sáng và tối ở 320×700, 390×844, 768×1024, 1024×768, 1280×633 và 1440×900. 144/144 mẫu có h1, không tràn chiều ngang tài liệu, không có alert trong main tại thời điểm đo. Đây là phép đo DOM, chưa duyệt trực quan từng ảnh.
- Giáo viên tạo quiz riêng tư #1 “PR6 QA 4e570090 - Fractions”, một câu hỏi, môn Mathematics Grade 1 US-K12. Giữ quiz và 23 lượt Solo local để kiểm tra lại. Đã khôi phục tên hiển thị giáo viên và bỏ thay đổi Bio.

| Vai trò và route | Quan sát | Bằng chứng |
| --- | --- | --- |
| Teacher · /quizzes/create | Hai đáp án 2/4 tạo lỗi. Chọn lỗi đưa focus đến studio-q0-a1. Sửa thành 1/4, chọn môn, mở Preview rồi xác nhận Publish. | studio-duplicates, studio-preview, publish-confirm |
| Teacher · /quizzes/1/edit | Rời ngay sau sửa hoặc trong Saving draft khi offline có cảnh báo. Escape giữ nội dung. Online trở lại tự lưu. | studio-leave, offline, saving-leave |
| Teacher · /quizzes/1/edit | Hai tab sửa cùng phiên bản. Tab cũ báo xung đột, giữ nội dung và chặn rời. Reload draft lấy bản B. Discard trả về Fractions, Public quiz vẫn tắt. | studio-conflict, studio-discard |
| Teacher · /settings | Sửa Display name và Bio, lưu tên, Home vẫn hỏi rời khi Bio còn thay đổi. | settings-one-saved |
| Teacher · /library | Tìm PR6, Edit, breadcrumb trả về search=PR6 và focus menu quiz. Bỏ lưu, Undo rồi tải lại vẫn thấy quiz. | library-return, undo |
| Admin · /admin/quizzes | Breadcrumb từ Studio khôi phục search=PR6 và focus tiêu đề quiz. | manage-return |
| Admin · /admin/results | Lọc Solo và Passed, sắp điểm giảm dần. Với 21 lượt cùng điểm, #2 → #1 sang trang 2 và quay lại đúng #2. Đổi trang hoặc nguồn xóa chọn. CSV đúng #7 và #6. | boundary-next, selection.csv, admin-selected |
| Admin · /admin/results | Card ở 320 và 768, bảng ở 1024. Hover sidebar thu gọn hiện Question bank. | admin-mobile, cards768, table1024, sidebar |
| Teacher · /quizzes/1/take | 390×844, làm lại ngay sau khi nộp gặp toast che Review & submit. Bỏ toast thành công vì đã chuyển đến kết quả, giữ xử lý lỗi tại form. Nộp lại liên tiếp thành công #22 và #23. | teacher-result, retake-fixed |

## Còn mở

- Sau Previous trong drawer, một lần Escape đầu chưa đóng. Escape tiếp theo đóng và focus #2. Cần kiểm tra tương tác với tooltip và Back.
- Question bank không có câu hỏi kể cả All accessible questions (bank-accessible). Cần fixture hai trang cùng môn để kiểm tra chọn, nhập, hủy và retry.
- pageSize=100 mới trả 23 lượt (results-size100). Chưa đủ mẫu để kết luận dung lượng, thời gian tải hay thay đổi DTO.
- Còn kiểm tra lỗi lưu độc lập với mất mạng, publish nền, sửa khi publish, bài đã giao, trang Draft cuối, zoom 200%, cảm ứng và Tab toàn luồng. Chưa chạy bộ test tự động hoặc build production frontend.
