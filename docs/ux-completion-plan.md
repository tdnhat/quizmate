# QuizMate · Kế hoạch hoàn tất UX

**Ngày rà soát 14/12/2026 · Mốc code `689204bc` sau PR #76 và #77.** Đây là kế hoạch triển khai và nghiệm thu. Các ô chưa đánh dấu bên dưới biểu thị công việc còn lại hoặc cần xác minh.

Mục tiêu là giúp người dùng tìm đúng bản ghi, thao tác an toàn và quay lại đúng vị trí trên cả điện thoại lẫn desktop. Dùng [CR-01–CR-27](design-system/consistency-rules.md) và [quy trình review UI](../kb/architecture/frontend-ui-review.md) khi duyệt từng PR.

## Phạm vi đã có

- Studio đã có tự lưu, kiểm tra phiên bản, checklist, Preview, xác nhận publish, khôi phục bản đã xuất bản và Undo khi xóa câu hỏi. Giữ hợp đồng [draft/publish](../kb/patterns/draft-publish.md).
- Library và Manage quizzes đã lưu bộ lọc vào URL và khôi phục focus khi quay từ Studio. All results và Question bank có drawer. All results có CSV cho các dòng đã chọn trên trang.
- Studio và Settings đã có chặn điều hướng khi đang sửa. Giữ cơ chế hiện tại và kiểm tra hồi quy ở PR 6.

Không viết lại các luồng trên. Nếu nghiệm thu phát hiện lỗi, ghi thao tác tái hiện và thêm test trước khi sửa.

## Thứ tự triển khai

| PR | Ưu tiên | Phụ thuộc | Kết quả chính |
| --- | --- | --- | --- |
| 1 | P0 | Có thể bắt đầu ngay | Chuẩn hóa nút, tooltip và xác nhận thao tác |
| 2 | P1 | PR 1 | Danh sách lớp và bài tập chia sẻ được qua URL |
| 3 | P1 | PR 2 | Duyệt bài nộp theo học sinh, giữ quyền truy cập |
| 4 | P1 | PR 1, dùng lại quy ước URL của PR 2 | Hoàn tất các danh sách còn lại |
| 5 | P1 | PR 1 | Đồng bộ header, trạng thái, menu và phản hồi |
| 6 | P0 trước khi phát hành | PR 1–5 | Nghiệm thu xuyên màn hình và cập nhật KB |

Có thể làm PR 5 song song với PR 2. Mỗi PR chỉ chỉnh các màn trong phạm vi, cập nhật test và KB liên quan ngay trong PR đó. PR 6 tổng hợp bằng chứng còn thiếu.

### PR 1 · Nút và thao tác có hậu quả

**Đang nghiệm thu** trên `feat/ux-actions-and-confirmations`. Đã thêm code và test cho gallery và xác nhận ngừng kích hoạt. Cần chạy test, kiểm tra thiết bị và thử cả End Session lẫn Finish and Show Results ở câu cuối. Trong lúc chờ API, thử nhấn hai lần. Sau lỗi, thử xác nhận lại và kiểm tra số request.

- [ ] Bổ sung ví dụ vào [UI gallery](../frontend/src/app/ui-gallery.page.tsx) cho `IconButton`, `ListToolbar`, `DetailDrawer` và trạng thái disabled, loading, không có dữ liệu, không khớp bộ lọc. Có test cho tên truy cập, focus và Escape.
- [ ] Thay các nút chỉ có biểu tượng dùng `size="icon"` trực tiếp trong Studio, Library, curriculum management và quiz bằng [IconButton](../frontend/src/shared/ui/icon-button.tsx). Truyền `label`, `disabledReason` khi cần. Kiểm tra cả nút hiện mật khẩu tại Login, Register và Join nếu có.
- [ ] Rà ba chỗ dùng `@ui-sdk/react/button` trực tiếp trong subject form, quiz reviews và answer input. Dùng nút chung phù hợp. Giữ `aria-pressed`, thao tác bàn phím và bố cục ô đáp án khi làm bài.
- [ ] Trong [Host session](../frontend/src/features/quiz-sessions/containers/host-session.container.tsx), chuyển End session từ gọi API trực tiếp sang `ConfirmDialog`. Áp dụng tương tự cho Deactivate trong quản lý chương trình học nếu còn thiếu. Hủy hoặc Escape không gửi request, bấm liên tiếp chỉ gửi một lần, lỗi giữ dialog mở và hiển thị một thông báo.

**Đạt khi** có thể thao tác bằng bàn phím và cảm ứng, đọc được lý do nút bị tắt, không thể vô tình kết thúc buổi học. Kiểm tra hover chuột thật cho tooltip trên sidebar thu gọn, ngoài test bàn phím và cảm ứng.

### PR 2 · Classrooms và Assignments

**Chờ nghiệm thu** trên `base`. Đã thêm truy vấn theo tiêu đề, bộ lọc URL, tìm thành viên và test hồi quy. Kiểm tra lại bằng Back sau khi mở chi tiết, chuyển Teaching/Enrolled và đổi cỡ trang từ 50 về 20. So sánh kết quả trang 2 với API cho cả hai danh sách bài tập.

- [ ] Dùng [useListParams](../frontend/src/shared/hooks/use-list-params.ts), [ListToolbar](../frontend/src/shared/ui/list-toolbar.tsx) và Pagination cho danh sách lớp, bài tập cá nhân và bài tập trong lớp. Giữ query hiện có khi chuyển tab. Thay điều kiện hoặc cỡ trang đưa về trang 1. Search dùng replace khi gõ, Back khôi phục truy vấn trước khi mở chi tiết.
- [ ] [AssignmentsContainer](../frontend/src/features/assignments/containers/assignments.container.tsx) còn giữ page bằng state và dùng 12 dòng. Chuyển sang URL, mặc định 20, tùy chọn 50/100. Truyền page, pageSize, status, mode và search xuyên suốt container, query key, hook và [API client](../frontend/src/features/assignments/api/assignments.api.ts).
- [ ] [ListAssignmentsRequest](../backend/QuizMate.Contracts/Assignments/Requests/AssignmentRequests.cs) đã có Status và Mode. Thêm Search tùy chọn theo tiêu đề cho cả hai truy vấn của [AssignmentQueryService](../backend/QuizMate.Application/Assignments/Queries/Assignments/AssignmentQueryService.cs). Trim từ khóa, giữ giới hạn lớp và đối tượng được giao, lọc trước khi đếm và phân trang, thêm ID làm khóa phụ nếu cần. Giữ mặc định của API khi client cũ không truyền tham số.
- [ ] Kiểm tra danh sách thành viên và nhóm trong lớp. Giữ Approve làm hành động nhanh, đưa hành động phụ vào RowActions, yêu cầu xác nhận trước khi loại thành viên. Tách trạng thái lớp chưa có thành viên với tìm kiếm không khớp.

**Đạt khi** mở lại URL đã lọc ở trang 2 cho đúng tổng số và thứ tự. Test cả tiêu đề trùng, tìm kiếm không khớp, học sinh ngoài nhóm và người ngoài lớp. Không lọc riêng dữ liệu của trang đang mở.

### PR 3 · Bài nộp và bảng điểm

**Chờ nghiệm thu** cùng nhánh PR 2. Đã nối drawer và trang tổng hợp với danh sách được cấp quyền, thêm tìm kiếm theo học sinh, lọc trạng thái và chuyển bảng điểm sang DataTable. Đã viết test cho điều hướng, quyền truy cập, điểm trống và tiêu đề bảng. Cần chạy test và kiểm tra thủ công Back, thay đổi quyền trong lúc mở drawer, bài Exam và cuộn trên điện thoại.

- [ ] Dùng [SubmissionsView](../frontend/src/features/assignments/views/scores.view.tsx) và [DetailDrawer](../frontend/src/shared/ui/detail-drawer.tsx). Đề xuất route `/assignments/:assignmentId/submissions/:studentId`. Chọn dòng mở drawer trên danh sách, truy cập trực tiếp mở trang đầy đủ dùng chung nội dung.
- [ ] Mỗi dòng hiện là [tổng hợp theo học sinh](../frontend/src/features/assignments/models/assignments.ts). Hiển thị số lượt, điểm tốt nhất, điểm tối đa, lần nộp cuối và tình trạng trễ theo dữ liệu được trả về. Không suy ra điểm 0 khi chưa có điểm. Phân biệt NotAssigned, NotStarted, Submitted và Late.
- [ ] Lấy dữ liệu từ danh sách submissions mà người dùng được phép đọc. [ResultQueryService](../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs) chỉ cho admin hoặc người làm bài đọc chi tiết lượt. Không dùng route admin cho giáo viên. Nếu cần xem từng đáp án, tách yêu cầu API và quy tắc công bố kết quả để duyệt riêng.
- [ ] Previous/Next theo thứ tự đang lọc. Đóng bằng Escape hoặc Back trả focus về dòng mở. Khi mất quyền, đổi lớp hoặc đổi bài, xóa nội dung cũ khỏi màn hình. Với gradebook, dùng DataTable nếu giữ được tiêu đề hàng/cột và phân biệt được ô không được giao. Bảng rộng chỉ cuộn bên trong vùng bảng.

**Đạt khi** giáo viên phụ trách xem được tổng hợp, người không có quyền không thấy dữ liệu bằng URL trực tiếp, bài Exam chưa công bố không lộ đáp án. Kiểm tra tên dài và lớp có nhiều bài tập.

### PR 4 · Các danh sách còn lại

**Chờ nghiệm thu** trên nhánh tích hợp `base`. Đã cập nhật năm nhóm màn hình bên dưới và viết test cho URL Analytics, Family, thứ tự môn và lịch sử Arcade. Cần chạy test và kiểm tra Back, tải lại, bàn phím và cờ Arcade trên trình duyệt.

- Heatmap dùng `subjectId=default` khi bỏ chọn môn để quay về môn của lớp. API hiện dùng môn của lớp khi không truyền ID. Muốn xem tất cả môn trong lớp đã gắn môn cần bổ sung lựa chọn ở API.
- Admin cho phép đổi thứ tự khi đã chọn khối và đang xem toàn bộ môn hoạt động trong khối. Nút lên và xuống dùng cùng một thao tác cho chuột và bàn phím. Kiểm tra môn trùng thứ tự và hai môn ở ranh giới trang.
- Lịch sử Arcade chỉ lọc theo chủ đề. Tìm theo tên trên toàn bộ lịch sử cần hỗ trợ tìm kiếm phía server.

| Màn hình | Việc cần làm | Kiểm tra riêng |
| --- | --- | --- |
| Subjects, Subject detail, All quizzes | [ ] Dùng toolbar chung, giữ môn, sort và các filter mà API hỗ trợ | Link mở đúng phạm vi, Clear filters không làm mất môn của route |
| My learning, Heatmap | [ ] Đưa môn vào URL và query key, tránh toast trùng với lỗi inline | Đổi lớp hoặc môn nhanh không hiện dữ liệu cũ |
| Family | [ ] Tách empty state, chuẩn hóa danh sách liên kết và menu theo vai trò | Không hiển thị thao tác thu hồi bị cấm cho tài khoản con được quản lý |
| Admin curriculum | [ ] Giữ tab và cấp đang chọn trong URL, xóa lựa chọn con khi đổi cấp cha | Không gửi ID môn hoặc chủ đề cũ, hỗ trợ sắp xếp bằng chuột và bàn phím |
| Arcade history | [ ] Giữ bộ lọc chủ đề và trang đang có, dùng toolbar và token chung | Thử cả khi tắt và bật cờ, không trộn với lịch sử Solo |

**Đạt khi** tải lại và Back giữ đúng trạng thái, mỗi danh sách có loading, lỗi kèm Retry, dữ liệu trống và không khớp bộ lọc. Ghi rõ trường nào cần mở rộng API trước khi thêm control.

### PR 5 · Header, trạng thái và phản hồi

**Chờ nghiệm thu trên `base`**. Đã chuyển thao tác cấp trang vào header, đưa điều khiển phiên live cạnh câu hỏi, bổ sung nhãn trạng thái, xử lý lỗi form và hoàn tác bỏ lưu trong Library. PR 2–4 đã được lưu tại `759a88b6`.

- Kiểm tra thao tác Undo gần nhất trong tab Saved khi bấm liên tiếp, khi request thất bại và khi một tab khác đã lưu lại quiz. Chỉ hiện Undo khi lần ghi trả về `isSaved=false`.
- Client kiểm tra trạng thái trước mỗi lần đảo trạng thái. Hai tab vẫn có thể cùng ghi sau khi cả hai đã đọc. Để loại bỏ hoàn toàn tình huống này, API cần hỗ trợ đặt trạng thái đích hoặc kiểm tra phiên bản khi ghi.
- Kiểm tra focus sau khi form hết trạng thái disabled, tiêu đề 403/404 và bố cục header ở 320 px. Chưa chạy bộ test hay nghiệm thu trình duyệt.

- [ ] Rà PageHeader đã có tại Quiz detail, Quiz results, Host session, Arcade và Admin curriculum. Đưa hành động cấp trang về header, giữ tối đa một hành động chính. Giữ nút điều khiển câu hỏi cạnh nội dung khi host đang phát trực tiếp.
- [ ] Ánh xạ trạng thái sang nhãn và StatusBadge cho lớp, bài tập, bài nộp, session report và curriculum. Kiểm tra cả chế độ card. Không hiển thị enum thô.
- [ ] Dùng `ConfirmDialog.errorMessage` cho thao tác Family. Form có lỗi inline dùng `skipGlobalError` theo quy ước, focus trường lỗi đầu tiên. Đồng bộ nội dung 403/404 trong shell với trang lỗi độc lập.
- [ ] Library luôn có đường tạo quiz trên màn hẹp. Với bỏ lưu, chỉ hiển thị Undo sau khi ghi thành công. Kiểm tra trạng thái mới nhất trước khi gọi lại API toggle để tránh đảo sai khi bấm hai lần hoặc thay đổi ở tab khác.

**Đạt khi** mỗi lỗi chỉ hiện một lần, menu đúng quyền, nút chính không bị che khi tiêu đề dài và thao tác hoàn tác không tạo request trùng.

## PR 6 · Nghiệm thu trước phát hành

- [ ] **Studio và Settings.** Rời trang khi còn trong 900 ms chờ lưu, đang lưu, lưu lỗi và xung đột 409. Kiểm tra giữ nội dung khi sửa tiếp trong lúc lưu và khi hủy điều hướng. Settings phải tiếp tục cảnh báo nếu chỉ một trong hai form đã lưu.
- [ ] **Xuất bản.** Tạo đáp án trùng, sửa từ checklist, Preview, xác nhận đúng phiên bản, kiểm tra cả publish đồng bộ và chạy nền. Discard giữ visibility. Lượt đang làm và bài đã giao giữ phiên bản ban đầu.
- [ ] **Quay về danh sách.** Mở Studio từ Library và Manage quizzes, lọc Draft rồi publish dòng cuối trang cuối. Kiểm tra breadcrumb, sidebar, Back, focus dòng gần nhất và trang hợp lệ.
- [ ] **All results.** Lọc theo nguồn và kết quả, duyệt qua ranh giới trang rồi đóng drawer. Kiểm tra thứ tự khi trùng điểm, CSV chỉ chứa dòng đã chọn, đổi trang hoặc filter xóa lựa chọn. Đo dung lượng và thời gian tải 100 dòng trước khi quyết định có cần DTO rút gọn.
- [ ] **Question bank.** Chọn câu ở hai trang cùng môn, hủy rồi nhập lại. Kiểm tra không nhân đôi khi retry, giữ đúng môn và không mất lựa chọn khi đổi trang trong lần nhập.
- [ ] **Responsive và accessibility.** Kiểm tra 320, 390 × 844, 768, 1024, 1280 × 633 và 1440 px ở sáng/tối. Kiểm tra zoom 200%, Tab, Escape, hover, cảm ứng và tiêu đề dài. Theo CR-07, chuyển bảng trên 5 cột sang card dưới 1024 px và bảng còn lại dưới 768 px, trừ ma trận cần giữ đối chiếu hàng/cột.
- [ ] **Bằng chứng.** Ghi route, vai trò, dữ liệu mẫu, kích thước, kết quả và ảnh cho từng màn đã đổi. Đính kèm kết quả CI liên quan, cập nhật [KB](../kb/README.md) và kiểm tra lại liên kết. Sau deploy, xác minh đúng bản build trên Azure và API trước khi đóng kế hoạch.

## Phạm vi cần quyết định riêng

Cấp thêm lượt làm bài, xuất toàn bộ dữ liệu ngoài trang đang chọn, mở quyền xem từng đáp án cho giáo viên và giới hạn tần suất autosave phía server cần quyết định nghiệp vụ hoặc số liệu sử dụng. Giữ nguyên hành vi hiện tại trong sáu PR trên.
