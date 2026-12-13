# Feature inventory

Trạng thái xác minh theo [route-coverage.md](../08-testing/route-coverage.md).

| Khu vực | Tính năng | Route / overlay | Vai trò | Ghi chú audit |
| --- | --- | --- | --- | --- |
| Shell | Header, rail, drawer mobile, user menu, global join code, theme | R00, O06, O07 | Tất cả | Flash guest khi tải lạnh (I-01); icon nav trùng (I-20) |
| Public | Landing có sample session | R01 | Guest | Palette riêng (I-27) |
| Auth | Login, register (chọn persona), complete upgrade (tài khoản con) | R05, R09, R04 | Guest / child | R04 chỉ xác minh một phần |
| Play | Join bằng code, participate live | R02, R03 | Guest / signed-in | Không lối thoát, không logo (I-23) |
| Discover | Home, subjects, subject detail, quizzes overview, all quizzes | R08, R07, R06, R10, R11 | Signed-in | Home không cá nhân hoá (I-06); quiz lặp (I-08) |
| Quiz | Detail (leaderboard, reviews), by slug, review detail | R12, R13, R14 | Tất cả | 4 hành động ngang hàng (I-24) |
| Take | Làm bài solo: điều hướng câu, flag, submit confirm, leave guard | R29, O04, O05 | Signed-in | Giữ app shell (I-02); Submit đổi chỗ (I-29) |
| Results | Kết quả, review đáp án | R31 | Taker | Cúp cho bài trượt (I-12) |
| Live | Start hosting, host lobby (code + QR + participants), session report | R30, R32, R37 | Host | R30 không mở (tạo dữ liệu); metric sai (I-15) |
| Learning | My learning (theo subject), mistake notebook | R16 | Signed-in | Thông báo processing khi chưa chọn (I-09) |
| Classroom | Danh sách, chi tiết, nhóm, heatmap, assignment lớp | R22, R23, R17, R21, O08 | Teacher / Student | 3 kiểu tab (I-17); 5 hành động header (I-33) |
| Assignment | Danh sách của tôi, chi tiết, làm assignment, gradebook | R18, R19, R20, O10 | Student / Teacher | R20 chưa xác minh |
| Family | Invite code, tài khoản con, chấp nhận lời mời | R15, O09 | Parent / Student | Empty state text trơn (I-25) |
| Create | Quiz studio create/edit, AI draft | R27, R28, O01 | Signed-in / owner | Sticky bar đè input (I-13) |
| Bank | Question bank, new question, build from matrix | R24, O02, O03 | Teacher / Admin | Matrix builder trong modal hẹp (I-14) |
| Library | My quizzes, results, hosted sessions, row menu | R25, O12 | Signed-in | Bảng mobile mất cột (I-04); session lặp (I-32) |
| Settings | Tài khoản, theme | R26 | Signed-in | Ảnh chụp không lưu (chứa email) |
| Admin | Manage quizzes, all results, result detail, curriculum | R33–R36, O11 | Admin | "Your answer" sai ngữ cảnh (I-11) |
| System | Forbidden, 404, UI gallery dev | R38, R39, R40 | Tất cả / dev | R40 không truy cập được trên production |
| Global | Toast | O13 | Tất cả | Trùng với inline error (I-03) |

Không đề xuất tính năng mới ngoài danh sách này. Mọi thay đổi behavior nằm trong [open-questions.md](../09-review/open-questions.md).
