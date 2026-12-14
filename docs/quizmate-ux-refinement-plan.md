# Kế hoạch cải thiện trải nghiệm quản lý QuizMate

**Đề xuất ngày 14/12/2026 · Chưa triển khai**

Mục tiêu là giúp người soạn tìm câu hỏi, hoàn thành bản nháp và xuất bản mà không mất công việc đang làm. Khi kiểm tra kết quả, admin có thể duyệt nhiều lượt liên tiếp và quay về đúng danh sách vừa lọc.

## 1. Cách dùng bộ tài liệu

- [Kế hoạch UX thống nhất toàn ứng dụng](ux-consistency-plan.md) quy định phạm vi từng route và thứ tự G0–G4. Tài liệu này chi tiết hóa các luồng quản lý, bổ sung tiêu chí nghiệm thu và đối chiếu API. G2a–G2d là các bước trong G2.
- Mở [mẫu HTML tương tác](<QuizMate — authoring and publish flow.html>) bằng trình duyệt. Chọn từng trang trong bảng dưới để đối chiếu. Dữ liệu, quyền và nút mô phỏng trong mẫu cần đối chiếu với API thực tế.
- [Design system](design-system/README.md) và [CR-01–CR-17](design-system/consistency-rules.md) quyết định cách trình bày. Dùng token hiện có, giữ vùng chạm tối thiểu 44px. Các màn ngoài ba trang mẫu là đề xuất mới, cần review trước khi áp dụng rộng.

| Trang trong HTML | Thao tác cần đối chiếu | Đặc tả và giai đoạn |
| --- | --- | --- |
| Quiz studio | Sửa đáp án, đợi lưu, mở checklist, đi tới lỗi, sửa và xuất bản | [Studio, mục 6](ux-consistency-plan.md#6-quiz-studio-draft-và-publish), G4 |
| All results | Tìm, lọc, bỏ chip, chọn dòng, xem chi tiết và chuyển lượt | [§3.2](ux-consistency-plan.md#32-trang-danh-sách--cr-19-cr-20-cr-21), G2a–G2b |
| States and micro-details | So trạng thái đang lưu, lỗi, Retry, lý do tắt Publish và phản hồi sau thao tác | [§3](ux-consistency-plan.md#3-pattern-chung), áp dụng xuyên suốt |

## 2. Những thay đổi ưu tiên

Khảo sát trên bản đang chạy ngày 14/12. Số đo là mốc để so lại trên cùng kích thước màn hình.

| Hiện trạng | Thay đổi đề xuất | Kết quả cần quan sát |
| --- | --- | --- |
| 1280 × 633, mục Admin đang dùng nằm ngoài vùng nhìn thấy của sidebar | Đưa mục đang mở vào vùng nhìn thấy, giữ đúng nhóm khi mở chi tiết | Biết mình đang ở đâu và quay lại đúng nguồn |
| All results giữ từ khóa và trang nhưng phải quay lại danh sách sau mỗi lượt | Giữ danh sách khi mở drawer, có nút trước và sau | Xem 4 lượt đã lọc bằng 1 lần mở và 3 lần chuyển |
| 390 × 844, card đầu bắt đầu ở khoảng y=392 | Giữ tìm kiếm, thu Source và Sort vào hàng công cụ | Thấy trọn hai card đầu phía trên thanh điều hướng với dữ liệu mẫu ngắn |
| 1280 × 633, tiêu đề Questions ở khoảng y=535 | Thu bộ chọn môn và điều kiện phụ, đưa phạm vi câu hỏi lên đầu | Thấy ít nhất 3 câu ngắn khi có dữ liệu và bộ lọc đang thu |
| Question bank mặc định My questions nhưng Clear filters chuyển sang All accessible questions | Tách đổi phạm vi khỏi xóa điều kiện | Người dùng chủ động chọn khi muốn mở rộng nguồn |

Học từ Cleeksy cách đặt công cụ sát dữ liệu, mở chi tiết tại chỗ và chỉ hiện thao tác hàng loạt khi có lựa chọn. Giữ tìm kiếm nhiều trường mặc định của QuizMate. Giữ trải nghiệm học, làm bài, Arcade và trang tổng kết của học sinh ngoài phạm vi đợt này.

## 3. Thứ tự triển khai

| Bước | Ưu tiên | Phạm vi bàn giao | Phụ thuộc |
| --- | --- | --- | --- |
| G0 | P0 | CR-18–27 và component chung theo [mục 3.9](ux-consistency-plan.md#39-component-dùng-chung-cần-thêm-hoặc-sửa). Dùng All results làm ví dụ đầu tiên trong gallery | Design system |
| G1 | P0 | Chặn rời bản nháp chưa lưu, tách trạng thái trống, tooltip, lỗi và phản hồi | G0 |
| G2a → G2b | P0 | Toolbar, phân trang, drawer, chuyển lượt và xuất phần đã chọn ở All results | G0–G1 |
| G2c | P0 | Question bank và chọn câu để nhập vào Studio | G1 và hành vi lọc từ G2a |
| G2d | P1 | Manage quizzes và Library, sau đó các danh sách theo [ma trận trang](ux-consistency-plan.md#4-áp-dụng-theo-trang) | G2a–G2c |
| G3 | P0 | Sửa nguồn điều hướng, PageHeader, StatusBadge và hành động trên dòng | G2 |
| G4 | P0 | Tự lưu, checklist, xuất bản và đồng bộ thao tác nhập câu với phiên bản nháp | G1–G3 và backend ở mục 6 của kế hoạch chung |
| Sau G4 | P2 | Ghim trang, nhóm dữ liệu, chọn cột, lưu chế độ xem | Đánh giá lại sau khi dùng G2 với dữ liệu nhiều trang |

### G2a · Danh sách All results

- Ở G3, giữ các nhóm Learn, Teach, Create, Admin và điều kiện quyền trong [nav-groups.ts](../frontend/src/layouts/app-layout/nav-groups.ts). Đưa mục đang chọn vào vùng nhìn thấy khi đổi route, cho phép thu nhóm khác. Giữ bottom navigation trên mobile. Chưa thêm bộ chuyển vai trò.
- Header gồm All results và tổng số lượt. Bỏ menu chỉ chứa Refresh. Một hàng bên dưới chứa Search, Filter kèm số điều kiện và Sort. Trên mobile, Filter mở sheet. Hiện chip cho điều kiện đang áp dụng. Xóa từng chip hoặc Clear all giữ sort và số dòng mỗi trang.
- Giữ query hiện tại. Thay search, source, kết quả, sort hoặc pageSize đưa về trang 1. Khôi phục được từ URL sau reload. Tránh tạo một mục lịch sử cho từng ký tự.
- Footer có khoảng dòng, tổng số, chọn số dòng, nhập trang và trước/sau. Xử lý trang vượt giới hạn sau khi dữ liệu thay đổi bằng cách quay về trang hợp lệ cuối cùng.
- Phân biệt đang tải lần đầu, cập nhật danh sách, lỗi có Retry, chưa có lượt và lọc không khớp. Không hiển thị trạng thái trống trong lúc chờ request.

### G2b · Duyệt kết quả và thao tác hàng loạt

- Mở dòng từ danh sách bằng chuột hoặc bàn phím. Đổi URL sang `/admin/results/:resultId` kèm query. Giữ danh sách phía sau, đánh dấu dòng đang xem. Mở URL trực tiếp hoặc chọn Open full page thì hiển thị trang chi tiết độc lập có link về danh sách.
- Drawer rộng 560px trên desktop, toàn màn hình khi thiếu chỗ. Đầu drawer gồm tên học sinh, quiz, lượt, thời điểm nộp và nút điều hướng. Dùng ScoreBand gọn và Question review theo CR-11. Đề xuất cho phép lọc câu sai và bỏ trống ngay từ số đếm.
- Previous/Next theo đúng thứ tự đã lọc, kể cả qua ranh giới trang. Tắt ở hai đầu. Thay mục lịch sử khi chuyển lượt để Back đóng drawer một lần. Khi đóng, khôi phục trang chứa lượt cuối cùng, scroll và focus. Escape chỉ đóng lớp trên cùng. Lỗi tải chi tiết có Retry và Close, giữ nguyên danh sách.
- Checkbox không mở drawer. Header chỉ chọn trang hiện tại, có trạng thái chọn một phần. Xóa lựa chọn khi đổi tập kết quả, trang, cỡ trang hoặc sort. Thanh thao tác ghi rõ số dòng đã chọn. Chỉ hiển thị lựa chọn khi có hành động khả dụng.
- Đợt đầu đề xuất Export selected từ các dòng đã tải và được phép xem, chỉ gồm cột danh sách. Giữ Export CSV toàn bộ kết quả và Allow a retake ngoài đợt đầu cho tới khi chốt phạm vi và API.

### G2c · Question bank và nhập câu hỏi

- Trang độc lập có My questions và All accessible questions. Giữ Search và nút New question dễ thấy. Đưa curriculum → grade → subject → topic vào bộ chọn thu gọn. Đổi cấp cha xóa lựa chọn con không còn hợp lệ. Tìm tag bằng cú pháp `#tag` trong Search. Đưa question type và cognitive level vào Filter. Lưu bộ lọc trên URL.
- Khi phạm vi cá nhân trống và không lọc, đề xuất New question hoặc Browse accessible questions. Khi có điều kiện, hiển thị Clear filters, giữ phạm vi. Khi môn được cố định bởi Studio, thông báo rõ nếu môn đó chưa có câu hỏi.
- Click câu hỏi để preview và quay về đúng vị trí. Giữ đường vào chỉnh sửa hiện có cho người có quyền. Trong luồng Import questions from bank, giữ môn của quiz, số câu đã chọn và lựa chọn qua các trang theo ID. Hủy không thay đổi draft. Giữ thứ tự lưu nháp → nhập bằng draftVersion → tải lại trong [ImportDialog](../frontend/src/features/question-bank/containers/import.container.tsx). Ở G4, đợi tự lưu hoàn tất trước khi nhập, đưa focus tới câu vừa thêm và cập nhật checklist.
- Dùng lại [BankList](../frontend/src/features/question-bank/containers/list.container.tsx) cho hai ngữ cảnh. Không áp quy tắc xóa lựa chọn khi đổi trang của All results vào quá trình chọn câu cho đề.

### G2d · Mở rộng sau khi duyệt hai màn đầu

| Màn hình | Áp dụng | Giữ riêng |
| --- | --- | --- |
| [Manage quizzes](../frontend/src/features/quizzes/containers/admin-quizzes.container.tsx) | Toolbar, chip Status và Visibility, footer, đường về từ Studio | Quyền quản trị, hành động theo trạng thái, sort hiện tại |
| [Library](../frontend/src/features/library/containers/library.container.tsx) | Khôi phục tab và bộ lọc sau khi xem hoặc sửa quiz | Mine, Saved, Results, Sessions và hành động riêng từng tab |

Dùng các thành phần sẵn có trong [shared/ui](../frontend/src/shared/ui). Dùng `useListParams`, `ListToolbar`, `DetailDrawer` và `Pagination` từ G0. Giữ ánh xạ query nghiệp vụ và quyền trong từng feature. Nếu bổ sung Group by sau này, nhóm trên toàn tập đã lọc trước khi phân trang.

### G3–G4 · Từ danh sách tới xuất bản

1. Mở Studio từ Library hoặc Manage quizzes. Ghi nhớ đường dẫn nội bộ hợp lệ, tab, query và dòng xuất phát. Breadcrumb và mục đang chọn phải cùng trỏ về nguồn đó. Khi vào trực tiếp, dùng Library nếu người dùng có quyền.
2. Sửa nội dung. Trong 0,9 giây chờ tự lưu, người dùng rời trang vẫn được cảnh báo. Nếu đang lưu mà có sửa tiếp, giữ bản mới nhất và lưu tiếp với phiên bản vừa được xác nhận. Tránh để phản hồi cũ ghi đè nội dung mới. Khi xung đột, giữ luồng xử lý draft hiện có.
3. Chỉ bật Publish khi có bản nháp đã lưu cần xuất bản. Nếu còn lỗi, mở checklist và đưa focus tới đúng trường. Sau khi sửa, kiểm tra lại phía server trước khi xác nhận. Giữ nguyên bản đề của lượt đang làm.
4. Sau khi xuất bản, cập nhật trạng thái, giờ xuất bản và dữ liệu danh sách liên quan. Khi quay lại, khôi phục vị trí. Nếu quiz vừa đổi trạng thái nên không còn khớp bộ lọc, giữ bộ lọc và đưa focus tới dòng gần nhất.

Ba câu hỏi về giới hạn tự lưu, thời điểm xác nhận và viền lỗi vẫn theo [mục 8 của kế hoạch gốc](ux-consistency-plan.md#8-câu-hỏi-còn-mở).

## 4. Chênh lệch giữa mẫu và code cần xử lý

| Điểm | Quyết định đề xuất |
| --- | --- |
| Mẫu ghi kết quả của quiz đang dạy hoặc sở hữu | [ResultQueryService](../backend/QuizMate.Application/Results/Queries/Results/ResultQueryService.cs) giới hạn All results cho Admin. Giữ giới hạn này và sửa mô tả theo đúng phạm vi. |
| Mẫu có Live session | Dùng [ResultSource](../backend/QuizMate.Domain/Enums/ResultEnums.cs) hiện có gồm Solo, Assignment, SmartPractice, Retry. Giữ cả Highest score. Sort theo điểm thô như API hiện tại. |
| Filter Passed / Not passed | [ListAllResultsRequest](../backend/QuizMate.Contracts/Results/Requests/ListAllResultsRequest.cs) đã hỗ trợ search, source, sort và phân trang. Bổ sung `bool? IsPassed`, lọc theo giá trị của lượt trước khi đếm và phân trang. Giữ thứ tự phụ theo ID. Không suy ra từ mốc 70% trong mẫu. |
| Mẫu chọn 20, 50, 100 | [PagingRequest](../backend/QuizMate.Contracts/Common/PagingRequest.cs) mặc định 10, tối đa 100. FE gửi rõ 20/50/100 theo mẫu, mặc định 20. Giữ mặc định API cho client cũ. Truyền pageSize xuyên suốt [model](../frontend/src/features/quizzes/models/admin.ts), [container](../frontend/src/features/quizzes/containers/admin-results.container.tsx) và [AdminTable](../frontend/src/features/quizzes/views/admin-table.view.tsx). Kiểm tra kích thước response trước khi bật 100 vì danh sách dùng ResultResponse có quiz và đáp án. |
| Drawer và trang riêng cùng URL | [Router](../frontend/src/app/router.tsx) giữ route hiện có. Dùng trạng thái điều hướng để nhận biết mở từ danh sách. Dùng lại phần hiển thị chi tiết và giữ quy tắc ẩn điểm, đáp án. |
| Allow a retake | Cần chốt quyền, loại lượt hợp lệ, hạn làm lại và phản hồi cho từng dòng. `CanRetryMissed` của học sinh không đại diện cho quyền cấp lượt mới của admin. |

## 5. Nghiệm thu khi triển khai

- [ ] Từ Manage quizzes và Library, sửa rồi rời Studio trong lúc chờ lưu, khi lưu lỗi và khi xung đột. Không mất nội dung, breadcrumb và mục sidebar đúng nguồn.
- [ ] Soạn câu có đáp án trùng, sửa từ checklist rồi xuất bản. Kiểm tra trạng thái theo cả ba trang mẫu và xác nhận lượt đang làm giữ đề cũ.
- [ ] Lọc All results, mở dòng cuối trang, chuyển sang trang sau, đóng drawer rồi tải lại. Đúng query, đúng trang, tổng số và thứ tự ổn định kể cả khi nhiều lượt bằng điểm.
- [ ] Chọn vài dòng, xuất đúng các dòng đã chọn, đổi filter không còn lựa chọn cũ. Mở link trực tiếp bằng tài khoản không có quyền không hiển thị dữ liệu quản trị.
- [ ] Phân biệt ngân hàng cá nhân trống và lọc không khớp. Chọn câu từ hai trang, hủy rồi nhập lại, không bị nhân đôi hoặc mất môn đang soạn.
- [ ] So ở 320px, 390 × 844, 768px, 1024px và 1280 × 633, cả sáng và tối. Theo CR-07, bảng trên 5 cột chuyển sang card dưới 1024px, các bảng khác dưới 768px. Kiểm tra tiêu đề dài, focus, Escape, thao tác cảm ứng và hai mốc mật độ ở mục 2.
