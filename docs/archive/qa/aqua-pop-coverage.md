# Aqua Pop · Ma trận nghiệm thu theo route

**Lịch sử.** Ma trận gốc của [kế hoạch triển khai](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/aqua-pop-rollout.md). Đối chiếu [kết quả P12](frontend.md) trước khi diễn giải các ô trống. Mỗi ô trống là việc cần nghiệm thu sau thay đổi. Cột ảnh đếm các lần chụp trước thay đổi trong báo cáo Real theo URL cuối, bao gồm nhiều vai trò và trạng thái trùng. Số 0 không khẳng định màn bị lỗi. Đường dẫn file tính từ `frontend/src`. P01–P03 áp dụng cho mọi dòng. Mỗi dòng còn phải qua P12.

| ID | Phase | Route | File vào màn | Ảnh thật | Ca riêng cần kiểm tra |
|---|---|---|---|---:|---|
| R01 | P04 | `/` | `features/landing/containers/landing.container.tsx` | 3 | ☐ Hero nền mực, menu ngôn ngữ, mã phòng, thử đúng/sai, CTA, footer |
| R02 | P06 | `/quizzes/:quizId/take` | `features/quizzes/containers/take-quiz.container.tsx` | 11 | ☐ Đếm giờ và không giới hạn, đánh dấu, đổi câu, thoát, nộp, khôi phục |
| R03 | P06 | `/assignments/:assignmentId/take` | `features/assignments/containers/assignment-take.container.tsx` | 2 | ☐ Giới hạn lượt, hạn nộp, luyện tập và thi, lỗi gửi lại |
| R04 | P11 | `/arcade/sessions/:sessionId` | `features/arcade/containers/arcade-session.container.tsx` | 0 | ☐ Mở thử thách, khóa, gợi ý, bỏ dở, tiếp tục, phản hồi từng loại |
| R05 | P11 | `/arcade/treasure-island` | `features/arcade/pages/treasure.page.tsx` | 2 | ☐ Màn hình đầu, bản đồ, HUD, thắng/thua, thoại chọn bản lưu, lỗi mạng |
| R06 | P09 | `/quizzes/:quizId/host` | `features/quiz-sessions/containers/start-host-session.container.tsx` | 0 | ☐ Mở phòng một lần, chờ tạo, quyền host, lỗi tạo và thử lại |
| R07 | P09 | `/quiz-sessions/:sessionId/host` | `features/quiz-sessions/containers/host-session.container.tsx` | 7 | ☐ QR và copy, phòng trống, người vào/rời, mở câu, chốt, kết thúc, hủy |
| R08 | P09 | `/join/:joinCode` | `features/quiz-sessions/containers/join-session.container.tsx` | 1 | ☐ Mã hợp lệ/sai/hết hạn, tên khách, đăng nhập, quay lại |
| R09 | P09 | `/quizzes/participate/:sessionId` | `features/quiz-sessions/containers/participate-session.container.tsx` | 4 | ☐ Phòng chờ, gửi chậm, trả lời, khóa, đồng điểm, vào lại |
| R10 | P04 | `/account/complete-upgrade` | `features/family/containers/complete-upgrade.container.tsx` | 2 | ☐ Thiếu mã, mã hợp lệ, đã dùng, hết hạn, lỗi mật khẩu, thành công |
| R11 | P04 | `/login` | `features/account/containers/login.container.tsx` | 8 | ☐ Identifier, hiện mật khẩu, autofill, sai thông tin, returnUrl |
| R12 | P04 | `/register` | `features/account/containers/register.container.tsx` | 2 | ☐ Tên dài, email sai/trùng, mật khẩu, xác nhận, ngôn ngữ |
| R13 | P05 | `/subjects` | `features/curriculum/containers/subjects-overview.container.tsx` | 3 | ☐ Tìm, khối, môn có/thiếu ảnh, rỗng, phân trang |
| R14 | P05 | `/subjects/:slug` | `features/curriculum/containers/subject-detail.container.tsx` | 4 | ☐ Slug đúng/sai, chủ đề, danh sách ít/nhiều, quay lại |
| R15 | P05 | `/quizzes` | `features/quizzes/containers/quizzes-overview.container.tsx` | 9 | ☐ Bộ lọc, danh mục, bìa, lưu, chưa đăng nhập |
| R16 | P05 | `/quizzes/all` | `features/quizzes/containers/all-quizzes.container.tsx` | 4 | ☐ Sắp xếp, phân trang, xóa bộ lọc, URL và Back |
| R17 | P05 | `/quizzes/:quizId` | `features/quizzes/containers/quiz-detail.container.tsx` | 7 | ☐ Ảnh, metadata, CTA theo quyền, leaderboard, đánh giá, riêng tư |
| R18 | P05 | `/quizzes/by-slug/:slug` | `features/quizzes/containers/quiz-detail.container.tsx` | 2 | ☐ Thông báo liên kết cũ ngừng hỗ trợ, nút tìm bài |
| R19 | P05 | `/quizzes/:quizId/reviews/:reviewId` | `features/reviews/containers/review-detail.container.tsx` | 2 | ☐ Tác giả và người khác, menu, sửa/xóa có xác nhận, link sai |
| R20 | P05 | `/home` | `features/discover/containers/discover.container.tsx` | 13 | ☐ Onboarding theo vai trò, bỏ qua, lớp/môn, gợi ý, tiếp tục |
| R21 | P08 | `/family` | `features/family/containers/family.container.tsx` | 6 | ☐ Mời, tạo con, liên kết, menu từng con, báo cáo, thông báo |
| R22 | P08 | `/learning` | `features/analytics/containers/learning.container.tsx` | 3 | ☐ Điểm, kỹ năng, tiến độ, khoảng ngày, chưa có lịch sử |
| R23 | P08 | `/classrooms/:classroomId/heatmap` | `features/analytics/containers/heatmap.container.tsx` | 3 | ☐ Ô thiếu dữ liệu và điểm 0, chú giải, tooltip, bảng cuộn |
| R24 | P08 | `/assignments` | `features/assignments/containers/assignments.container.tsx` | 6 | ☐ Lọc hạn/trạng thái, bài bị đóng, danh sách trống |
| R25 | P08 | `/assignments/:assignmentId/submissions/:studentId` | `features/assignments/containers/assignment-detail.container.tsx` | 2 | ☐ Học sinh đúng/sai lớp, chọn lần nộp, ẩn đáp án, quay lại |
| R26 | P08 | `/assignments/:assignmentId` | `features/assignments/containers/assignment-detail.container.tsx` | 6 | ☐ Thông tin, hạn, lượt, kết quả, chỉnh sửa theo quyền |
| R27 | P08 | `/classrooms/:classroomId/assignments` | `features/assignments/containers/assignments.container.tsx` | 9 | ☐ Tạo và sửa bài giao, sổ điểm, lọc, chọn nhóm và giờ |
| R28 | P08 | `/classrooms` | `features/classrooms/containers/classrooms.container.tsx` | 16 | ☐ Tham gia, tạo mới, tab giảng dạy và đã tham gia |
| R29 | P08 | `/classrooms/:classroomId` | `features/classrooms/containers/classroom-detail.container.tsx` | 3 | ☐ Danh sách, mã mời, thành viên, nhóm, thao tác hàng, rời lớp |
| R30 | P07 | `/question-bank/:itemId?` | `features/question-bank/containers/question-bank.container.tsx` | 12 | ☐ Tách danh sách và drawer theo ID, nguồn, ma trận, sửa, bỏ thay đổi |
| R31 | P05 | `/library` | `features/library/containers/library.container.tsx` | 10 | ☐ Bài của tôi, đã lưu, kết quả, phiên đã tổ chức, menu và phân trang |
| R32 | P04 | `/settings` | `features/account/containers/settings.container.tsx` | 6 | ☐ Avatar, hồ sơ theo vai trò, mật khẩu, ngôn ngữ, theme, chế độ phát triển |
| R33 | P11 | `/arcade` | `features/arcade/containers/arcade-home.container.tsx` | 2 | ☐ Bật/tắt chế độ phát triển, danh sách trò chơi, bộ lọc, không có chủ đề |
| R34 | P11 | `/arcade/topics/:topicId` | `features/arcade/containers/arcade-topic.container.tsx` | 0 | ☐ Thông tin chủ đề, bắt đầu, không có quyền, hết nội dung |
| R35 | P11 | `/arcade/history` | `features/arcade/containers/arcade-history.container.tsx` | 2 | ☐ Lịch sử rỗng và nhiều trang, lọc và mở lại |
| R36 | P11 | `/arcade/sessions/:sessionId/summary` | `features/arcade/containers/arcade-summary.container.tsx` | 0 | ☐ Điểm, giải thích, retry và quay lại danh sách |
| R37 | P07 | `/quizzes/create` | `features/quiz-studio/containers/quiz-studio.container.tsx` | 15 | ☐ Bài trắng, import, thêm loại câu, lưu lần đầu, lỗi xuất bản |
| R38 | P07 | `/quizzes/:id/edit` | `features/quiz-studio/containers/quiz-studio.container.tsx` | 14 | ☐ Bản nháp đã xuất bản, đổi thứ tự, preview, stale, autosave và rời trang |
| R39 | P06 | `/quizzes/:quizId/results/:resultId` | `features/quizzes/containers/quiz-results.container.tsx` | 2 | ☐ Đạt/trượt/không ngưỡng, lịch sử, ẩn đáp án, làm lại |
| R40 | P09 | `/quiz-sessions/:sessionId/report` | `features/quiz-sessions/containers/session-report.container.tsx` | 2 | ☐ Tóm tắt, đúng/sai/chưa trả lời, thanh tỷ lệ, kết quả theo người |
| R41 | P10 | `/admin/quizzes` | `features/quizzes/containers/admin-quizzes.container.tsx` | 4 | ☐ Tìm, lọc, tác vụ hàng, bài riêng tư, mất quyền |
| R42 | P10 | `/admin/results` | `features/quizzes/containers/admin-results.container.tsx` | 6 | ☐ Chọn một/nhiều, chọn trang, sắp xếp, xác nhận hành động |
| R43 | P10 | `/admin/results/:resultId` | `features/quizzes/containers/admin-results.container.tsx` | 2 | ☐ Chi tiết, điểm, dữ liệu thiếu, quay lại đúng trang |
| R44 | P10 | `/admin/curriculum` | `features/curriculum-management/containers/curriculum-management.container.tsx` | 15 | ☐ Chương trình, khối, môn, chủ đề, màu, menu, validation, bật/tắt |
| R45 | P01 | `/__ui` | `app/ui-gallery.page.tsx` | 0 | ☐ Aqua, Feedback, Controls, Lists, Results, Actions, Data và menu hẹp |
| R46 | P11 | `/__arcade` | `features/arcade/pages/treasure.page.tsx` | 0 | ☐ Khởi động, chuyển Classic, toàn màn hình, thoát |
| R47 | P11 | `/__arcade/classic` | `app/router.tsx` | 0 | ☐ Chủ đề, thử thách mẫu, lịch sử và trở lại |
| R48 | P04 | `/forbidden` | `layouts/pages/forbidden.page.tsx` | 2 | ☐ Không đủ quyền, quay lại và về trang chủ |
| R49 | P04 | `/404` | `layouts/pages/not-found.page.tsx` | 2 | ☐ Trang không tồn tại, tiêu đề, focus và điều hướng |
| R50 | P04 | `*` | `layouts/pages/not-found.page.tsx` | 0 | ☐ URL bất kỳ, ký tự dài, không lặp chuyển hướng |

## Cách dùng

- Mỗi dòng kiểm tra thêm cursor trên vùng bấm, chữ và icon con, trạng thái khóa và ngoại lệ nhập/kéo theo P02. R45 ghi 7 tab × 2 theme, đo riêng primary và brand-default theo P01, kiểm tra cả portal.

- R30 phải có hai dòng bằng chứng riêng cho danh sách và chi tiết. R45 tách bảy tab. R06 thường chuyển sang R07 ngay, ghi cả hai URL và số lần tạo phiên.
- R18 có hai URL đã thử cùng hiển thị thông báo liên kết cũ. R49 không thay thế R50. R04, R34, R36 cần chủ đề đã xuất bản và phiên thật. R45–R47 là công cụ phát triển, tách khỏi số liệu nghiệm thu sản phẩm.
- Mỗi ca lưu ID, commit frontend, phiên bản API, vai trò, dữ liệu tiền đề, viewport, theme thực tế, thao tác, kỳ vọng, quan sát, ảnh trước/sau, lỗi và kết quả kiểm tra lại. Đánh dấu đạt, lỗi, bị chặn hoặc không áp dụng kèm lý do. Che token, mã mời còn hiệu lực và dữ liệu cá nhân.
- Khi route, tab hoặc component mới xuất hiện, bổ sung dòng ngay trong phase liên quan. Đối chiếu router, đường dẫn động, menu theo quyền và danh sách route từ KB trước khi đóng P12.
