# Milestones

**M9 đang nghiệm thu** (2026-12-13). M9-01 đã có [120 ảnh đối chiếu](../08-testing/visual-regression.md). M9-02 đã ghi [56 kết quả RT](../08-testing/redesign-test-cases.md), gồm 34 đạt, 16 một phần và 6 bị chặn. Còn kiểm tra thủ công, tích hợp và xử lý đường dẫn quiz theo slug đã ngừng phục vụ.

**M8-01 và M8-02 đã triển khai, chờ nghiệm thu thủ công** (2026-12-13). Đã cập nhật bảng trên màn hình nhỏ, vùng cuộn, focus, nhãn trợ năng, trạng thái lỗi và độ tương phản. Playwright và axe trên localhost đã kiểm tra 40 route ở 390, 768 và 1440 px. Nhiều route dùng trạng thái lỗi do giả lập API. Đã kiểm tra riêng quiz, heatmap và Gradebook có dữ liệu mẫu. Xem [phạm vi kiểm tra và phần còn lại](../../../frontend/VERIFICATION.md) trước khi chốt baseline M9.

**M4-01 và M4-02 đã triển khai, chờ nghiệm thu** (2026-12-13). Landing bố trí vùng nhập mã ngay dưới tiêu đề trên điện thoại, tự chuyển đến trang tham gia khi dán mã hợp lệ. Phần giới thiệu dùng câu hỏi tương tác, tìm kiếm quiz và ví dụ bản nháp. Đăng ký giải thích từng vai trò, giữ lựa chọn đa vai trò và vai trò mặc định theo Q8. Các form đăng nhập, đăng ký và nâng cấp tài khoản hỗ trợ hiện hoặc ẩn mật khẩu. Chờ kiểm tra RT-R01, R04, R05, R09 và RT-F05 trong [VERIFICATION.md](../../../frontend/VERIFICATION.md). Mốc tiếp theo là M8.

**M7-01 đến M7-05 và BE-02 đã triển khai, chờ nghiệm thu** (2026-12-13). Các trang lớp học dùng chung thanh điều hướng. My learning và heatmap phân biệt điểm 0 với chưa có dữ liệu. My assignments nhóm theo hạn trong từng trang. Đã cập nhật Family, Settings, bảng Admin và báo cáo phiên chơi theo Q7. Theo Q10, API trả thêm `studentDisplayName` cho Admin ở danh sách toàn hệ thống và chi tiết kết quả. Không cần migration cho BE-02. Chờ kiểm tra RT-F05, RT-F06 và các màn liên quan trong [VERIFICATION.md](../../../frontend/VERIFICATION.md). Mốc tiếp theo là M4.

**M6-01 đến M6-03 đã triển khai, chờ nghiệm thu** (2026-12-13). Studio tách danh sách câu hỏi, vùng soạn thảo và cài đặt. Thanh lưu và xuất bản có vùng riêng. Bản nháp hợp lệ tự lưu sau 2 giây ngừng nhập. Question bank nhớ môn học và hiển thị số câu khớp mỗi quy tắc. Library nhóm phiên chơi theo quiz trước khi phân trang. Chờ kiểm tra RT-F04, R24, R25, R27 và R28 trước khi đóng I-13 và I-14. Mốc tiếp theo là M7.

**M5-01 đến M5-07 và BE-01 đã triển khai, chờ nghiệm thu** (2026-12-13). Đã thay đổi luồng làm bài, kết quả, phòng chơi, Home và danh mục. [Làm lại câu sai](retry-missed-contract.md) lưu kết quả riêng, cập nhật My learning và giữ nguyên bảng xếp hạng. Chưa áp dụng migration. Xem [kiểm tra còn lại](../../../frontend/VERIFICATION.md).

**M3 đã triển khai đến M3-05, chờ nghiệm thu** (2026-12-13). M3-01 nhóm rail theo Q4. M3-02 hiển thị khung chờ khi xác thực phiên. M3-03 thu gọn header và chuyển các màn có nút Refresh sang tự cập nhật khi quay lại tab. Hai màn Admin giữ lệnh Refresh trong menu. M3-04 dùng rail 232px trên desktop, rail 64px kèm drawer ở 768–1279px theo R00 và bốn lối tắt theo vai trò trên di động. M3-05 thay biểu tượng compa bằng lưới ô li và chữ QuizMate.

Còn kiểm tra RT-R00 ở 390, 768 và 1440px, RT-X02, chạy các kiểm tra dự án khi được yêu cầu và duyệt tài sản thương hiệu. Xem [hồ sơ nghiệm thu](../../../frontend/VERIFICATION.md).

**M2 đã triển khai đến M2-07, chờ nghiệm thu** (2026-12-13). M1-01 đến M1-04 có bản xem thử ở `/__ui`. M2-01 đến M2-04 đã áp dụng cho các control, tiêu đề, khung nội dung, tab, thẻ và hàng danh sách dùng chung. M2-05 chuyển bảng sang danh sách dưới 768px. M2-06 thống nhất trạng thái trống và trang lỗi. M2-07 đưa thao tác xoá vào menu và yêu cầu xác nhận ở R19, R23, R25 và R36. Xoá lớp cần nhập tên lớp.

Còn kiểm tra M2-05 đến M2-07 trên trình duyệt và các tiêu chí RT-X01 đến RT-X04. Xem [kết quả kiểm tra và phần còn lại](../../../frontend/VERIFICATION.md).

Ước lượng tương đối (S ≈ ≤1 ngày, M ≈ 2–3 ngày, L ≈ 1 tuần, XL > 1 tuần) cho 1 dev frontend; không phải cam kết.

| Milestone | Mục tiêu | Task | Exit criteria |
| --- | --- | --- | --- |
| M1 Foundations | Token, font, motion, texture | M1-01..04 | Token mới cùng tồn tại với alias cũ; không thay đổi thị giác ngoài font khi chưa bật |
| M2 Core components | Chuẩn hoá component dùng chung | M2-01..07 | `/__ui` (R40, local) hiển thị đủ states; RT-X01..04 pass |
| M3 Shell & navigation | Rail nhóm, header gọn, mobile nav, hết flash guest | M3-01..05 | RT-R00 pass ở 3 viewport |
| M4 Public & auth | Landing, auth | M4-01..02 | RT-R01, R04, R05, R09 pass |
| M5 Learning core | Làm bài, kết quả, play, Home, discover | M5-01..07 + BE-01 | RT-F01..F03 pass; PT-01..03 tái hiện trên app thật |
| M6 Creation | Studio, question bank, library | M6-01..03 | RT-F04 pass; I-13, I-14 đóng |
| M7 Teach, family, admin | Classroom, learning, family, settings, admin | M7-01..05 + BE-02 | RT-F05, F06 pass |
| M8 Responsive & a11y | Pass toàn route | M8-01..02 | axe 0 lỗi serious/critical; reflow 390 không cuộn ngang ngoài bảng có chủ đích |
| M9 Verification | Visual regression + chạy toàn bộ RT | M9-01..02 | [redesign-test-cases.md](../08-testing/redesign-test-cases.md) không còn Pending |

Thứ tự ưu tiên giao giá trị sớm: M1 → M2 → M3 → **M5** → M6 → M7 → M4 → M8 → M9 (M4 landing có ngoại lệ thiết kế riêng, ít rủi ro nhất khi để sau).
