# BE-01 và M5-07 · Làm lại các câu sai

Q1 đã duyệt việc lưu kết quả mới. Bản đề xuất ngày 13/12/2026 chờ chốt phạm vi và thống kê trước khi đổi API.

## Phạm vi đề xuất

- Người làm có thể luyện lại những câu đã trả lời sai, kể cả câu được điểm một phần, từ một kết quả Solo của chính mình. Câu bỏ trống và câu đúng nằm ngoài tập luyện. Dùng phiên bản đề của kết quả gốc kể cả sau khi xuất bản lại.
- Máy chủ kiểm tra quyền đọc quiz, quyền sở hữu kết quả, trạng thái công bố đáp án và hạn chế của bài thi chưa mở đáp án. Không cho dùng quyền Admin để làm thay người khác.
- Một kết quả luyện lại liên kết trực tiếp với bản gốc. Có thể luyện nhiều lần từ bản gốc. Không cho tạo chuỗi kết quả lồng nhau.
- Chỉ chấm tập câu sai, dùng nguyên số điểm mỗi câu và ngưỡng đạt của phiên bản gốc. Câu trong tập luyện mà người học bỏ qua vẫn tính vào điểm tối đa. Không sửa điểm gốc, điểm lớp hoặc hạn mức lượt làm bài tập.

## Hợp đồng dự kiến

Giữ các đường dẫn và phân quyền của ResultController. Bốn operationId dưới đây được đối chiếu với `frontend/src/features/quizzes/api/quizzes.api.ts` bằng công cụ KB.

| Operation | Thay đổi |
| --- | --- |
| Result.GetResultById | GET /api/results/{id} trả kết quả gốc đã được phép xem. Dùng số câu có isCorrect bằng false để hiển thị nút. Kết quả Retry chỉ hiển thị tập câu đã luyện, kể cả câu bỏ trống. |
| Result.SubmitQuiz | POST /api/results nhận thêm retryOfResultId tùy chọn. Máy chủ tự xác định tập câu và phiên bản, từ chối câu ngoài tập hoặc trùng ID. Trả 201 cùng ID mới và Location như hiện tại. |
| Result.GetMyResults | GET /api/results/mine hiển thị lượt làm lại trong Library với source bằng Retry và retryOfResultId. |
| Result.GetAllResults | GET /api/results giữ quyền Admin và bổ sung cùng trường nguồn. |

Gửi kèm assignmentId, sai phiên bản hoặc không còn câu sai trả 400. Kết quả không khả dụng trả 404. Bài thi đang hạn chế đáp án trả 409 theo luồng Solo hiện tại. Không thêm sự kiện SignalR.

## Điểm cần quyết định

Đề xuất bỏ Retry khỏi bảng xếp hạng, số lượt hoàn thành, điểm trung bình của bài đầy đủ và báo cáo lớp. Có thể dùng các câu đã luyện để cập nhật kỹ năng trong My learning như SmartPractice, hoặc chỉ lưu lịch sử trong Library. Nếu mở rộng cho bài tập đã công bố đáp án, cần kiểm tra lại quyền truy cập lớp và thời điểm công bố khi nộp.

## Nghiệm thu

Kiểm tra đề có câu đúng, sai, điểm một phần và bỏ trống. Đối chiếu số câu trên nút, nội dung lần làm lại, mẫu số điểm, liên kết về bản gốc và Library. Thử đổi phiên bản, dùng kết quả người khác, gửi câu ngoài tập, bài thi ẩn đáp án và trường hợp làm đúng toàn bộ. Kiểm tra cả cập nhật tức thời và tái tạo bảng xếp hạng.
