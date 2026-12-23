# QUI-96 · Đối chiếu Stitch P0–P5

Nguồn đối chiếu là [canvas](https://stitch.google.com/projects/13547456861229714327), [router](../../frontend/src/app/router.tsx) và [route constants](../../frontend/src/config/app-routes.ts). Bảng ghi nhận tên frame ứng viên, không xác nhận mọi biến thể trong từng frame. Mốc review hiện tại là P5 (QUI-100), trước P6.

| Route | Frame |
|---|---|
| /__ui | Design System và UI Gallery |
| / | Landing |
| /login, /register | Auth, J1–J4 |
| /account/complete-upgrade | Guest upgrade, A3b |
| /forbidden, /404 | 403, 404 |
| /home | Home / Discover, D1–D3, J5–J10 theo vai trò |
| /subjects, /subjects/:slug | B1, B2 |
| /quizzes, /quizzes/all | B3, B4 |
| /quizzes/:quizId, /quizzes/by-slug/:slug | B5 |
| /quizzes/:quizId/reviews/:reviewId | B6, K1–K2 |
| /quizzes/:quizId/take | Solo Play, K10–K11 cho dialog Gia sư AI |
| /quizzes/:quizId/results/:resultId | C1 |
| /learning, /library, /settings | C2, C3, C4 |
| /family | C5, K3–K4, K7–K9 (nhập mã) |
| /classrooms, /classrooms/:id, /classrooms/:id/heatmap | D4–D6, K5–K6 cho tạo lớp |
| /assignments, /classrooms/:id/assignments | E1, E2 |
| /assignments/:id, /assignments/:id/take | E3, E4 |
| /submissions, /assignments/:id/submissions/:studentId | E5, E6 |
| /library/host, /quizzes/:quizId/host | F1, F2 |
| /quiz-sessions/:sessionId/host | F3, F4 |
| /join/:joinCode, /quizzes/participate/:sessionId, /quiz-sessions/:sessionId/report | F5–F7 |
| /studio, /quizzes/create | G1, I7 |
| /studio/quizzes/:id, /quizzes/:id/edit | Quiz Studio, G2–G4 |
| /question-bank, /question-bank/:itemId | G5, G6 |
| /admin/quizzes, /admin/results, /admin/results/:id, /admin/curriculum | H1–H4 |
| /arcade, /arcade/topics/:id, /arcade/sessions/:id, /arcade/sessions/:id/summary, /arcade/history, /arcade/treasure-island | I1–I6 |
| /dev/redesign/:screen?, /__arcade, /__arcade/classic | Công cụ phát triển ngoài Gallery, chưa ghép frame |

## P1–P2 · Gallery 2.1

| Stitch node | Nội dung |
|---|---|
| node_5136783651959522776 | Desktop sáng, tám section, gồm Kiu và vở ô li |
| node_5645179710916906237 | Điện thoại 390, thẻ xếp dọc, tìm kiếm và bottom sheet |
| node_17524195694892735309 | Tablet 768, hai cột, drawer và xác nhận |
| node_6997146462561754657 | Desktop tối 1440, bảng màu, tiến độ, toast |
| node_1236925062699510094 | Sáu bìa và năm tư thế Kiu SVG do Stitch tạo, không cần phiên Google |

Gallery chọn mobile dưới 640px, tablet từ 640 đến dưới 1024px và desktop từ 1024px. Đây là ngưỡng triển khai cho ba kích thước mẫu. Ở màn hình nhỏ dùng bố cục mobile hoặc tablet với token theo theme hiện tại. Desktop tối dùng frame riêng. Các minh họa SVG mới thay cho ảnh riêng tư trên frame đầu, không phải bản sao pixel của ảnh raster.

Mẫu xác nhận, drawer, toast, trạng thái lỗi và nút nghiệp vụ minh họa hình thức. Không gọi API hoặc thay đổi dữ liệu thật. Không suy ra việc đã hoàn tất các route ứng dụng từ Gallery. Mốc review trước P3 chỉ bao gồm foundation và /__ui.

## P3 · QUI-98

| Frame bổ sung trên Stitch | Phạm vi triển khai |
| --- | --- |
| P3-1 · 9479302238685060643 | Landing, mã phòng, vai trò, môn học và CTA |
| P3-2 · 1109672526712145011 | Đăng nhập và đăng ký nhiều vai trò |
| P3-3 · 1547269867942402574 | Header, menu tài khoản và thanh bên theo vai trò |
| P3-4 · 11258331622935968364 | Drawer tablet, điều hướng mobile và khung tải |
| P3-5 · 8484301176675484620 | Đặt mật khẩu nâng cấp tài khoản, 403 và 404 |

Dùng các luồng hiện có. Đăng nhập Google, thông báo và chuyển đổi phiên khách trong mẫu chưa có API tương ứng. Trang nâng cấp vẫn cần liên kết chứa token. Các trang nghiệp vụ bên trong khung dùng chung chờ review P3.

## P4 · QUI-99

Stitch đã tạo năm frame kết hợp desktop sáng và mobile tối. Dùng token của Foundation và Gallery cho cả hai theme.

| Frame trên canvas | Phạm vi |
| --- | --- |
| P4-1 · 16686004795867454780 | /home học sinh, nhập mã, môn học và đề gợi ý |
| P4-2 · 12788379800894238968 | /quizzes và /quizzes/all, tìm kiếm, lọc và thẻ đề |
| P4-3 · 3623675413543902212 | Chi tiết theo ID hoặc slug, bảng xếp hạng, đánh giá và xem trước |
| P4-4 · 4325287037495972323 | Solo Play, câu hỏi, chọn đáp án, tiến độ và điều hướng |
| P4-5 · 5830061589629658510 | Kết quả và xem lại đáp án theo quyền công bố |

Giữ các thao tác và dữ liệu thật của ứng dụng. Không suy ra thứ hạng tạm tính từ điểm cá nhân. Dùng lại Kiu theo tư thế có sẵn. Các trang học sinh dùng chung thành phần với bài tập và một số trang khác. Phần giáo viên tiếp tục ở P5.

## P5 · QUI-100

Mỗi frame bổ sung ghép bản desktop sáng và mobile tối. Foundation và UI Gallery cung cấp token cho hai theme. Các mã bên dưới là node trên canvas Stitch.

| Frame | Phạm vi |
| --- | --- |
| P5-1 · 10014995652235119568 | D1 · /home giáo viên, bốn chỉ số, bài giao theo lớp, việc cần xử lý và đề gần đây |
| P5-2 · 11002970667068299631 | D4–D6 · /classrooms, thành viên, nhóm và heatmap |
| P5-3 · 1123447797648696319 | E1–E6 · bài tập cá nhân và theo lớp, sổ điểm, bài nộp và kết quả từng học sinh. E4 dùng trình làm bài chung với P4 |
| P5-4 · 13514268681013496162 | G1–G4 · /studio, bản nháp gần đây, trình soạn, nguồn câu hỏi, ma trận và cài đặt |
| P5-5 · 12590087326284559645 | G5–G6 · /question-bank, lọc, xem và sửa câu hỏi, tạo đề từ ma trận |

Dashboard dẫn đến heatmap theo lớp hiện có. Số bài đã nộp không đại diện cho số bài cần chấm. Màn từng học sinh hiển thị kết quả từ API hiện hành. Chấm tự luận và công bố điểm thủ công trên mẫu E6 nằm ngoài thay đổi giao diện này.
