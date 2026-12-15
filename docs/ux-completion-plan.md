# QuizMate · Kế hoạch hoàn tất UX

**14/12/2026 · Nhánh `base` · PR 1–5 đã triển khai đến `4e570090`. PR 6 đang nghiệm thu local.** Đây là kế hoạch triển khai và nghiệm thu. Các ô chưa đánh dấu bên dưới biểu thị công việc còn lại hoặc cần xác minh.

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

**Đã kiểm tra một phần trên `base`**. Hover sidebar thu gọn hiển thị đúng tooltip Question bank. Đã thêm code và test cho gallery và xác nhận ngừng kích hoạt. Cần chạy test, kiểm tra thiết bị và thử cả End Session lẫn Finish and Show Results ở câu cuối. Trong lúc chờ API, thử nhấn hai lần. Sau lỗi, thử xác nhận lại và kiểm tra số request.

- [ ] Bổ sung ví dụ vào [UI gallery](../frontend/src/app/ui-gallery.page.tsx) cho `IconButton`, `ListToolbar`, `DetailDrawer` và trạng thái disabled, loading, không có dữ liệu, không khớp bộ lọc. Có test cho tên truy cập, focus và Escape.
- [ ] Thay các nút chỉ có biểu tượng dùng `size="icon"` trực tiếp trong Studio, Library, curriculum management và quiz bằng [IconButton](../frontend/src/shared/ui/icon-button.tsx). Truyền `label`, `disabledReason` khi cần. Kiểm tra cả nút hiện mật khẩu tại Login, Register và Join nếu có.
- [ ] Rà ba chỗ dùng `@ui-sdk/react/button` trực tiếp trong subject form, quiz reviews và answer input. Dùng nút chung phù hợp. Giữ `aria-pressed`, thao tác bàn phím và bố cục ô đáp án khi làm bài.
- [ ] Trong [Host session](../frontend/src/features/quiz-sessions/containers/host-session.container.tsx), chuyển End session từ gọi API trực tiếp sang `ConfirmDialog`. Áp dụng tương tự cho Deactivate trong quản lý chương trình học nếu còn thiếu. Hủy hoặc Escape không gửi request, bấm liên tiếp chỉ gửi một lần, lỗi giữ dialog mở và hiển thị một thông báo.

**Đạt khi** có thể thao tác bằng bàn phím và cảm ứng, đọc được lý do nút bị tắt, không thể vô tình kết thúc buổi học. Kiểm tra hover chuột thật cho tooltip trên sidebar thu gọn, ngoài test bàn phím và cảm ứng.

### PR 2 · Classrooms và Assignments

**Đã kiểm tra bố cục** của Classrooms và Assignments trên `base`. Đã thêm truy vấn theo tiêu đề, bộ lọc URL, tìm thành viên và test hồi quy. Kiểm tra lại bằng Back sau khi mở chi tiết, chuyển Teaching/Enrolled và đổi cỡ trang từ 50 về 20. So sánh kết quả trang 2 với API cho cả hai danh sách bài tập.

- [ ] Dùng [useListParams](../frontend/src/shared/hooks/use-list-params.ts), [ListToolbar](../frontend/src/shared/ui/list-toolbar.tsx) và Pagination cho danh sách lớp, bài tập cá nhân và bài tập trong lớp. Giữ query hiện có khi chuyển tab. Thay điều kiện hoặc cỡ trang đưa về trang 1. Search dùng replace khi gõ, Back khôi phục truy vấn trước khi mở chi tiết.
- [ ] [AssignmentsContainer](../frontend/src/features/assignments/containers/assignments.container.tsx) còn giữ page bằng state và dùng 12 dòng. Chuyển sang URL, mặc định 20, tùy chọn 50/100. Truyền page, pageSize, status, mode và search xuyên suốt container, query key, hook và [API client](../frontend/src/features/assignments/api/assignments.api.ts).
- [ ] [ListAssignmentsRequest](../backend/QuizMate.Contracts/Assignments/Requests/AssignmentRequests.cs) đã có Status và Mode. Thêm Search tùy chọn theo tiêu đề cho cả hai truy vấn của [AssignmentQueryService](../backend/QuizMate.Application/Assignments/Queries/Assignments/AssignmentQueryService.cs). Trim từ khóa, giữ giới hạn lớp và đối tượng được giao, lọc trước khi đếm và phân trang, thêm ID làm khóa phụ nếu cần. Giữ mặc định của API khi client cũ không truyền tham số.
- [ ] Kiểm tra danh sách thành viên và nhóm trong lớp. Giữ Approve làm hành động nhanh, đưa hành động phụ vào RowActions, yêu cầu xác nhận trước khi loại thành viên. Tách trạng thái lớp chưa có thành viên với tìm kiếm không khớp.

**Đạt khi** mở lại URL đã lọc ở trang 2 cho đúng tổng số và thứ tự. Test cả tiêu đề trùng, tìm kiếm không khớp, học sinh ngoài nhóm và người ngoài lớp. Không lọc riêng dữ liệu của trang đang mở.

### PR 3 · Bài nộp và bảng điểm

**Chờ nghiệm thu chức năng** trên `base`. Đã nối drawer và trang tổng hợp với danh sách được cấp quyền, thêm tìm kiếm theo học sinh, lọc trạng thái và chuyển bảng điểm sang DataTable. Đã viết test cho điều hướng, quyền truy cập, điểm trống và tiêu đề bảng. Cần chạy test và kiểm tra thủ công Back, thay đổi quyền trong lúc mở drawer, bài Exam và cuộn trên điện thoại.

- [ ] Dùng [SubmissionsView](../frontend/src/features/assignments/views/scores.view.tsx) và [DetailDrawer](../frontend/src/shared/ui/detail-drawer.tsx). Đề xuất route `/assignments/:assignmentId/submissions/:studentId`. Chọn dòng mở drawer trên danh sách, truy cập trực tiếp mở trang đầy đủ dùng chung nội dung.
- [ ] Mỗi dòng hiện là [tổng hợp theo học sinh](../frontend/src/features/assignments/models/response/assignment.response.ts). Hiển thị số lượt, điểm tốt nhất, điểm tối đa, lần nộp cuối và tình trạng trễ theo dữ liệu được trả về. Không suy ra điểm 0 khi chưa có điểm. Phân biệt NotAssigned, NotStarted, Submitted và Late.
- [ ] Lấy dữ liệu từ danh sách submissions mà người dùng được phép đọc. [ResultQueryService](../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs) chỉ cho admin hoặc người làm bài đọc chi tiết lượt. Không dùng route admin cho giáo viên. Nếu cần xem từng đáp án, tách yêu cầu API và quy tắc công bố kết quả để duyệt riêng.
- [ ] Previous/Next theo thứ tự đang lọc. Đóng bằng Escape hoặc Back trả focus về dòng mở. Khi mất quyền, đổi lớp hoặc đổi bài, xóa nội dung cũ khỏi màn hình. Với gradebook, dùng DataTable nếu giữ được tiêu đề hàng/cột và phân biệt được ô không được giao. Bảng rộng chỉ cuộn bên trong vùng bảng.

**Đạt khi** giáo viên phụ trách xem được tổng hợp, người không có quyền không thấy dữ liệu bằng URL trực tiếp, bài Exam chưa công bố không lộ đáp án. Kiểm tra tên dài và lớp có nhiều bài tập.

### PR 4 · Các danh sách còn lại

**Đã kiểm tra một phần** bố cục Subjects, All quizzes, My learning, Family và Admin curriculum trên `base`. Đã cập nhật năm nhóm màn hình bên dưới và viết test cho URL Analytics, Family, thứ tự môn và lịch sử Arcade. Cần chạy test và kiểm tra Back, tải lại, bàn phím và cờ Arcade trên trình duyệt.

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

**Đã kiểm tra một phần trên `base`**. Library hiện nút tạo trên mobile. Undo khôi phục quiz sau khi tải lại. Đã chuyển thao tác cấp trang vào header, đưa điều khiển phiên live cạnh câu hỏi, bổ sung nhãn trạng thái, xử lý lỗi form và hoàn tác bỏ lưu trong Library. PR 2–4 đã được lưu tại `759a88b6`.

- Kiểm tra thao tác Undo gần nhất trong tab Saved khi bấm liên tiếp, khi request thất bại và khi một tab khác đã lưu lại quiz. Chỉ hiện Undo khi lần ghi trả về `isSaved=false`.
- Client kiểm tra trạng thái trước mỗi lần đảo trạng thái. Hai tab vẫn có thể cùng ghi sau khi cả hai đã đọc. Để loại bỏ hoàn toàn tình huống này, API cần hỗ trợ đặt trạng thái đích hoặc kiểm tra phiên bản khi ghi.
- Kiểm tra focus sau khi form hết trạng thái disabled, tiêu đề 403/404 và bố cục header ở 320 px. Chưa chạy bộ test tự động.

- [ ] Rà PageHeader đã có tại Quiz detail, Quiz results, Host session, Arcade và Admin curriculum. Đưa hành động cấp trang về header, giữ tối đa một hành động chính. Giữ nút điều khiển câu hỏi cạnh nội dung khi host đang phát trực tiếp.
- [ ] Ánh xạ trạng thái sang nhãn và StatusBadge cho lớp, bài tập, bài nộp, session report và curriculum. Kiểm tra cả chế độ card. Không hiển thị enum thô.
- [ ] Dùng `ConfirmDialog.errorMessage` cho thao tác Family. Form có lỗi inline dùng `skipGlobalError` theo quy ước, focus trường lỗi đầu tiên. Đồng bộ nội dung 403/404 trong shell với trang lỗi độc lập.
- [ ] Library luôn có đường tạo quiz trên màn hẹp. Với bỏ lưu, chỉ hiển thị Undo sau khi ghi thành công. Kiểm tra trạng thái mới nhất trước khi gọi lại API toggle để tránh đảo sai khi bấm hai lần hoặc thay đổi ở tab khác.

**Đạt khi** mỗi lỗi chỉ hiện một lần, menu đúng quyền, nút chính không bị che khi tiêu đề dài và thao tác hoàn tác không tạo request trùng.

## PR 6 · Nghiệm thu trước phát hành

**Đã nghiệm thu một phần trên Docker local. Chưa đủ điều kiện đóng PR 6.** Xem [báo cáo từng ca](ux-pr6-qa.md). Các ô đã đánh dấu chỉ áp dụng cho tình huống đã quan sát.

- [x] **Studio và Settings.** Chặn rời trang trong 900 ms chờ lưu, khi đang lưu offline và khi xung đột hai tab. Escape giữ nội dung. Reload draft lấy bản mới. Settings vẫn cảnh báo sau khi lưu một trong hai form.
- [x] **Studio · lỗi ghi.** Chặn riêng yêu cầu tạo nháp, hủy điều hướng bằng Escape, Retry save rồi tải lại nháp #21 vẫn giữ nội dung.
- [x] **Xuất bản.** Checklist đưa focus đến đáp án trùng. Sửa đáp án, Preview, xác nhận Publish và Discard giữ quiz riêng tư.
- [x] **Publish đồng bộ.** Quiz riêng tư #21 trỏ đến bản #44, khớp tracking Succeeded và không có job nền.
- [x] **Publish nền và xung đột.** Quiz #43 có 51 câu. Job #239 tạo #46, tab khác sửa trong lúc chạy nhận 409 khi tự lưu và giữ nội dung. Job #240 tạo #47.
- [x] **Bài đã giao.** Sau khi quiz #48 chuyển sang #50, bài giao #8 vẫn dùng #49. Student làm bài và xem kết quả #101 đúng bản cũ.
- [x] **Studio.** Job #252 hoàn tất, trạng thái Published hiển thị ngay trên trang và không có toast che đáp án.
- [x] **Assignment.** Kiểm tra Student ở #8 và danh sách, thấy “1 attempt used” và “1 of 2 attempts used”.
- [x] **Quay về danh sách.** Breadcrumb từ Studio khôi phục tìm kiếm PR6 và focus đúng dòng trong Library và Manage quizzes.
- [x] **Library · Back.** Publish dòng duy nhất trang 2 rồi Back giữ Draft, về trang 1 và focus dòng 20. Sidebar mở Library mặc định.
- [ ] **Phân trang.** URL Draft cũ tự về trang hợp lệ. Còn kiểm tra lại chuỗi Back → Forward → sidebar → Back → breadcrumb và focus sau khi mất dòng.
- [x] **All results.** Lọc nguồn và kết quả, Next/Previous qua ranh giới trang với 21 lượt cùng điểm. CSV chỉ chứa hai dòng đã chọn. Đổi trang hoặc nguồn xóa lựa chọn.
- [x] **All results · drawer.** Khi tooltip mở, Escape đóng tooltip trước rồi mới đóng drawer ở lần tiếp theo. Back đóng cả hai và trả focus đúng dòng. Đã kiểm tra vòng Tab trong drawer #15.
- [x] **All results · 100 dòng.** JSON 199.630 byte, trung vị 25 ms nhận phản hồi và 127 ms đến khi DOM đủ dòng trong 5 lần đổi từ 20 lên 100 trên local. Đề xuất DTO danh sách rút gọn, giữ chi tiết cho drawer.
- [x] **Question bank.** Chọn qua hai trang cùng môn, hủy, mở lại, nhập lại và Reload draft không nhân đôi hai câu đã chọn.
- [x] **Nhập từ ngân hàng.** Nháp #53 và #54 đều Ready với đúng hai câu sau tự lưu, bao gồm luồng thử lại khi mất kết nối.
- [x] **Responsive.** Đo 12 trang ở 320×700, 390×844, 768×1024, 1024×768, 1280×633 và 1440×900 trong sáng và tối. Không tràn ngang tài liệu. All results hiện card ở 768 và bảng ở 1024. Đã thử hover sidebar và nộp lại liên tiếp trên mobile sau sửa lỗi toast.
- [x] **CR-07 · My Results.** Thẻ tại 768 và 1023 px, bảng ở 1024 px. Back trả focus đúng link kết quả #100.
- [x] **Làm bài ở màn ngang.** B và ArrowDown đưa đáp án vào vùng nhìn tại 667×320, có khoảng trống trước thanh dưới.
- [x] **Question bank · Edit.** Save, Cancel và Close trong vùng nhìn ở 568×320 kể cả khi focus đáp án cuối.
- [x] **Zoom 200% · đo chiều rộng.** Chromium hiển thị 631×284 CSS px, 12 trang Admin và hai màn Studio, làm quiz không tràn ngang tài liệu. Vẫn có lỗi trong biểu mẫu và vùng cuộn.
- [x] **Create Subject.** Điền mỗi tên rồi gửi đưa focus về Curriculum và báo cần chọn chương trình trước.
- [x] **New question.** Ở zoom 200%, Save, Cancel và Close đều nằm trong vùng nhìn.
- [ ] Tiếp tục Tab, Escape và cảm ứng ngoài các ca đã ghi trong báo cáo. Xác minh các bảng mới chỉ rà mã nguồn, trừ ma trận cần giữ đối chiếu hàng và cột.
- [x] **Bằng chứng local.** Đã lưu báo cáo, 169 ảnh và CSV. Đã cập nhật KB.
- [x] **Frontend local 15/12.** Vitest đạt 323/323 trong 85 file. TypeScript và Vite production build thành công với API local. KB check không có lỗi hoặc cảnh báo.
- [ ] Kiểm tra liên kết, đính kèm CI. Sau deploy, xác minh đúng bản build trên Azure và API.

## Phạm vi cần quyết định riêng

Cấp thêm lượt làm bài, xuất toàn bộ dữ liệu ngoài trang đang chọn, mở quyền xem từng đáp án cho giáo viên và giới hạn tần suất autosave phía server cần quyết định nghiệp vụ hoặc số liệu sử dụng. Giữ nguyên hành vi hiện tại trong sáu PR trên.
