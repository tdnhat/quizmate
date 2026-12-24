# Light Cyan · QUI-97

`00.01` (`stitch_quizmate_learning_platform_ui_ux/00.01_quizmate_h_th_ng_thi_t_k_light_mode.md`) quyết định màu, kiểu chữ, khoảng cách và trạng thái. Dùng các khung Stitch trong `stitch_quizmate_learning_platform_ui_ux/` để đối chiếu bố cục. Hợp đồng backend quyết định dữ liệu và quyền. Chỉ dùng dữ liệu minh họa ở Gallery. Giữ bản dịch sản phẩm.

## Quyết định sau P10

Mọi trang dùng nền ô li. Đăng nhập và đăng ký giữ một cột ở cả ba kích thước, kể cả desktop. Ngoài hai điều chỉnh này, đối chiếu bố cục, thứ tự nội dung, nhãn và hành động với từng khung Stitch tương ứng. Ghi nhận sai khác là lỗi. Không thêm tính năng hoặc số liệu giả để lấp khoảng trống. Nếu thiếu dữ liệu, ghi rõ phần chưa đáp ứng. Giữ nguyên quyền truy cập và trạng thái lỗi cần thiết.

Kiểm tra lần lượt ở 1440, 834 và 390 px. Đo tràn ngang chỉ là một bước, cần xem ảnh cạnh mẫu gốc.

## Kiểm kê ban đầu

Đối chiếu [router](../../frontend/src/app/router.tsx) và [đường dẫn](../../frontend/src/config/app-routes.ts). Một màn có thể dùng nhiều route và một route có thể phục vụ nhiều vai trò. Cần kiểm tra trạng thái và quyền trong từng tính năng trước khi chuyển giao diện.

| Khung | Điểm vào | Trạng thái cần đối chiếu |
| --- | --- | --- |
| 00.02–04 | /__ui trong môi trường dev | Sáu nhóm desktop, bảng rút gọn tablet, thẻ và bảng trượt mobile |
| 01 | /, /login, /register, /account/complete-upgrade, /forbidden, /404 | Khách, tài khoản con, xác thực lỗi, onboarding |
| 02 | /home, /subjects, /subjects/:slug, /quizzes, /quizzes/all, /quizzes/:id, liên kết slug và đánh giá | Học sinh, lọc rỗng, đề bị hạn chế |
| 03 | /quizzes/:id/take, /quizzes/:id/results/:resultId, /learning | Khôi phục bài, nộp lại, quyền xem đáp án, gia sư |
| 04 | /arcade và các phiên | Tạm bỏ qua, giữ cờ tính năng |
| 05 | /library, /settings, /family, /home | Học sinh, phụ huynh, liên kết và hủy liên kết |
| 06 | /home, /classrooms, /classrooms/:id, heatmap, bài tập lớp, /assignments, /submissions | Giáo viên, học sinh, thời hạn, quyền xem bài nộp |
| 07 | /library/host, /quizzes/:id/host, /join/:code, /quizzes/participate/:id, /quiz-sessions/:id/host và report | Chủ phòng, người chơi, mất kết nối và vào lại |
| 08 | /studio, /studio/quizzes/:id, liên kết tạo/sửa cũ, /question-bank/:id? | Chủ đề thi, bản nháp, xung đột, xuất bản, quyền chỉnh sửa |
| 09 | /admin/quizzes, /admin/results, /admin/results/:id, /admin/curriculum | Quản trị viên, từ chối truy cập, danh sách rỗng |

Chưa thấy route độc lập cho ma trận đề và trang tổng quan quản trị trong router. Kiểm tra cách mở trong tính năng trước khi quyết định có cần route mới. Không suy ra API từ ảnh mẫu.

## Đối chiếu Gallery

Mở /__ui ở 1440, 834 và 390 px. Kiểm tra chiều rộng, focus, lọc rỗng, nhập sai, hủy xác nhận. Thanh điều hướng trong Gallery liên kết đến nhóm mẫu thực tế. Hộp thoại mẫu không xóa dữ liệu. Duyệt Gallery trước khi triển khai các màn nghiệp vụ.
