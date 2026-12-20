# PR 6 · Nghiệm thu local ngày 14/12/2026

**Đạt một phần trên local.** [Checklist PR 6](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/ux-completion-plan.md#pr-6--nghiệm-thu-trước-phát-hành) tách các ca đã kiểm tra và các ca còn mở.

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

## Kiểm tra tiếp ngày 14/12/2026 · 342d6f99

Admin local trên Windows, agent-browser 0.45.0, Vite dev tại localhost:3000 và API Docker tại 127.0.0.1:5118. Loại kết quả của bản Docker preview cũ vì mở trang riêng khi chọn dòng. Máy này có 16 lượt làm bài. Ảnh lưu ngoài Git trong `%TEMP%\qm-pr6-342d6f99`.

- Mở #16, Next rồi Previous. Escape đầu giữ drawer, Escape tiếp theo đóng và trả focus #16 (prev.png, esc.png). Kiểm tra riêng khi hover Next thấy tooltip biến mất sau Escape đầu. Không có tooltip thì một Escape đóng drawer.
- Back khi tooltip Next hiện trả về `/admin/results?page=1`, không còn dialog hay tooltip hiển thị, focus #16 (tooltip.png, back.png).
- Giả lập iPhone 12 rộng 390 px. Chọn card bằng tọa độ vì lệnh tap trên link gặp lớp ::after. Next chuyển #16 sang #15, Close trả focus về card #15. Tab trong drawer đi qua Next, Open full page, Close rồi Previous. Nội dung drawer rộng 389 px (mobile.png, drawer.png, next15.png). Chưa xác minh trên thiết bị thật.

## Studio và Question bank · 342d6f99

- User tạo nháp riêng tư #21. Chặn riêng `/api/quizzes/drafts` bằng agent-browser khi navigator.onLine vẫn true. Studio báo Draft not saved. Chọn Library rồi Escape giữ tiêu đề và đáp án 8, 7. Bỏ chặn, Retry save, tải lại vẫn đủ dữ liệu (save-error.png, save-leave.png, save-retry.png). Đây là lỗi kết nối theo URL, chưa thử HTTP 500.
- Teacher thêm 20 câu PR6 QA riêng tư trên local. Mathematics Grade 1 VN-MOET có 21 câu. Chọn câu 20 + 2 ở trang 1 và 3 + 4 ở trang 2. Quay lại trang 1 vẫn có hai lựa chọn và checkbox đã đánh dấu. Cancel → Discard rồi mở lại có 0 lựa chọn (bank-two.png).
- Nháp riêng tư #22. Chọn lại hai câu, chặn yêu cầu import lần đầu, bỏ chặn và nhập lại. Sau POST thành công, chặn tải nháp rồi bỏ chặn và chọn Reload draft. Chỉ một POST import trả 200. Sau F5, mỗi câu đã chọn xuất hiện đúng một lần (import-error.png, import-reload.png, import-verified.png).

### Lỗi chặn xuất bản sau khi nhập

1. Teacher tạo quiz, nhập tiêu đề, tắt Public quiz, chọn môn như trên, giữ nguyên câu trống đầu tiên và đợi Draft saved.
2. Qua Quiz actions menu → Import from bank, chọn hai câu trên hai trang rồi nhập.
3. Mong đợi đúng hai câu. Cả #22 và nháp đối chứng #23 (mạng bình thường, không hủy hay retry) đều có ba câu sau F5. Untitled question đứng đầu, thiếu nội dung câu hỏi và đáp án. Checklist báo dừng Publish (import-control.png, import-issues.png).

Điểm cần kiểm tra trong `quiz-studio.container.tsx` là tự lưu gán ID cho câu hỏi, trong khi điều kiện loại thẻ mặc định khi nhập yêu cầu câu chưa có ID. Cần phân biệt thẻ mặc định chưa chạm với câu người dùng đã sửa.

## Library sau khi xuất bản dòng cuối · 342d6f99

User lọc Draft, dùng Duplicate tạo 20 bản sao local của #21 để có 21 nháp, mỗi trang 20 dòng. Mở Edit từ dòng duy nhất trang 2, xác nhận Public quiz tắt rồi Publish. POST trả 200, Studio hiện Published và vô hiệu hóa Publish. Truy vấn chỉ đọc trên quizmate_dev xác nhận quiz #21 và tracking Succeeded cùng trỏ tới #44, không có job_id, không còn thay đổi chưa xuất bản và quiz vẫn riêng tư (draft-only.png, draft-last.png, private-publish.png).

1. Back từ Studio giữ Draft, sửa URL về page=1 và focus nút Actions dòng 20/20 (last-back.png).
2. Forward trở lại Studio, chọn Library ở sidebar. URL là `/library`, bỏ bộ lọc, focus ở liên kết sidebar (last-sidebar.png).
3. Back về Studio rồi chọn breadcrumb Library. URL là `/library?status=Draft&page=2`. Trang báo No matching quizzes, “Showing 21–20 of 20”, ô Page là 2 trong khi chỉ có 1 trang. Focus ở body. Tải lại hoặc mở trực tiếp cùng URL vẫn lỗi (last-breadcrumb.png, last-reload.png, last-direct.png).
4. Previous page đưa về trang 1 và hiện đủ 20 nháp (last-recover.png). Cần tự đưa về trang hợp lệ, giữ bộ lọc và khôi phục focus khi có thông tin dòng cũ.

## All results · 100 dòng trên local · 342d6f99

User làm thêm 84 lượt Solo (#17–100) trên quiz riêng tư #21 qua agent-browser. Admin thấy đúng 100 kết quả. Sau lần đầu mở 100 dòng, đổi Rows per page qua lại 20 và 100 năm lần mỗi mức. Cả 10 phản hồi đều HTTP 200. Mỗi thời gian tính từ khi gửi XHR đến mốc trong tiêu đề cột. Không cộng hai cột thời gian.

| Dòng | JSON UTF-8 đã giải mã | Nhận phản hồi, trung vị (min–max) | Khung hình đầu có đủ dòng trong DOM, trung vị (min–max) |
| --- | ---: | ---: | ---: |
| 20 | 36.785 byte | 18 ms (17–20) | 42 ms (39–48) |
| 100 | 199.630 byte | 25 ms (24–34) | 127 ms (112–142) |

Không đo được số byte truyền sau nén. Mốc DOM dùng requestAnimationFrame, chưa đo thời điểm hoàn tất vẽ. Dữ liệu chủ yếu là quiz một câu trên localhost. Không suy ra tốc độ production.

Tổng kích thước JSON của các giá trị quiz là 153.422 byte và resultAnswers là 16.008 byte, cùng chiếm khoảng 85% phản hồi 100 dòng. Đề xuất tách DTO danh sách chỉ giữ trường cần cho bảng, card và CSV, tải chi tiết khi mở drawer. Cần đo thêm với bài dài trước khi đổi hợp đồng API.

Enter ở dòng cuối mở #1, Next bị vô hiệu hóa. Escape trả focus #1 trong vùng nhìn và giữ pageSize=100. Bằng chứng trong thư mục ảnh local gồm measure.txt (mẫu đầu là lần mở 100 dòng trước chuỗi đo), results100.png và results100-last.png. Phím zoom không đổi devicePixelRatio. Viewport 640×400 với DPR 2 có chiều rộng tài liệu 640 px, chưa xác minh zoom trình duyệt 200%.

## CR-07 · Library → My Results

Theo [CR-07](../../design-system/README.md#consistency-rules), bảng trên năm cột chuyển sang thẻ dưới 1024 px. Tài khoản User tại `/library?tab=results` có dữ liệu thật từ lượt Solo local.

| Chiều rộng | Quan sát | Kết luận |
| --- | --- | --- |
| 320 và 767 px | Dạng thẻ, có View result | Đúng ngưỡng |
| 768 và 1023 px | Vẫn có sáu cột, cạnh phải ô hành động ở 743 và 998 px | Sai ngưỡng, hành động vẫn trong màn hình |
| 1024 px | Bảng sáu cột | Đúng ngưỡng |

Không tràn ngang tài liệu ở cả năm kích thước. Ở 320 px, Enter trên View result mở đúng #100. Back giữ tab results nhưng sau 700 ms focus nằm ở body. Bằng chứng gồm my320.png, my767.png, my768.png, my1023.png, my1024.png và my320-detail.png.

Trong mã nguồn, MyResultsTab dùng ngưỡng mặc định md của DataTable. Các bảng Admin, môn học, kỹ năng và lượt nộp cấu hình lg. Hosted Sessions có năm cột và Question Rates có ba cột. Gradebook theo bài giao và heatmap là ma trận cần đối chiếu. Rà cấu hình chưa thay thế kiểm tra thực tế từng màn.

## Kiểm tra thêm trên màn hẹp · Admin local · 342d6f99

### Ưu tiên cao · Không thấy đáp án vừa chọn bằng phím tắt

1. Mở `/quizzes/21/take` ở 667×320, giữ nguyên vị trí đầu trang rồi nhấn B.
2. Bộ đếm đổi thành 1/1, radio 7 được chọn nhưng thẻ đáp án nằm từ y=303 đến 359. Vùng nội dung kết thúc ở y=251. Người làm bài phải cuộn để xem đáp án vừa chọn (ui-key-top.png).
3. Ở 740×360 vẫn không thấy đáp án B. Ở 844×390 chỉ thấy 18 px đầu thẻ (ui-key360.png, ui-key390.png).
4. Với Tab từ tiêu đề qua Flag đến đáp án đầu rồi ArrowDown ở 667×320, thẻ đang focus nằm từ y=211 đến 267. Thanh dưới che 16 px, kể cả sau khi chờ 900 ms và lặp lại ArrowUp → ArrowDown (ui-take-tab.png, ui-take-down.png).

Khi chọn bằng bàn phím cần cuộn vùng câu hỏi vừa đủ cho đáp án và viền focus. Đã thoát qua Exit → Leave, không nộp thêm lượt.

### Ưu tiên vừa · Cancel nằm ngoài khung Edit question

Ở 568×320, mở Question bank → All accessible questions → câu #25 → Edit question. Dialog cao 320 px nhưng nội dung cao 383 px. Save question hiện ở mép dưới, Cancel nằm tại y=327–367. Khi đưa focus vào Cancel thì tiêu đề và Close bị đẩy khỏi khung nhìn. Enter vẫn hủy được. Cả Cancel và Escape đều trở về danh sách, đóng cả phần chi tiết (ui-bank-start.png, ui-bank-land.png, ui-bank-cancel.png, ui-bank-return.png). Không chỉnh dữ liệu.

### Quan sát ở 320×700

- Admin thấy nhãn điều hướng “Manage …” thay cho “Manage quizzes”. Studio rút gọn “Question 1 of 1 · 2 issues” thành “Question 1 of …”. Tên đầy đủ còn trong DOM. Nên ưu tiên nhãn ngắn thể hiện đích đến và số lỗi (ui-manage.png, ui-studio.png).
- Chọn 100 lượt ở All results vẫn thấy Export selected và Clear selection. Sau khi đóng drawer, sáu lần Tab qua link và checkbox của các lượt #100 đến #97 đều có tâm phần tử trong vùng tương tác (qa-select.png, qa-tab.png).
- Chọn lỗi thiếu đáp án trong Studio đưa focus đúng studio-q0-a0 ở 320×700 và 667×320 (ui-answer.png, ui-land-focus.png).

## Nghiệm thu Publish sau khi build lại API · 342d6f99

API local ban đầu chạy DLL ngày 13/12. Swagger và phản hồi publish-validation chỉ có isValid, hasBrokenReferences và errors. Sau khi sửa tiêu đề #43, Publish báo Nothing new to publish dù DB còn thay đổi. Không quy lỗi này cho bản đồng bộ. Đã build lại QuizMate.Api trong Docker với --no-restore --no-incremental, khởi động lại riêng API, readiness 200 và Swagger đủ chín trường. Build có 0 lỗi và 2 cảnh báo System.IO.Hashing 11.0.0 chưa hỗ trợ net8.0. Kết quả bên dưới đo sau build. Các ca trước đó trên Windows dùng API cũ cần phân biệt khi đối chiếu.

### Quiz riêng tư #43 · 51 câu

- User dùng bản sao QA #43, nhập thêm 50 câu. Ở 320×700 chọn End rồi Enter trong danh sách câu hỏi mở đúng câu 51. Sau build, sửa tiêu đề từ bản #45 sang v2 được nhận diện là thay đổi thông tin quiz (bg-last.png, bg-validate.png).
- Tab A xác nhận Publish và ô Title bị khóa. Job #239 chạy từ 13:23:55.374 đến 13:23:55.873 UTC. Tab B nhập v3 lúc 13:23:55.509 UTC. Yêu cầu tự lưu sau đó nhận 409. Library → Escape vẫn giữ v3. Reload draft lấy lại v2. DB và Studio cùng xác nhận #46 là v2, #45 giữ nguyên (bg-v2.png, bg-stale375.png).
- Xuất bản tiếp v4 thành công qua job #240, quiz trỏ đến #47. Ở 320×700, lấy mẫu DOM mỗi 50 ms cho thấy “Publishing quiz...” và “Published quiz successfully” cùng hiện từ mốc 453 ms đến 4.727 ms, che đáp án dù ô tiêu đề đã mở khóa từ 613 ms. Cần cập nhật cùng một toast khi job kết thúc (bg-toast1.png, bg-toast3.png, bg-toast5.png).

### Quiz riêng tư #48 · Teacher và Student

Teacher tạo bản sao QA, publish đồng bộ PR6-Pin-A (#49), giao Practice #8 cho lớp local QA 13-12 có một tài khoản Student thử nghiệm. Đổi tiêu đề thành PR6-Pin-B và câu hỏi từ “2 + 3 = ?” sang “4+1=?”. Hộp xác nhận báo đúng một bài giao trong một lớp. Publish đồng bộ thành #50. DB vẫn ghi assignment.published_id = 49 (pin-assigned.png, pin-confirm.png, pin-B.png).

Student ở 390×844 mở #8 sau khi xuất bản lại, thấy tiêu đề A và câu “2 + 3 = ?”. Chọn 5, nộp được 10/10, xem kết quả #101 vẫn là bản A. Back to assignment về đúng #8. Sau reload vẫn ghi “1 attempts used”, cần dùng “1 attempt used” (pin-student.png, pin-attempt.png, pin-result.png, pin-back.png). Giữ dữ liệu local để kiểm tra lại.

## Zoom trình duyệt 200% và thao tác nhập · 342d6f99

Dùng profile Chromium QA riêng với zoom theo host localhost. Cùng cửa sổ rộng 1280, vùng hiển thị từ 1262×568 ở DPR 1 xuống 631×284 CSS px ở DPR 2, visualViewport.scale vẫn bằng 1. Đã đăng xuất sau kiểm tra. Phép đo này bổ sung cho lần mô phỏng bằng viewport trước đó.

- Admin đo scrollWidth = 631 trên 12 trang ở ma trận đầu báo cáo, thêm /quizzes/create và /quizzes/21/take. Không tràn ngang tài liệu. Đây là phép đo chiều rộng, chưa xác nhận mọi điều khiển đều nhìn thấy.
- All results mở Filter, Tab đến lượt #101, Enter mở drawer, Tab qua các điều khiển và Escape về đúng #101. Studio chọn lỗi thiếu đáp án đưa focus đến studio-q0-a0, Tab đến Question type và Escape đóng danh sách (zoom-results.png, zoom-answer.png, zoom-type.png).
- **Create Subject.** Vào /admin/curriculum → New Subject. Chỉ điền Name, bỏ trống Curriculum và Grade, rồi nhấn Create. Focus vẫn ở Create. Lỗi “Select a grade.” nằm ở y=-288 px, Grade bị khóa đến khi chọn Curriculum. Người dùng không thấy vì sao không tạo được. Cần đưa focus đến Curriculum và hiển thị hướng dẫn tại đó. Escape ở hộp xác nhận bỏ thay đổi giữ tên đã nhập. Discard trả focus về New Subject. Không tạo môn (zoom-subject.png, zoom-validation.png, zoom-grade.png).
- **New question.** Save question ở y=257–297 bị cắt 13 px, Cancel ở y=305–345 nằm ngoài vùng nhìn ngay khi mở. Escape trả focus về New question (zoom-new.png).
- **Làm quiz.** Nhấn B đổi bộ đếm thành 1/1 nhưng đáp án nằm ở y=287–343 trong khi vùng làm bài kết thúc tại y=215. Tái hiện lỗi màn ngang. Đã thoát, không nộp bài (zoom-take.png).
- **Chạm mô phỏng.** Phiên riêng giả lập iPhone 12 rộng 390 px. Chạm Filter → Source → Assignment còn 6 lượt, chọn #101, Clear selection rồi xóa bộ lọc về 101 lượt. Ghi nhận pointerType touch và isTrusted true. Chưa thử trên điện thoại thật (touch-assign.png).

## Kiểm tra sau sửa ngày 15/12/2026

Nhánh fix/pr6-ux-regressions dựa trên origin/base tại 7100aa39. Dùng Vite trên localhost:3000. API cũ 5118 thiếu quizId và quizTitle trên danh sách kết quả. Đã chạy API cùng mã nguồn trong container quizmate-pr6-api trên 127.0.0.1:5119, tắt migration khi khởi động. Readiness trả 200. Các số đo dung lượng ngày 14/12 thuộc DTO cũ, chưa áp dụng cho ResultSummaryResponse.

| Ca kiểm tra bằng agent-browser | Kết quả |
| --- | --- |
| Teacher tự lưu rồi nhập hai câu khác trang | #53 sau tải lại có hai câu và Ready. #54 sau chặn import rồi thử lại chỉ có một POST import thành công và hai câu. Không chỉnh sửa dữ liệu lỗi cũ #22, #23. Ảnh fix-bank-current.png. |
| User lọc Draft và xem My Results | URL page=2 cũ về page=1, giữ Draft và hiện 19/19. Thẻ ở 768 và 1023, sáu cột ở 1024. Enter mở /quizzes/21/results/100, Back focus đúng liên kết. |
| User xuất bản lại #43 ở 320 px | Job #252 tạo #56. Sau 1,5 giây hiện Published, vùng toast trống. Nhãn điều hướng câu hỏi hiện 1/51 (fix-v6.png). |
| Student xem bài #8 và danh sách | Hiện 1 attempt used và 1 of 2 attempts used. |
| Admin làm bài #21 ở 667×320 | Với B và ArrowDown, đáy thẻ tại y=243, thanh dưới bắt đầu ở y=251. Đã thoát không nộp bài (fix-key7100.png). |
| Admin mở New và Edit question | Zoom 200% ở 631×284 thấy đủ ba nút, đáy Cancel tại y=268. Edit 568×320 focus đáp án cuối vẫn thấy các nút, đáy Cancel tại y=304 (fix-zoom200.png, fix-edit568.png). |
| Admin tạo môn, chỉ nhập tên | Sau Create, thông báo chọn Curriculum xuất hiện và focus đúng ô Select curriculum ở y=135. Đã hủy, không tạo môn. |

## Build và test frontend ngày 15/12/2026

Vitest lần đầu báo lỗi focus do mock Select không chuyển ref tới phần tử select. Sau khi sửa mock và giữ nguyên kiểm tra focus, `npm run test -- --maxWorkers=4` đạt 323/323 test trong 85 file. `npm run build` chạy TypeScript và Vite thành công với API local 5119. Đã tạo lại KB và kiểm tra với 0 lỗi, 0 cảnh báo.

## Còn mở

- Nghiệm thu lại lịch sử điều hướng qua sidebar và breadcrumb khi mất dòng cuối, kiểm tra bàn phím và cảm ứng ở các luồng khác. Các nháp cũ có câu trống đã lưu cần xử lý thủ công để tránh xóa nhầm nội dung.
- Chưa chạy lint local hoặc kiểm tra triển khai. Theo dõi CI trên PR.
