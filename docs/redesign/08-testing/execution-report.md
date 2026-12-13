# Execution report

## Nghiệm thu production · /admin/results · 2026-12-13

Bản deploy trên Azure Static Web Apps, tài khoản Admin đã đăng nhập sẵn trong browser pane. Chỉ đọc dữ liệu, không tạo hay sửa gì.

| Hạng mục | Kết quả | Ghi chú |
| --- | --- | --- |
| Không còn "Student ID" thô (R34, I-11) | Passed | Cột Student hiện `tdnhat283`, `windy`. Không xác minh được đây là display name hay username vì request API không hiện trong log mạng. |
| Detail /admin/results/6 không dùng "Your" (R35) | Passed | Nhãn "tdnhat283's answer"; có breadcrumb; band kết quả có vạch passing score 70%. |
| Không cuộn ngang 375 / 768 / 1440 (RT-X03) | Passed | 375: 375/375; 768: 753/768 (thanh cuộn); 1440: 1440/1440. |
| List mode dưới 1024 (CR-07) | Passed | 375 và 768 hiện row card; 1440 hiện bảng 6 cột. |
| Bàn phím (RT-X01, một phần) | Passed | 24 lần Tab đều có outline 1.6px; menu Actions đóng bằng Esc, focus về nút. |
| Light / dark | Passed | Cả hai render đúng; font Be Vietnam Pro. |
| Console | Passed | Không lỗi ở list và detail. |
| Refresh | Passed | Chỉ còn trong overflow menu (spec R34 §19). |
| Lọc, tìm kiếm, sort (R34 §13, §17) | Failed | Không có ô tìm kiếm, filter, header sort, `aria-sort`; không có caption ẩn. |
| Click cả hàng mở detail (R34 §13) | Failed | Chỉ link ở cột Attempt; click ô Quiz không điều hướng. |
| Nút ⋯ ở mobile/tablet | Partial | Rơi xuống dòng riêng dưới H1 thay vì nằm cùng hàng tiêu đề. |

Chưa kiểm tra: phân trang (chỉ 6 kết quả), trạng thái empty/error, axe, screen reader.

Plan sửa: [fix-plan-admin-results.md](../07-roadmap/fix-plan-admin-results.md).

## M9 · 2026-12-13

Kiểm tra frontend trên localhost với API giả lập. [Bộ ảnh và hướng dẫn chạy](visual-regression.md) ghi 120 lượt kiểm tra. Trong 56 ca RT có 34 Passed, 16 Partial và 6 Blocked. Chưa nghiệm thu tích hợp.

## Kết quả khảo sát trước redesign

Ngày: 2026-12-13. Người chạy: Claude (agent), tài khoản Admin do người dùng tự đăng nhập trong browser pane.

## Công cụ thật sự đã dùng

| Công cụ | Dùng cho |
| --- | --- |
| Built-in browser pane của Claude desktop (`mcp__Claude_Browser__*`) | Duyệt production đã đăng nhập, screenshot, accessibility tree, computed style, chạy prototype |
| Chrome headless (local) | Screenshot trang public 768/1440 |
| Python + PIL | Làm mờ avatar trong ảnh |
| WebSearch | Research |
| Claude Design canvas (claude-artifacts server) | Mockup 3 direction |

"agent-browser" trong yêu cầu **không có** trong phiên; thay bằng browser pane (ghi ở [assumptions.md](../09-review/assumptions.md)).

## Kết quả

| Bộ | Tổng | Passed | Failed | Blocked | Not run | Pending |
| --- | --- | --- | --- | --- | --- | --- |
| Baseline BT | 34 | 27 | 0 | 6 | 1 | — |
| Redesign RT | 56 | — | — | — | — | 56 |
| Prototype PT | 3 | 3 | 0 | 0 | 0 | — |

Baseline "Passed" gồm cả test *Reproduce*: issue được tái hiện đúng như mô tả (không có nghĩa sản phẩm không lỗi).

### Blocked / Not run

| ID | Lý do |
| --- | --- |
| BT-28 | Light theme: phải đổi cài đặt tài khoản; ép DOM cho kết quả lẫn lộn |
| BT-29 | So sánh vai trò: chỉ có tài khoản Admin |
| BT-30 | Làm assignment: tạo attempt |
| BT-31 | Host live: tạo session production |
| BT-32 | Quiz by slug: không tìm thấy slug thật trên UI |
| BT-33 | Trả lời live: cần host + người chơi thứ hai |
| BT-34 | Tab qua shell: chưa chạy |

### Prototype

PT-01..03 chạy trên `06-screen-designs/prototypes/take-quiz-mobile.html` ở 390×844: chọn đáp án cập nhật radio/segment/status; Next + phím tắt tới câu 3 đổi nhãn "Review & submit"; ArrowLeft ở câu 1 không lỗi và giữ đáp án. Sau test đã sửa 2 lỗi hiển thị (font fallback serif, ⚑ render emoji → SVG); chưa chạy lại test sau sửa (thay đổi chỉ CSS/markup icon, không đổi logic).

## Route coverage

| Trạng thái | Số route |
| --- | --- |
| Verified | 31 |
| Partially verified (R03, R04, R14, R16, R19, R32) | 6 |
| Discovered but unverified (R13, R20, R30) | 3 |
| Inaccessible (R40 `/__ui` dev only) | 1 |
| **Tổng** | 41 |

Verified + partial: 37/41 (≈90%), 37/40 (92.5%) nếu loại R40. Chi tiết: [route-coverage.md](route-coverage.md).

## Giới hạn

Chỉ Admin, chỉ dark theme; mobile screenshot public bị loại vì headless clip; không chạy axe/Lighthouse; không chạy build/test của repo (không được yêu cầu).
