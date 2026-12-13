# Kế hoạch tích hợp QuizMate V2 giữa Backend và Frontend

Mục tiêu là để giáo viên giao đề cho đúng học sinh, học sinh nộp bài và luyện lại, phụ huynh theo dõi tiến độ trong phạm vi được phép. Mốc dùng thử đầu tiên là **P4**, khi cả luồng giao bài và chấm điểm chạy được bằng tài khoản thật trên môi trường kiểm thử.

Ngày lập 13/12/2026 · Mốc đối chiếu `main` tại `69c541e` (merge PR #69, cùng nội dung với `facd8a2`) · Trạng thái **đề xuất, chưa triển khai hoặc nghiệm thu theo kế hoạch này**.

## Phạm vi và thứ tự

[Thống kê FE](../kb/frontend/api/usage.json) ghi nhận 74 vị trí gọi HTTP, khớp 73/150 operation, không có lời gọi sai route. Phụ lục phân bổ **77 operation chưa có caller** theo luồng sử dụng. Một số API có thể giữ cho tương thích. Mỗi API cần có luồng đã xác minh hoặc lý do miễn tích hợp được ghi nhận. Khớp route chưa chứng minh payload, quyền hay kết quả đúng.

Kế hoạch nối tiếp [Phase 12 frontend](frontend-v2-plan.md), đối chiếu [kiến trúc V2](v2-architecture-plan.md) và [các vấn đề đã biết](v2-known-issues.md). Ưu tiên code hiện tại khi tài liệu cũ khác thực tế. ID P0–P10 chỉ dùng trong tài liệu này. Các đường dẫn giao diện dưới đây là đề xuất. Giữ URL hiện hành và các luồng solo, guest, live, Studio đang hoạt động.

| Phase | Phụ thuộc | Kết quả có thể kiểm tra | API trong 77 |
|---|---|---|---:|
| P0 | — | Đường cơ sở và dữ liệu kiểm thử | 0 |
| P1 | P0 | Đăng nhập, persona và hồ sơ | 4 |
| P2 | P0 | Quản trị chương trình, khối, chủ đề riêng | 14 |
| P3 | P1, P2 | Quản lý lớp và mở live từ lớp | 18 |
| P4 | P3 | Giao, làm, nộp bài và bảng điểm | 11 |
| P5 | P1, P2 | Kho câu hỏi và tạo đề theo ma trận | 7 |
| P6 | P4, P5 | Phân tích và luyện tập bổ trợ | 5 |
| P7 | P1, P2, P6 | Gia đình, dashboard và báo cáo trong ứng dụng | 12 |
| P8 | P1, P2 | Quản trị, review và API tương thích | 6 |
| P9 | P4–P7 | AI theo chương trình, email và SignalR | 0 |
| P10 | P1–P9 | Kiểm thử liên luồng và phát hành | 0 |

Có thể làm P1 cùng P2, sau đó P3 cùng P5 và P8. Phần liên kết gia đình P7 có thể bắt đầu sau P1, phần báo cáo chờ P6. P9 cần cả BE và FE. Các API mới phát sinh được theo dõi riêng để giữ nguyên mốc 77 ban đầu.

Ngoài phạm vi tích hợp lần này gồm thay nền tảng UI, thiết kế lại mô hình dữ liệu toàn hệ thống và các ý tưởng sản phẩm chưa có contract như huy hiệu, đọc câu hỏi bằng giọng nói và ôn cách quãng. Ghi riêng các yêu cầu này khi chốt trải nghiệm từng cấp học.

## P0 — Chốt contract và dữ liệu kiểm thử

**Đã hoàn thành phần tĩnh · 13/12/2026** · [Kết quả đối chiếu và cách tái tạo dữ liệu](v2-p0-baseline.md) · [150 operation](v2-p0-contracts.csv). Đã sửa thông tin quyền của 44 operation trong KB. Hai mục còn mở cần xác minh fixture và ghi kết quả thật trên hai kích thước màn hình.

- [x] Chạy `python -B tools/kb.py fe-api`, `fe-api --uncalled`, `fe-routes` từ root. Đối chiếu từng operation với [controller](../backend/QuizMate.Api/Controllers), [DTO](../backend/QuizMate.Contracts), quyền và caller qua `python -B tools/kb.py show <operationId>`. Ghi chênh lệch nếu HEAD đã đổi.
- [ ] Tạo bộ dữ liệu local gồm admin, giáo viên chủ lớp, giáo viên khác, hai học sinh thuộc hai nhóm, người ngoài lớp, phụ huynh và trẻ được quản lý. Chuẩn bị một môn có hai chủ đề, ngân hàng đủ và thiếu câu, đề sáu dạng có điểm lẻ, hai phiên bản đề và một kỳ thi chưa công bố đáp án.
- [ ] Ghi baseline vào [VERIFICATION.md](../frontend/VERIFICATION.md) cho đăng nhập, tạo đề, xuất bản, solo, live guest, reconnect và báo cáo. Với mỗi ca ghi actor, thao tác, request, kết quả mong đợi, kết quả thực tế và revision. Loại token, email thật và thông tin trẻ khỏi bằng chứng.
- [x] Kiểm kê cả trường thiếu trên endpoint đã gọi, đặc biệt `identifier`, `personas`, `defaultPersona`, `classroomId`, `assignmentId`, `publishedId`, `answersRevealed`. Chốt cách xử lý null, enum, ngày giờ và lỗi 400/401/403/404/409.

**Đạt khi** từng operation trong phụ lục có phase phụ trách, bộ dữ liệu tái tạo được và lỗi có sẵn được tách khỏi lỗi mới.

## P1 — Tài khoản và persona

**Đang triển khai** · Đã nối bốn operation P1 trong [account API](../frontend/src/features/account/api/account.api.ts). Vai trò mặc định hiển thị trong menu tài khoản. Giữ `/home` và ưu tiên `returnUrl` hợp lệ cho tới khi có màn hình lớp học và gia đình. [Bảy ca nghiệm thu](../frontend/VERIFICATION.md#p1-accounts-and-personas) chưa chạy. Phụ lục và CSV P0 giữ số liệu mốc ban đầu.

- [ ] Mở rộng `features/account` và `shared/auth`. Đổi form đăng nhập từ bắt buộc email sang định danh theo [LoginRequest](../backend/QuizMate.Contracts/Account/Requests/LoginRequest.cs). Xác minh BE nhận username của trẻ và email của tài khoản cũ.
- [ ] Cho chọn nhiều persona lúc đăng ký và chọn mặc định trong tập đã chọn. Thêm thao tác kích hoạt, đổi mặc định và chỉnh hồ sơ Student/Teacher trong cài đặt. Tách lựa chọn giao diện hiện tại khỏi quyền do BE cấp.
- [ ] Sau thay đổi tải lại `auth/me`, kiểm tra claims và cơ chế cấp lại token nếu cần. Cập nhật menu, guard và trang đích. Xóa cache riêng tư khi đăng xuất hoặc đổi tài khoản. Không giả định Teacher có quyền Admin.
- [ ] Dùng dữ liệu P2 cho trường hồ sơ phụ thuộc chương trình. Trước khi P2 hoàn tất dùng API tra cứu sẵn có. Điều chỉnh trường bắt buộc với tài khoản không có email.

**Đạt khi** đăng nhập lại giữ đúng mặc định, người có hai persona chuyển được luồng, trẻ đăng nhập bằng username và không kích hoạt được Teacher/Parent. Mở URL trực tiếp vẫn chịu kiểm tra quyền của BE.

## P2 — Chương trình, khối và chủ đề

**Đang triển khai** · P1 đã commit tại `49b9049`. Cả 14 operation P2 đã có caller. Bốn GET danh sách và chi tiết chương trình/khối nhận thêm `includeInactive=true` cho Admin. Truy vấn mặc định vẫn chỉ trả mục đang hoạt động. Mở `/admin/curriculum?tab=curriculums` hoặc `?tab=grades` để quản lý. Giáo viên mở **My topics** từ trang môn học. [Các ca nghiệm thu P2](../frontend/VERIFICATION.md#p2-curriculum-grades-and-topics) chưa chạy.

Hồ sơ và Studio dùng chung `useCurriculumOptions`. Studio dùng tên môn và chủ đề từ bản nháp khi không còn trong danh sách. Trường chỉ có ID được ghi là không khả dụng kèm ID. Tích hợp bộ chọn vào màn hình lớp học và ngân hàng khi triển khai P3 và P5.

- [ ] Mở rộng `curriculum-management` với tab Curriculum và Grade. Dùng danh sách hiện có, tải chi tiết khi sửa, thêm tạo/sửa/xóa/bật tắt theo quyền Admin. Xác nhận trước khi xóa và hiển thị lỗi phụ thuộc từ BE.
- [ ] Trong `curriculum`, dùng chung bộ chọn Curriculum → Grade → Subject → Topic cho hồ sơ, lớp, Studio và ngân hàng. Xóa lựa chọn con khi đổi cha, giữ nhãn dữ liệu cũ đã ngừng hoạt động, ngăn chọn mới nếu không hợp lệ.
- [ ] Bổ sung chi tiết Topic và CRUD chủ đề cá nhân theo quyền sở hữu. Phân biệt với chủ đề chính thức. Làm mới danh sách và cây chủ đề sau lưu. Xử lý trùng tên, vòng lặp và chuyển môn khi còn chủ đề con.

**Đạt khi** admin tạo được chuỗi dữ liệu đến Topic, giáo viên dùng được trong Studio, tài khoản khác không sửa được chủ đề riêng. Đổi chương trình không gửi ID cũ.

## P3 — Lớp học, nhóm và phiên live

**Đã triển khai, chờ nghiệm thu** · P2 đã commit tại `7207636`. Đã nối 18 operation P3 trong [classrooms](../frontend/src/features/classrooms/api/classrooms.api.ts). [Ca nghiệm thu](../frontend/VERIFICATION.md#p3-classrooms-and-live-hosting) chưa chạy.

- Trang `/classrooms` dùng `?tab=teaching` hoặc `?tab=enrolled`. Danh sách enrolled nhận thêm `membershipStatus` của người gọi để phân biệt Pending và Active sau khi tải lại. Học sinh đang chờ có thể rút yêu cầu.
- Tại `/classrooms/:classroomId`, giao diện quản lý lớp lưu trữ cho xem danh sách, kích hoạt lại hoặc xóa. Thao tác sửa, đổi mã, duyệt, quản lý nhóm và mở live được ẩn tới khi kích hoạt lại. BE hiện chặn tham gia bằng mã khi lớp lưu trữ. Việc ẩn nút không thay đổi quyền BE.
- Mở live từ lớp sử dụng quiz đã xuất bản trong thư viện của người host và gửi `classroomId`. Mở từ thư viện vẫn tạo phiên độc lập. Mã lớp và mã phòng live có mục đích riêng. Các API giao bài và bảng điểm thuộc P4, heatmap và bài bổ trợ thuộc P6.

- [ ] Tạo `features/classrooms` tại `/classrooms` với tab lớp dạy và lớp đã tham gia. Tạo, xem, sửa, lưu trữ, kích hoạt lại và xóa lớp. Sau lưu trữ kiểm tra hành động còn được phép.
- [ ] Tại `/classrooms/:classroomId`, thêm vào lớp bằng mã, đổi mã, danh sách thành viên, duyệt và loại thành viên. Phân biệt đang chờ với đã tham gia. Tải lại danh sách sau đổi mã hoặc duyệt.
- [ ] Thêm tạo/sửa/xóa nhóm và cập nhật thành viên nhóm. Khi xóa thành viên làm mới cả nhóm. Khi nhóm đang được bài tập tham chiếu, giữ dữ liệu và giải thích lỗi 409.
- [ ] Mở live từ lớp bằng [CreateQuizSessionRequest](../backend/QuizMate.Contracts/QuizSessions/Requests/CreateQuizSessionRequest.cs) với `classroomId`. Giữ lựa chọn không gắn lớp. Xác minh quyền quản lý, lưu liên kết và luồng host tiếp tục phiên. Không suy diễn quyền vào phòng từ việc có ID lớp.

**Đạt khi** mã cũ mất hiệu lực sau đổi, người ngoài không quản lý được lớp và học sinh đã loại biến mất khỏi nhóm. Host mở được cả phiên gắn lớp và phiên độc lập, người chơi kết nối lại đúng phiên.

## P4 — Giao bài, làm bài và bảng điểm

**Đang triển khai** · P3 đã commit tại `dd3c9f7`. Đã nối 11 operation trong [assignments](../frontend/src/features/assignments/api/assignments.api.ts). [Ca nghiệm thu](../frontend/VERIFICATION.md#p4-assignments-and-gradebook) chưa chạy.

BE bổ sung `canManage`, `myAttemptCount` và `myLatestResultId` theo người gọi. FE gửi `expectedAttemptCount` khi nộp bài giao. BE kiểm tra số lượt trong khóa giao dịch và trả 409 nếu lượt đã thay đổi. Khi mất phản hồi, FE đối chiếu lượt mới nhất trước khi cho gửi lại. Nếu nộp đồng thời từ nhiều thiết bị, kết quả hiển thị là lần nộp gần nhất của tài khoản.

- [ ] Trong tab bài tập của lớp, tạo form theo [AssignmentRequests](../backend/QuizMate.Contracts/Assignments/Requests/AssignmentRequests.cs). Chọn quiz đã xuất bản, cả lớp/nhóm/danh sách, Practice/Exam, hướng dẫn, giờ mở, hạn, số lượt, đảo câu/đáp án và chính sách công bố. Hiển thị giờ địa phương và gửi thời điểm theo contract.
- [ ] Triển khai danh sách theo lớp, chi tiết, sửa, đóng, mở lại, xóa, danh sách bài nộp và `/assignments` cho học sinh. Không gửi lại QuizId trong cập nhật khi DTO không cho đổi đề. Xử lý bài chưa mở, hết lượt, quá hạn, đã đóng và thay đổi quyền giữa chừng.
- [ ] Tại `/assignments/:assignmentId/take` gọi `GET /api/assignments/{id}/take`. Tái sử dụng trình làm quiz và sáu loại câu hỏi. Tôn trọng thứ tự BE, tránh xáo lần hai. Tách cache theo bài giao và người làm. Không fallback sang solo khi bị từ chối.
- [ ] Bổ sung `assignmentId` vào [request FE](../frontend/src/features/quizzes/models/request/submit-result.request.ts) theo [SubmitResultRequest](../backend/QuizMate.Contracts/Results/Requests/SubmitResultRequest.cs). Gửi đúng phiên bản đã ghim tới `POST /api/results`. Chặn nhấp đúp, khi timeout đối chiếu trạng thái lượt trước khi cho gửi lại. Làm mới bài giao, kết quả và bảng điểm.
- [ ] Dùng `answersRevealed` từ BE trong chi tiết, lịch sử và lần tải lại. Không suy ra đúng/sai từ trường null. Kiểm tra cả payload và cache trước thời điểm công bố. Bảng điểm phân biệt `NotAssigned`, `NotStarted` và đã nộp.

**Đạt khi** giao bản A rồi xuất bản B vẫn chấm theo A. Học sinh ngoài nhóm không đọc được bài hoặc danh sách mục tiêu. Exam chưa công bố không lộ đáp án qua solo, lịch sử hoặc kết quả. Mở lại không che đáp án đã công bố. Số lượt và điểm lẻ khớp giữa học sinh, submissions và gradebook.

## P5 — Ngân hàng câu hỏi và ma trận đề

**Đang triển khai** · P4 đã commit tại `676f4f5`. Đã nối 7 operation trong [question-bank](../frontend/src/features/question-bank/api/question-bank.api.ts), thêm import vào Studio và dùng chung [renderer](../frontend/src/shared/ui/question-content/index.tsx) cho nội dung câu hỏi. [Ca nghiệm thu](../frontend/VERIFICATION.md#p5-question-bank-and-matrix) chưa chạy.

`Points` của câu trong kho và Studio là số nguyên theo contract. Giữ `gradingConfig` để chấm điểm lẻ theo phần. Ma trận dùng mặc định của BE cho các thiết lập quiz ngoài tên và môn, mở nháp để chỉnh trước khi xuất bản. Các dòng có thể chồng lấn, BE chọn theo thứ tự và loại câu đã chọn.

- [ ] Tạo `features/question-bank` tại `/question-bank`. Danh sách, bộ lọc, phân trang, chi tiết, tạo/sửa/xóa theo phạm vi truy cập. Dùng chung editor và validator sáu dạng qua public exports. Giữ điểm lẻ, cấu hình chấm, ảnh, audio, cấp độ nhận thức, chủ đề và định dạng nội dung.
- [ ] Thêm chọn câu từ kho vào Studio. Lưu nháp trước khi import, giới hạn cùng môn, tải lại bản nháp sau thành công và giữ lựa chọn khi lỗi. Kiểm tra thay đổi câu nguồn sau import không sửa bản sao.
- [ ] Tạo form theo [QuestionBankRequests](../backend/QuizMate.Contracts/QuestionBank/Requests/QuestionBankRequests.cs). Mỗi dòng gồm chủ đề, mức nhận thức, loại câu và số lượng 1–100. Hiển thị tổng, phạm vi nguồn, lỗi thiếu câu hoặc quy tắc chồng lấn. Mở draft bằng ID trả về, cho chỉnh trước khi publish.
- [ ] Kiểm tra hiển thị Markdown/LaTeX an toàn, audio lỗi và nội dung dài trên preview, solo, live và kết quả. Bổ sung renderer dùng chung nếu hiện chỉ lưu định dạng. Không đưa đáp án vào preview dành cho người làm bài.

**Đạt khi** tạo được đề từ kho và từ ma trận, đối chiếu số câu theo từng dòng, làm và chấm được đề. Sai môn, chủ đề ngừng hoạt động hoặc thiếu nguồn không làm mất nháp.

## P6 — Phân tích học tập và giao bài bổ trợ

**Đang triển khai** · P5 đã commit tại `b18e4d6`. Đã nối 5 operation qua [analytics](../frontend/src/features/analytics/api/analytics.api.ts). [Ca nghiệm thu](../frontend/VERIFICATION.md#p6-learning-and-remedial-assignments) chưa chạy.

Skill Map trả thêm `hasAttempts` và `hasPendingAnalytics`. FE kiểm tra lại mỗi 3 giây trong tối đa 10 lượt đọc tự động, cho phép tải lại thủ công và cập nhật sổ sai khi hết chờ. Smart Practice đối chiếu phiên bản khi mở đề. Bảng lớp hiển thị điểm trung bình theo chủ đề. BE chọn học sinh đang hoạt động có điểm chưa làm tròn dưới ngưỡng, loại học sinh chưa có điểm.

Job solo và bài giao đã khóa kết quả chưa tổng hợp. Job live nay đánh dấu phiên và ghi số liệu trong cùng giao dịch. [Migration TrackSessionAnalytics](../backend/QuizMate.Infrastructure/Migrations/20261213090000_TrackSessionAnalytics.cs) chưa áp dụng. Trước khi chuyển phiên bản, ngừng nhận phiên kết thúc mới và xử lý hết job live cũ. Migration đánh dấu mọi phiên đã hoàn tất là đã xử lý vì không có lịch sử xác nhận từng phiên. Job còn chờ của phiên cũ sẽ bị bỏ qua. Migration không sửa số liệu đã cộng trùng trước đó. Phiên do tác vụ dọn dẹp đóng không tạo job.

- [ ] Tạo `features/analytics` với Skill Map và Mistake Notebook tại `/learning`. Lọc theo môn, chủ đề, câu đã khắc phục. Phân biệt chưa có kết quả, dữ liệu chờ tổng hợp và lỗi. Đối chiếu job [StudentAnalyticsManager](../backend/QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs) với dữ liệu solo, bài giao và live.
- [ ] Tạo Smart Practice theo môn, 1–30 câu và ưu tiên câu sai. Hiển thị số câu từ lỗi cũ và kho. Mở đúng quiz, kiểm tra phiên bản với `publishedId` trả về. Xử lý thiếu câu và tải lại sau khi tổng hợp.
- [ ] Thêm heatmap trong lớp, kèm bảng số liệu đọc được bằng bàn phím. Từ một chủ đề, chọn ngưỡng thành thạo 0–100, số câu, chế độ và hạn theo [AnalyticsRequests](../backend/QuizMate.Contracts/Analytics/Requests/AnalyticsRequests.cs). Xác nhận trước khi tạo bài bổ trợ, mở bài vừa tạo và làm mới danh sách.

**Đạt khi** cùng bộ kết quả cho số liệu khớp sau job, chạy lại không nhân đôi. Câu thi bị ẩn không xuất hiện trong sổ sai hoặc đề luyện. Bài bổ trợ đến đúng học sinh dưới ngưỡng. Kiểm tra cả trường hợp không ai cần luyện.

## P7 — Gia đình và báo cáo phụ huynh

**Đang triển khai** · P6 đã commit tại `67947d7`. Đã nối 12 operation qua [family](../frontend/src/features/family/api/family.api.ts). [Ca nghiệm thu](../frontend/VERIFICATION.md#p7-family-and-weekly-reports) chưa chạy.

Trang `/family` hiển thị theo vai trò. Tài khoản con dùng ba trường bắt buộc gồm tên đăng nhập, tên hiển thị và mật khẩu. Danh sách liên kết cập nhật khi quay lại tab và định kỳ 30 giây. BE kiểm tra liên kết còn hiệu lực khi trả danh sách báo cáo tuần và đánh dấu đã đọc.

Email mới dùng `/account/complete-upgrade#token=…` để token không đi vào URL yêu cầu tải trang. FE vẫn nhận liên kết cũ dùng query, xóa token khỏi URL và yêu cầu mở lại email nếu tải lại trang. BE gửi trực tiếp sau khi lưu hash để tránh lưu token gốc trong đối số Hangfire. Cần cấu hình Resend và FrontendBaseUrl cho email thật. Console chỉ ghi metadata, không gửi thư và không in liên kết. Các job đã xếp hàng trước thay đổi vẫn dùng handler cũ.

- [ ] Tạo `features/family` tại `/family`. Tải danh sách con hoặc phụ huynh theo tài khoản. Tạo mã, nhận lời mời, xác nhận hủy liên kết. Xử lý mã sai, hết hạn, đã dùng và liên kết đã tồn tại.
- [ ] Cho phụ huynh tạo tài khoản con, đặt lại mật khẩu và yêu cầu nâng cấp. Thêm trang hoàn tất từ liên kết email đúng URL do BE tạo. Gửi token và thông tin theo DTO, xử lý token hết hạn hoặc đã dùng, không ghi token vào log hay bộ nhớ lâu dài. Chỉ cập nhật trạng thái sau xác nhận thành công.
- [ ] Không cho phụ huynh tự gỡ liên kết ManagedChild trước nâng cấp. Sau nâng cấp tải lại loại liên kết và quyền. Kiểm tra đăng nhập mới, tài khoản cũ và quyền đặt lại mật khẩu.
- [ ] Tạo dashboard theo con và hộp báo cáo tuần, lọc theo con/chưa đọc, phân trang, đánh dấu đã đọc. Khóa cache theo phụ huynh và con. Khi mất quyền phải xóa dữ liệu đã lưu và đóng trang chi tiết.

**Đạt khi** phụ huynh chuyển giữa hai con không lẫn dữ liệu, phụ huynh khác không đọc được qua URL trực tiếp. Hoàn tất nâng cấp một lần, có thể gỡ liên kết thông thường, báo cáo không còn truy cập được sau khi gỡ theo quy tắc BE.

## P8 — Quản trị và quyết định với API cũ

**Đã triển khai, chờ nghiệm thu** · P7 đã commit tại `19de0da`. Ba operation đã có caller, ba ngoại lệ được giải trình ở cuối phụ lục. [Ca nghiệm thu](../frontend/VERIFICATION.md#p8-admin-and-review-links) chưa chạy.

| Operation | Việc cần làm | Bằng chứng đóng việc |
|---|---|---|
| `Quiz.GetManageQuizzes` | Tạo danh sách quiz toàn hệ thống cho Admin, tìm kiếm và phân trang theo DTO | Đối chiếu với danh sách cá nhân và tài khoản thường bị từ chối |
| `Result.GetAllResults` | Tạo bảng kết quả cho Admin, mở chi tiết theo quyền và ẩn dữ liệu thi theo contract | Đối chiếu hai học sinh, kiểm tra chặn truy cập trực tiếp |
| `QuizReview.GetReview` | Tải review cụ thể từ liên kết hoặc khi mở chi tiết, xử lý đã xóa | Mở đúng review sau reload, sai cặp ID xử lý được |
| `Quiz.CreateQuiz`, `Quiz.UpdateQuiz` | So sánh quyền, trường dữ liệu và tác dụng với Studio. Nếu còn nghiệp vụ riêng, tích hợp trong Studio và bổ sung ca kiểm thử. Nếu tương đương, ghi lý do giữ API tương thích | Có bảng đối chiếu và quyết định cho **từng** operation, không gọi đồng thời hai đường ghi |
| `Quiz.GetQuizBySlug` | Giữ ngoại lệ do [controller trả 410](../backend/QuizMate.Api/Controllers/QuizController.cs#L62). Dùng quizId cho liên kết mới | Không còn URL mới dùng slug quiz, đường dẫn cũ có hướng quay lại tìm kiếm |

- [x] Ghi quyết định và bằng chứng vào phụ lục khi triển khai. Không xóa API hay đổi phân quyền trong phase này.

**Đạt khi** sáu operation đều có kết luận, hai màn admin kiểm tra được bằng cả tài khoản hợp lệ và tài khoản bị từ chối.

## P9 — Các phần cần hoàn thiện ở BE và dịch vụ liên quan

**Tiến độ 13/12/2026** — P8 đã commit tại `8f32ec9`. Đã triển khai mã P9a trong Studio, API và mock AI. BE suy ra cấp học từ môn, kiểm tra chương trình, khối và chủ đề trước khi ký request. Client cũ có thể bỏ qua `curriculumId` và `gradeId`. Khi dịch vụ AI cũ bỏ qua mức nhận thức, adapter vẫn dùng `Understand`. Nếu yêu cầu giải thích, mỗi câu phải có giải thích ở câu hỏi hoặc đáp án. Chưa xác minh dịch vụ Gemini ở repo riêng có nhận và dùng các trường mới, chưa chạy nghiệm thu lưu rồi mở lại draft. P9b và P9c đã có mã và ca kiểm thử, chưa nghiệm thu runtime. Xem [kịch bản nghiệm thu](../frontend/VERIFICATION.md) và [kiểm thử báo cáo](../backend/QuizMate.IntegrationTests/Tests/AnalyticsTests.cs), [phân quyền bài giao](../backend/QuizMate.IntegrationTests/Tests/AssignmentTests.cs), [mất kết nối và sự kiện trùng](../frontend/src/app/use-account-updates.test.ts).

- **P9b** — Job thứ Hai lấy tuần đã kết thúc theo UTC. Sau khi lưu báo cáo, Hangfire xếp hàng theo ID báo cáo duy nhất cho phụ huynh, học sinh và tuần. Worker kiểm tra lịch sử gửi và quyền liên kết, dùng khóa `weekly-digest-{id}` cho Resend, ghi nhận từng lần thất bại và thử lại tối đa ba lần với lỗi tạm thời. Job tạo báo cáo hẹn giờ gửi cách nhau một giây, không dùng khóa chung. Kiểm tra `Email:FrontendBaseUrl` và worker trước khi bật. Link `/family?digestId=…` đi qua đăng nhập rồi lọc theo tài khoản và liên kết còn hiệu lực.
- **P9c** — Kết nối tài khoản tự đăng ký `AccountUpdatesHub` phiên bản 1. Ba mã `AssignmentsChanged` (400), `WeeklyDigestReady` (401), `AccessChanged` (402) chỉ gửi `{"version":1}`. Đổi quyền làm mới danh sách và kiểm tra lại từng truy vấn qua REST. Khi SignalR gián đoạn, REST vẫn dùng được. Đăng xuất ngắt kết nối.
- **Tồn đọng sau review đã xử lý** — Bỏ khóa `DisableConcurrentExecution(120)` dùng chung cho mọi job gửi báo cáo, vì hàng đợi chờ quá 120 giây có thể dùng hết lượt thử trước khi kịp ghi lịch sử gửi. Thay bằng `IBackgroundJobManager.Schedule`, mỗi báo cáo gửi cách nhau một giây để không vượt giới hạn tốc độ của Resend. `Schedule` từ chối chạy trong giao dịch vì job hoãn sẽ mất độ trễ. Cùng một báo cáo vẫn được chống trùng nhờ lịch sử gửi và khóa idempotency. Giữ việc ghi lịch sử sau khi gửi: mọi lần gửi lại (ba lần retry, job thứ Hai chạy lại cho tuần hiện tại) đều nằm trong cửa sổ idempotency 24 giờ của Resend, nên thêm trạng thái chờ sẽ cần migration mà không giảm thêm rủi ro. Ở FE, khi đổi token, `realtimeClient` chuyển lời gọi `connect` đang chờ sang kết nối mới và gọi `onReconnected` để làm mới qua REST hoặc tham gia lại phiên. Đã thêm test cho AccessChanged khi tham gia, duyệt, lưu trữ, kích hoạt lại, loại thành viên và xóa lớp; lỗi email vĩnh viễn; giới hạn bốn lượt; `Schedule`; thay kết nối; AccessChanged, AssignmentsChanged và đăng xuất.
- **Quay lui** — Dừng lịch tạo và xử lý hết hoặc tạm dừng job gửi email trước khi hạ phiên bản worker. Quay lại FE rồi BE tại `8f32ec9`. Không cần hạ schema. Giữ báo cáo và lịch sử gửi để đối chiếu.

Tách thành ba thay đổi có thể triển khai độc lập. Xác minh lại phần đã có trước khi mở rộng contract. Đưa BE tương thích ngược lên trước FE.

| Hạng mục | BE và dịch vụ | FE và tiêu chí nghiệm thu |
|---|---|---|
| P9a · AI theo chương trình | [GenerateQuizRequest](../backend/QuizMate.Contracts/QuizGeneration/Requests/GenerateQuizRequest.cs) đã có stage, subject và topic. Truy vết đến adapter AI, bổ sung ngữ cảnh curriculum/grade từ dữ liệu liên kết hoặc trường tùy chọn khi cần. Kiểm tra liên hệ giữa các ID, trả mức nhận thức và giải thích theo yêu cầu | Cập nhật AI dialog và mapper. Đối chiếu request tới AI với môn và khối đã chọn, mở lại draft giữ metadata. Thử đầu ra sai enum, timeout, thiếu giải thích và client cũ |
| P9b · Email báo cáo tuần | Nối job tạo digest với hạ tầng email hiện có. Chống gửi trùng theo phụ huynh, con, tuần. Kiểm tra lại liên kết trước gửi, retry lỗi tạm thời và ghi nhận lỗi cuối | Email thử nghiệm mở đúng báo cáo sau đăng nhập, không chứa dữ liệu nhạy cảm. Job chạy hai lần chỉ gửi một lần, không gửi sau gỡ liên kết. Lỗi email không làm mất bản trong ứng dụng |
| P9c · SignalR cho bài tập và digest | Định nghĩa tên, phiên bản và payload tối thiểu cho thay đổi bài giao và digest mới. Phát sau commit, chỉ tới người nhận hợp lệ. Xử lý đổi nhóm và thu hồi quyền | Dùng `useRealtime` làm mới query liên quan. Khi reconnect tải lại qua REST, hủy đăng ký khi logout. Mô phỏng sự kiện trùng, mất kết nối và người ngoài nhóm. Không hiển thị trùng hay tiết lộ đáp án |

**Đạt khi** ba luồng có bằng chứng xuyên dịch vụ, client cũ vẫn tạo draft được, FE dùng được danh sách và báo cáo qua REST nếu realtime gián đoạn.

## P10 — Kiểm thử và phát hành

**Đang triển khai** · P9 đã commit tại `e687aac`. Kết quả ghi ở [VERIFICATION](../frontend/VERIFICATION.md#p10-cross-flow-release-checks). KB còn 0 unmatched và 3 operation chưa gọi, đúng ba ngoại lệ P8. `npm run check` đạt. ArchitectureTests đạt 27/27, chạy trên runtime .NET 9 qua roll-forward. IntegrationTests đạt 702/702 trong container SDK 8.0.

Trên stack Docker local, E1, E2, E3 và E5 đạt trên desktop qua UI kết hợp API. E4 đạt trừ bước hoàn tất nâng cấp, vì `ConsoleEmailSender` không gửi link. Cần môi trường có Resend thử nghiệm để đóng bước này. Trên điện thoại mới kiểm bố cục từng màn hình, chưa chạy lại toàn luồng. Đã sửa thanh tab lớp học bị cắt ở 375 px. Tồn đọng P9 sau review đã xử lý.

- [ ] Chạy lại các kịch bản dưới đây trên môi trường local/test. Ghi revision, vai trò, thiết bị, kết quả và liên kết bằng chứng vào VERIFICATION. Không dùng dữ liệu thật của học sinh.
- [x] Tạo lại KB sau thay đổi route/API bằng `python -B tools/kb.py generate`, đối chiếu `fe-api` và `fe-api --uncalled` với phụ lục. Mục tiêu 0 unmatched, 0 operation chưa giải trình. Nếu chỉ miễn slug và hai API ghi thì còn 3 uncalled trên tập ban đầu. Không thêm caller giả để đạt chỉ số.
- [ ] Khi có yêu cầu chạy build/test, dùng `npm run check` trong frontend, `python -B tools/kb.py check` từ root, ArchitectureTests và IntegrationTests cho BE theo [README](../README.md). Xác minh database đích trước mọi migration. Ghi rõ kiểm tra chưa chạy.
- [ ] Triển khai thử cho một lớp sau P4, thêm kho và phân tích sau P6, mở gia đình sau P7, bật riêng các tích hợp P9 sau khi xác nhận quyền. Theo dõi lỗi đăng nhập, nộp trùng, 403/409 bất thường, độ trễ job và email thất bại.
- [ ] Dừng mở rộng nếu lộ đáp án, sai điểm, mất bài, nhầm người nhận hoặc sai quyền. Tắt chức năng mới bị ảnh hưởng, ngừng job gửi nếu cần, quay về bản FE tương thích trước đó. Giữ dữ liệu đã nộp, đối soát bản ghi rồi mới mở lại. Không tự rollback schema làm mất dữ liệu.

| Ca | Luồng bắt buộc | Điều kiện đạt |
|---|---|---|
| E1 | Admin tạo khối → giáo viên chọn môn → tạo đề từ kho → giao nhóm → học sinh nộp | Bảng điểm đúng đối tượng, phiên bản, lượt và điểm |
| E2 | Exam → xuất bản lại → nộp → mở lịch sử, solo, sổ sai → công bố | Không lộ trước hạn, hiển thị đúng sau khi BE cho phép |
| E3 | Mở live từ lớp → mất mạng → nối lại → kết thúc → tổng hợp → giao bổ trợ | Một người chơi giữ đúng danh tính, dữ liệu không nhân đôi |
| E4 | Tạo trẻ → đăng nhập → làm bài → xem báo cáo → nâng cấp → gỡ liên kết | Link cũ và cache không cho đọc trái quyền |
| E5 | Đăng nhập tài khoản cũ → AI draft → publish → solo → review → leaderboard → live guest | Không hồi quy luồng hiện tại trên desktop và điện thoại |

## Quy ước hoàn thành từng phase

- Dùng [quy tắc FE](../frontend/AGENTS.md), `curriculum-management` làm mẫu, khai báo URL ở `app-routes.ts`, endpoint ở `api-endpoints.ts`, route lazy trong `app/router.tsx`. Dùng httpClient, TanStack Query và public exports. Làm mới đúng query sau mutation.
- Dùng Astryx qua shared UI, copy tiếng Anh tập trung, kiểm tra loading, rỗng, lỗi, retry, bàn phím và màn hình điện thoại. Theo [quy trình UI review](../kb/architecture/frontend-ui-review.md), chạy unslop-anything ở chế độ review trước bàn giao màn hình.
- Với BE, theo [quy tắc backend](../backend/AGENTS.md), đối chiếu glossary, trace caller trước đổi contract. Bổ sung test mapper, form, quyền, lỗi nghiệp vụ và integration test cho thay đổi BE. Ghi riêng thay đổi yêu cầu migration.
- Mỗi phase chỉ đánh dấu xong khi có PR hoặc commit, liên kết ca kiểm thử, bằng chứng luồng thành công và bị từ chối, danh sách tồn đọng và cách quay lại bản trước. Cập nhật phụ lục theo kết quả thực tế.

## Phụ lục — Danh sách 77 operation tại mốc ban đầu

Nguồn là `python -B tools/kb.py fe-api --uncalled`. Khi triển khai, thêm cột trạng thái và liên kết đến caller hoặc quyết định miễn tích hợp. Các số trong bảng lộ trình đếm theo phase, khác cách đếm theo controller.

### P1 · 4 operation

| Operation ID | HTTP |
|---|---|
| `Account.ActivatePersona` | `POST /api/auth/me/personas` |
| `Account.SetDefaultPersona` | `PATCH /api/auth/me/default-persona` |
| `Account.UpdateStudentProfile` | `PUT /api/auth/me/student-profile` |
| `Account.UpdateTeacherProfile` | `PUT /api/auth/me/teacher-profile` |

### P2 · 14 operation

| Operation ID | HTTP |
|---|---|
| `Curriculum.CreateCurriculum` | `POST /api/curriculums` |
| `Curriculum.DeleteCurriculum` | `DELETE /api/curriculums/{id:int}` |
| `Curriculum.GetCurriculumById` | `GET /api/curriculums/{id:int}` |
| `Curriculum.ToggleActive` | `POST /api/curriculums/{id:int}/toggle-active` |
| `Curriculum.UpdateCurriculum` | `PUT /api/curriculums/{id:int}` |
| `Grade.CreateGrade` | `POST /api/grades` |
| `Grade.DeleteGrade` | `DELETE /api/grades/{id:int}` |
| `Grade.GetGradeById` | `GET /api/grades/{id:int}` |
| `Grade.ToggleActive` | `POST /api/grades/{id:int}/toggle-active` |
| `Grade.UpdateGrade` | `PUT /api/grades/{id:int}` |
| `Topic.CreateCustomTopic` | `POST /api/topics/custom` |
| `Topic.DeleteCustomTopic` | `DELETE /api/topics/custom/{id:int}` |
| `Topic.GetTopicById` | `GET /api/topics/{id:int}` |
| `Topic.UpdateCustomTopic` | `PUT /api/topics/custom/{id:int}` |

### P3 · 18 operation

| Operation ID | HTTP |
|---|---|
| `Classroom.ApproveMember` | `POST /api/classrooms/{id:int}/members/{studentId:int}/approve` |
| `Classroom.ArchiveClassroom` | `POST /api/classrooms/{id:int}/archive` |
| `Classroom.CreateClassroom` | `POST /api/classrooms` |
| `Classroom.CreateGroup` | `POST /api/classrooms/{id:int}/groups` |
| `Classroom.DeleteClassroom` | `DELETE /api/classrooms/{id:int}` |
| `Classroom.DeleteGroup` | `DELETE /api/classrooms/{id:int}/groups/{groupId:int}` |
| `Classroom.GetClassroomById` | `GET /api/classrooms/{id:int}` |
| `Classroom.GetEnrolledClassrooms` | `GET /api/classrooms/enrolled` |
| `Classroom.GetGroups` | `GET /api/classrooms/{id:int}/groups` |
| `Classroom.GetMembers` | `GET /api/classrooms/{id:int}/members` |
| `Classroom.GetTeachingClassrooms` | `GET /api/classrooms/teaching` |
| `Classroom.JoinClassroom` | `POST /api/classrooms/join` |
| `Classroom.ReactivateClassroom` | `POST /api/classrooms/{id:int}/reactivate` |
| `Classroom.RegenerateJoinCode` | `POST /api/classrooms/{id:int}/regenerate-join-code` |
| `Classroom.RemoveMember` | `DELETE /api/classrooms/{id:int}/members/{studentId:int}` |
| `Classroom.SetGroupMembers` | `PUT /api/classrooms/{id:int}/groups/{groupId:int}/members` |
| `Classroom.UpdateClassroom` | `PUT /api/classrooms/{id:int}` |
| `Classroom.UpdateGroup` | `PUT /api/classrooms/{id:int}/groups/{groupId:int}` |

### P4 · 11 operation

| Operation ID | HTTP |
|---|---|
| `Assignment.CloseAssignment` | `POST /api/assignments/{id:int}/close` |
| `Assignment.DeleteAssignment` | `DELETE /api/assignments/{id:int}` |
| `Assignment.GetAssignmentById` | `GET /api/assignments/{id:int}` |
| `Assignment.GetMyAssignments` | `GET /api/assignments/mine` |
| `Assignment.GetSubmissions` | `GET /api/assignments/{id:int}/submissions` |
| `Assignment.ReopenAssignment` | `POST /api/assignments/{id:int}/reopen` |
| `Assignment.TakeAssignment` | `GET /api/assignments/{id:int}/take` |
| `Assignment.UpdateAssignment` | `PUT /api/assignments/{id:int}` |
| `Classroom.CreateAssignment` | `POST /api/classrooms/{id:int}/assignments` |
| `Classroom.GetClassroomAssignments` | `GET /api/classrooms/{id:int}/assignments` |
| `Classroom.GetGradebook` | `GET /api/classrooms/{id:int}/gradebook` |

### P5 · 7 operation

| Operation ID | HTTP |
|---|---|
| `QuestionBank.CreateItem` | `POST /api/question-bank` |
| `QuestionBank.DeleteItem` | `DELETE /api/question-bank/{id:int}` |
| `QuestionBank.GetItemById` | `GET /api/question-bank/{id:int}` |
| `QuestionBank.GetItems` | `GET /api/question-bank` |
| `QuestionBank.UpdateItem` | `PUT /api/question-bank/{id:int}` |
| `Quiz.GenerateQuizFromMatrix` | `POST /api/quizzes/generate-from-matrix` |
| `Quiz.ImportQuestionsFromBank` | `POST /api/quizzes/{quizId:int}/questions/import-from-bank` |

### P6 · 5 operation

| Operation ID | HTTP |
|---|---|
| `Analytics.CreateSmartPractice` | `POST /api/analytics/smart-practice` |
| `Analytics.GetMyMistakes` | `GET /api/analytics/mistakes/mine` |
| `Analytics.GetMySkillMap` | `GET /api/analytics/skill-map/mine` |
| `Classroom.CreateRemedialAssignment` | `POST /api/classrooms/{id:int}/remedial-assignments` |
| `Classroom.GetHeatmap` | `GET /api/classrooms/{id:int}/heatmap` |

### P7 · 12 operation

| Operation ID | HTTP |
|---|---|
| `Account.CompleteManagedUpgrade` | `POST /api/auth/complete-managed-upgrade` |
| `Analytics.GetChildDashboard` | `GET /api/analytics/children/{studentId:int}/dashboard` |
| `Analytics.GetMyWeeklyDigests` | `GET /api/analytics/weekly-digests/mine` |
| `Analytics.MarkWeeklyDigestAsRead` | `POST /api/analytics/weekly-digests/{id:int}/read` |
| `Family.AcceptInvite` | `POST /api/family/links/accept` |
| `Family.CreateInviteCode` | `POST /api/family/invite-codes` |
| `Family.CreateManagedChild` | `POST /api/family/children` |
| `Family.GetChildren` | `GET /api/family/children` |
| `Family.GetParents` | `GET /api/family/parents` |
| `Family.ResetManagedChildPassword` | `POST /api/family/children/{studentId:int}/reset-password` |
| `Family.RevokeLink` | `DELETE /api/family/links/{linkId:int}` |
| `Family.UpgradeManagedChild` | `POST /api/family/children/{studentId:int}/upgrade` |

### P8 · 6 operation

| Operation ID | HTTP | Trạng thái và bằng chứng tĩnh |
|---|---|---|
| `Quiz.GetManageQuizzes` | `GET /api/quizzes/management` | [Danh sách Admin](../frontend/src/features/quizzes/containers/admin-quizzes.container.tsx) tại `/admin/quizzes` tìm theo tiêu đề và mô tả, lọc trạng thái và quyền riêng tư, phân trang. [Query](../backend/QuizMate.Application/Quizzes/Queries/Quizzes/QuizQueryService.cs) bỏ lọc chủ sở hữu sau khi kiểm tra Admin, khác với danh sách cá nhân. |
| `Result.GetAllResults` | `GET /api/results` | [Bảng Admin](../frontend/src/features/quizzes/containers/admin-results.container.tsx) tại `/admin/results` mở `/admin/results/:resultId`. [Mapper](../frontend/src/features/quizzes/models/admin.ts) bỏ câu hỏi và đáp án trước khi cache bảng. [BE](../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs) chỉ ẩn bài thi chưa công bố của chính người gọi. Với bài người khác, Admin có thể nhận đáp án. Cả bảng và chi tiết chỉ hiển thị điểm khi `answersRevealed` là true. |
| `QuizReview.GetReview` | `GET /api/quizzes/{quizId:int}/reviews/{reviewId:int}` | [Trang review](../frontend/src/features/reviews/containers/review-detail.container.tsx) tải trực tiếp bằng cả hai ID. [BE](../backend/QuizMate.Application/Quizzes/Queries/QuizReviews/QuizReviewQueryService.cs) kiểm tra quyền đọc quiz và giới hạn review theo quiz đó. |
| `Quiz.GetQuizBySlug` | `GET /api/quizzes/by-slug/{slug}` | Miễn tích hợp. [Controller](../backend/QuizMate.Api/Controllers/QuizController.cs) trả 410. [Trang chi tiết](../frontend/src/features/quizzes/containers/quiz-detail.container.tsx) đưa link cũ về tìm kiếm, không gọi API slug. Slug môn học vẫn dùng riêng. |
| `Quiz.CreateQuiz` | `POST /api/quizzes` | Giữ cho client cũ. Studio tạo nháp rồi xuất bản khi người dùng chọn. |
| `Quiz.UpdateQuiz` | `PUT /api/quizzes/{id:int}` | Giữ cho client cũ. Studio chỉ lưu nháp khi sửa, tránh tự xuất bản lại. |

#### Đối chiếu hai đường ghi

Nguồn đối chiếu gồm [CreateQuizRequest](../backend/QuizMate.Contracts/Quizzes/Requests/CreateQuizRequest.cs), [UpdateQuizRequest](../backend/QuizMate.Contracts/Quizzes/Requests/UpdateQuizRequest.cs), [SaveQuizDraftRequest](../backend/QuizMate.Contracts/Quizzes/Requests/SaveQuizDraftRequest.cs), [QuizCommandService](../backend/QuizMate.Application/Quizzes/Commands/Quizzes/QuizCommandService.cs) và [Studio](../frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx).

| Operation | Quyền và dữ liệu | Tác dụng riêng của đường cũ | Quyết định cho Studio |
|---|---|---|---|
| `Quiz.CreateQuiz` | Đăng nhập, người gọi là chủ. Cùng metadata quiz, môn, cấp học, chương trình, khối, chủ đề, ảnh, thời lượng, độ khó, điểm đạt, hiển thị, tag và nội dung câu. ID câu và đáp án do BE cấp. | Đòi môn đang hoạt động. `PublishImmediately` mặc định true tạo và xuất bản trong một giao dịch, trả ID. | `POST /api/quizzes/drafts` trả ID, phiên bản và ID câu, đáp án. Hỗ trợ cả lưu nháp và xuất bản có kiểm tra. Nếu xuất bản lỗi, nháp vẫn còn. Không cần thêm nút ghi nguyên tử. |
| `Quiz.UpdateQuiz` | Cùng kiểm tra chủ sở hữu hoặc Admin qua `GetManagedDraftAsync`. Cả hai giữ ID câu và đáp án, loại câu, mức nhận thức, định dạng, ảnh, audio, điểm, giới hạn giờ, giải thích, cấu hình chấm, cặp ghép và thứ tự. | Kiểm tra nghiêm ngặt và tự xuất bản lại nếu quiz đang Published. Trả ID và dọn ảnh thừa. | `PUT /api/quizzes/{id}/draft` cho phép sửa dở và cũng dọn ảnh thừa. Khi chọn Publish, Studio kiểm tra nháp, gửi phiên bản vừa lưu nếu có rồi theo dõi tiến trình. Không gọi thêm PUT cũ. |

Hai API cũ khác về thời điểm ghi và tính nguyên tử. Không có trường nội dung hay quyền tác giả riêng cần bổ sung vào Studio. Không xóa endpoint hoặc thay đổi phân quyền. Kiểm tra lại bằng `python -B tools/kb.py fe-api --uncalled`.
