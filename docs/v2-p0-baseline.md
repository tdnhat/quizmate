# P0 — Đường cơ sở tích hợp V2

Mốc 13/12/2026, mã ứng dụng tại `69c541e`. [Kế hoạch](v2-be-fe-integration-plan.md) · [Bảng đối chiếu](v2-p0-contracts.csv) · [Ca kiểm tra giao diện](../frontend/VERIFICATION.md#p0-integration-baseline).

## Kết quả tĩnh

Đã chạy `python -B tools/kb.py` với `fe-routes`, `fe-api`, `fe-api --uncalled` và `show <operationId>` cho 150 operation. Có 24 route FE, 74 vị trí gọi, 73 operation được gọi, 0 unmatched. Hai chỗ gọi cùng lấy thông tin người dùng hiện tại. 77 operation còn lại thuộc P1–P8 theo thứ tự 4, 14, 18, 11, 7, 5, 12, 6.

CSV ghi đường dẫn từ root và dòng tại revision gốc. Lọc `phase` để lấy công việc từng đợt. `existing` chỉ xác nhận caller HTTP. `http_access` lấy từ controller và action, chưa bao gồm quyền sở hữu, quan hệ gia đình, nhóm hoặc trạng thái bài. Cột DTO ghi kiểu trực tiếp và tệp định nghĩa. Với kiểu bọc như IActionResult, đọc thêm nhánh trả về tại action.

**Sai lệch KB đã sửa trong P0.** Tại revision gốc, 44 operation được ghi là authenticated dù thuộc tính Roles giới hạn Teacher hoặc Admin (33), Parent hoặc Admin (8), Student hoặc Admin (3). Đã sửa [bộ đọc thuộc tính](../tools/kb.py) cho chuỗi nội suy C# và tạo lại [catalog](../kb/api/catalog.json). CSV lấy quyền trực tiếp từ controller, gồm cả thuộc tính cấp lớp của QuestionBankController. Thay đổi chỉ tác động đến tài liệu sinh tự động, không đổi quyền runtime.

## Các trường cần theo dõi trên route hiện có

| Luồng | Hiện trạng tại mốc gốc | Hành động |
|---|---|---|
| Login | BE nhận `identifier?` hoặc `email?`, form chỉ nhận email | P1 hỗ trợ username của trẻ, giữ đăng nhập email |
| Register | FE gửi username, email, password và confirmPassword. BE còn nhận personas, defaultPersona, preferredLocale, studentProfile và teacherProfile | P1 kiểm tra mặc định thuộc tập đã chọn, tải lại me |
| Login và me | UserResponse FE thiếu defaultPersona, personas, isManagedChild, preferredLocale, studentProfile, teacherProfile | P1 giữ email nullable, kiểm tra role và quyền riêng của bản ghi |
| Tạo phiên | Request FE chỉ gửi quizId, BE có classroomId nullable | P3 chỉ gửi khi chọn lớp hợp lệ, kiểm tra quyền chủ lớp |
| Nộp bài | Solo đã gửi publishedId. FE chưa có assignmentId trong request, đã có trong response | P4 dùng ID bài và bản đề từ take, không lấy bản mới nhất thay thế |
| Xem kết quả | FE đã kiểm tra answersRevealed, isCorrect và earnedPoints nullable | P4 kiểm tra cả lịch sử, cache và dữ liệu trả về khi chưa công bố. Không chuyển null thành sai hoặc 0 |

Quy ước đối chiếu cho các phase sau

- Bám kiểu từng DTO. Ví dụ PersonaType và AssignmentMode trong request là enum số theo serializer mặc định, QuestionType trong draft là chuỗi. Không dùng thứ tự hiển thị làm giá trị. Giữ riêng trường bị bỏ qua, null và mảng rỗng.
- Gửi thời điểm có múi giờ, chuẩn hóa UTC. Đọc bằng `parseServerDate` rồi hiển thị giờ địa phương. Mốc đóng bài và công bố lấy từ BE.
- 400 gắn lỗi vào trường hoặc tóm tắt form. 401 kiểm tra đúng phiên guest/user, yêu cầu xác thực lại khi hết hạn. 403 dừng thao tác và làm mới quyền. 404 không tiết lộ tài nguyên ngoài phạm vi. 409 giữ dữ liệu nhập và đọc lại trạng thái trước khi thử lại. Không tự gửi lại lệnh nộp bài.

## Dữ liệu cô lập

[V2Baseline.CreateAsync](../backend/QuizMate.IntegrationTests/Infrastructure/V2Baseline.cs) dùng QuizMateApiFactory và Testcontainers PostgreSQL/Redis. Mỗi lần tạo tài khoản và môn riêng. Không ghi vào database phát triển. Không in đối tượng TestUser hoặc toàn bộ fixture vì chứa thông tin đăng nhập.

| Đối tượng | Dữ liệu và cách đối chiếu |
|---|---|
| Tài khoản | Admin, Owner, OtherTeacher, StudentA, StudentB, Outsider, Parent và Child. Child đăng nhập bằng username |
| Lớp | Owner quản lý, StudentA trong GroupA, StudentB trong GroupB. Outsider ngoài lớp |
| Kho | Dùng đúng SubjectId và chủ sở hữu, yêu cầu 2 câu SingleChoice. FullTopicId có 3 câu, SparseTopicId có 1 |
| Đề | Sáu dạng, mỗi câu 1 điểm. MultipleChoice chọn riêng 2 trong hai đáp án đúng 2 và 3 để tạo 0,5 điểm khi chấm một phần. Điểm cấu hình vẫn là số nguyên |
| Exam | Giao bản A cho GroupA trước khi xuất bản B, hạn sau 24 giờ. Dùng ExamId gọi take, mong đợi PublishedA và sáu câu. StudentB không thuộc đối tượng |

Khi có yêu cầu chạy test và Docker hoạt động, từ root dùng `dotnet test backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj --filter FullyQualifiedName~V2BaselineTests`. [Ca kiểm tra](../backend/QuizMate.IntegrationTests/Tests/V2BaselineTests.cs) kiểm tra hai bản khác nhau và bản ghim khi lấy đề. Fixture tồn tại trong host kiểm thử, không tạo tài khoản dùng cho trình duyệt. Các ca UI dùng stack local riêng và dữ liệu tổng hợp, không dùng tài khoản thật.

**Trạng thái nghiệm thu.** Đã phát hiện Docker CLI 29.10.1 trong thư mục cài đặt theo người dùng. Daemon chưa kết nối được tại thời điểm kiểm tra. Phạm vi lần này chỉ gồm kiểm tra tĩnh. Chưa chạy build/test, chưa tạo dữ liệu trong DB và chưa có kết quả desktop/điện thoại. Ca kiểm tra đã bổ sung đối chiếu số câu theo chủ đề, sáu dạng câu và HTTP 404 khi StudentB ngoài nhóm mở bài. Chỉ đóng P0 sau khi đối chiếu kết quả thực tế, ghi lỗi gốc kèm revision và tách riêng lỗi mới.
