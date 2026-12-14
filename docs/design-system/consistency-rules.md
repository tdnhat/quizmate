# Consistency rules

Mỗi quy tắc có mã để guideline, review và test tham chiếu. Cột "Sửa issue" là mã issue của đợt audit redesign 2026-12-13 (đã xóa khỏi docs, xem lịch sử git).

| Mã | Quy tắc | Sửa issue |
| --- | --- | --- |
| CR-01 | Mọi route AppLayout dùng `PageHeader` (breadcrumb nếu sâu ≥2 cấp + title + mô tả tuỳ chọn + vùng action phải). Breadcrumb luôn bắt đầu từ gốc nhóm ("Classrooms › Class 1 › Topic mastery"). | I-16, I-18 |
| CR-02 | Tối đa 1 primary button mỗi header; hành động thứ 3+ vào `OverflowMenu`; hành động phá huỷ chỉ trong overflow + `ConfirmDialog`. | I-24, I-33 |
| CR-03 | Tabs (underline) cho điều hướng giữa view/route; SegmentedControl cho filter trong cùng dữ liệu. Không dùng button outline làm tab. | I-17 |
| CR-04 | Dialog: tác vụ ngắn ≤5 field. Sheet (drawer): builder/filter phức tạp, cần xem nội dung nền. Page: tác vụ dài hoặc cần URL. Matrix builder → sheet. | I-14 |
| CR-05 | Một `EmptyState` (icon 24 + tiêu đề + 1 câu + tối đa 1 action). Một `LoadError` phân biệt: không tìm thấy (404, không có Retry) vs lỗi mạng (Retry). Không bắn toast song song với inline error. | I-03, I-09, I-25 |
| CR-06 | Không nút Refresh thủ công; dữ liệu làm mới qua TanStack Query (refetch on focus/invalidate) hoặc SignalR. Trường hợp cần thiết dùng icon button trong toolbar bảng. | I-10 |
| CR-07 | Bảng <768px chuyển list mode (row card: tiêu đề, 2 metadata, 1 hành động); bảng >5 cột chuyển list mode từ <1024px. Không cuộn ngang ẩn cột hành động. | I-04 |
| CR-08 | Join code luôn uppercase, mono, letter-spacing .12em (hiển thị); input chấp nhận mọi kiểu chữ. | I-19 |
| CR-09 | Grid texture ô li chỉ ở: results band, join ticket/lobby, empty state lớn, landing, 404/403. | — |
| CR-10 | Màn làm bài (take quiz, assignment) và play dùng layout riêng không rail, không global join code. | I-02, I-23 |
| CR-11 | Ngôi xưng theo ngữ cảnh: khi admin/teacher xem bài của người khác dùng "Student's answer" + tên hiển thị, không "Your answer", không "Student ID n". | I-11 |
| CR-12 | Select rỗng luôn có placeholder ("Choose curriculum"). Dấu * chỉ trong form thật sự submit. | I-26, I-09 |
| CR-13 | Card không dải màu trang trí, không shadow nghỉ; badge trạng thái tối đa 1/row. | I-31 |
| CR-14 | Sentence case cho nhãn, nút, nav. | I-20 |
| CR-15 | Số liệu (điểm, %, thời gian, join code) dùng `typography.numeric`. | — |
| CR-16 | Trạng thái không chỉ bằng màu: icon hoặc chữ đi kèm. | I-12 |
| CR-17 | Loading: skeleton theo hình nội dung cho list/detail; không render shell guest khi session đang resolve. | I-01 |
