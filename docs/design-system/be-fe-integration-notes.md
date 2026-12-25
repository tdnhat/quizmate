# QuizMate — BE & FE Integration Notes

> **Trạng thái:** Draft — đặc tả mục tiêu BE/FE dựa trên bản thiết kế Stitch (`13547456861229714327`), chưa phản ánh toàn bộ trạng thái hiện hành trong mã nguồn. Theo dõi: `QM-121`.
>
> **Nguyên tắc:** Tài liệu này **tách biệt hoàn toàn khỏi UI**. Bản Design trên [Google Stitch (`13547456861229714327`)](https://stitch.google.com/projects/13547456861229714327) là **Source of Truth** cho trải nghiệm sản phẩm trên đầy đủ **3 breakpoint** (**172 canvas node** gồm `DESIGN.md` × 1, **Desktop 1440px × 57**, **Tablet 834px × 57**, **Mobile 390px × 57**, chia theo 10 hàng nhóm `00` → `09`, `0` overlap). BE cần mở rộng schema/API/phân quyền theo danh sách dưới đây; FE ánh xạ dữ liệu, xử lý responsive shell và edge case mà **không hiển thị nhãn kỹ thuật nội bộ** lên giao diện.

---

## 1. App Shell, Điều hướng & Thông báo (`00`, `01`, `05`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Quick Role Switcher** ở footer sidebar Desktop/Tablet (`HS` / `GV` / `PH` / `AD`) & mục `Vai trò sử dụng` ở Hồ sơ Mobile (`05.06`) | Trả danh sách `availableRoles` và `defaultRole` trong profile user; hỗ trợ endpoint hoặc context đổi workspace hợp lệ. | Chỉ hiển thị switcher nếu tài khoản có ≥ 2 vai trò; với tài khoản 1 vai trò chỉ hiện badge tĩnh. |
| **Chuông thông báo & badge chưa đọc** trên topbar (Học sinh, Giáo viên, Phụ huynh) | Entity `Notification` (`userId`, `type`, `title`, `targetUrl`, `isRead`, `createdAt`); API lấy danh sách phân trang, đếm `unreadCount`, đánh dấu đã đọc. | Xử lý trạng thái rỗng khi chưa có thông báo và cập nhật realtime/polling nhẹ. |
| **Nâng cấp tài khoản con (`01.13`–`01.15`) & Liên kết gia đình (`05.07`–`05.12`)** | Mã mời liên kết có hạn dùng (`expiresAt`), trạng thái xác nhận từ cả phụ huynh và học sinh, báo cáo tuần gửi định kỳ (backend chạy lịch theo UTC tương ứng **08:00 sáng Thứ 2 giờ Việt Nam**, `Asia/Ho_Chi_Minh`). | **Luôn định dạng giờ địa phương** (`08:00 sáng Thứ 2`), tuyệt đối không hiển thị `01:00 UTC` trên UI. Ràng buộc lỗi rõ ràng khi mã mời hết hạn, sai mã hoặc đã liên kết trước đó. |

---

## 2. Học sinh — Khám phá, Thi & Gia sư AI (`02`, `03`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Trang chủ Học sinh (`02.01`–`02.03`)** | API tổng hợp: tiến độ mục tiêu ngày (`dailyGoal`, `completedToday`), bài tập sắp đến hạn, môn học nổi bật, bộ đề gợi ý kèm `coverUrl` và `attemptCount`. | Hiển thị skeleton khi tải và empty state thân thiện khi học sinh chưa có bài tập lớp. |
| **Lịch sử & Nguồn làm bài (`03.04`–`03.06`, `09.07`–`09.09`)** | Chuẩn hóa enum nguồn làm bài (`Solo`, `Assignment`, `SmartPractice`, `Retry`). | FE map toàn bộ enum sang nhãn tiếng Việt (`Tự luyện`, `Bài tập lớp`, `Luyện thông minh`, `Luyện lại câu sai`), tuyệt đối không lộ tên enum. |
| **Gia sư AI (`03.10`–`03.12`)** | Gắn ngữ cảnh phiên học (`subject`, `topic`, `questionPrompt` rút gọn) trả kèm hội thoại; tách biệt quyền riêng tư (không chia sẻ nội dung chat riêng với phụ huynh). | Hiển thị pill ngữ cảnh bằng tên tiếng Việt thân thiện, ẩn mọi internal ID / guard key. |
| **Làm bài cá nhân & có hạn giờ (`03.01`–`03.03`, `06.22`–`06.24`)** | Hỗ trợ đầy đủ 6 dạng câu hỏi (Một lựa chọn, Nhiều lựa chọn, Đúng/Sai, Điền đáp án/code, Ghép nối, Sắp xếp); autosave đáp án và `clientSubmissionId` chống nộp trùng. | Dùng chung layout tập trung (không sidebar / không bottom tab bar); xử lý mất mạng khi nộp và modal xác nhận khi còn câu chưa trả lời. |

---

## 3. Arcade — Tổ hợp Mini-Game Web-Game (`04.01` → `04.18`)

> Đã nâng cấp toàn bộ phân hệ Arcade trên cả **Desktop, Tablet và Mobile** thành **sảnh mini-game độc lập** mang thẩm mỹ web-game (nền `#072A36`/`#0B3C4D`, nút 3D, HUD rõ ràng). Bố cục mã màn theo 3 breakpoint:
> - **Sảnh Game Arcade:** `04.01` (Desktop) · `04.02` (Tablet) · `04.03` (Mobile)
> - **Sảnh Mini-Game & Chọn ải:** `04.04` (Desktop) · `04.05` (Tablet) · `04.06` (Mobile)
> - **Màn chơi Mini-Game:** `04.07` (Desktop) · `04.08` (Tablet) · `04.09` (Mobile)
> - **Tổng kết màn chơi:** `04.10` (Desktop) · `04.11` (Tablet) · `04.12` (Mobile)
> - **Thành tích & Lịch sử Arcade:** `04.13` (Desktop) · `04.14` (Tablet) · `04.15` (Mobile)
> - **Bản đồ Đảo Kho Báu:** `04.16` (Desktop) · `04.17` (Tablet) · `04.18` (Mobile)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Danh mục 4 Mini-Game độc lập (`04.01`–`04.06`)** | Entity `ArcadeGame` (`slug`, `title`, `description`, `mechanicType`, `thumbnail`, `stageCount`, `isUnlocked`): *Phản Xạ 60s*, *Xưởng Ghép Mảnh*, *Thợ Săn Lỗi Sai*, *Kẻ Lạ Mặt*. | Cho phép chuyển nhanh giữa các mini-game bằng tab/pill scroll ngang trên Tablet/Mobile (`04.05`/`04.06`); đồng bộ deep-link theo `slug`. |
| **Hồ sơ Arcade & Hệ thống thưởng (`04.01`–`04.03`, `04.10`–`04.12`)** | Entity `ArcadePlayerProfile` (`level`, `rankTitle`, `xp`, `coins`, `totalStars`, `streakBest`); tính thưởng XP/xu/kỷ lục mới khi kết thúc màn chơi. | Phân biệt `Kỷ lục mới` và thưởng nhận thêm khi chơi lại (chống farm vô hạn nếu cần). |
| **Tiến trình ải, HUD & Vật phẩm hỗ trợ (`04.04`–`04.09`)** | Entity `ArcadeStageProgress` (`gameId`, `stageNo`, `starsEarned` 0–3, `bestScore`, `isUnlocked`, `objectives[]`) và tồn kho booster người chơi (`boosters`: *Gợi ý*, *Đóng băng 5s*). | Màn chơi (`04.07`–`04.09`) quản lý state mạng (`hearts`), chuỗi `combo`, tạm dừng, âm thanh và countdown đóng băng ở client; chỉ gửi kết quả + lượt dùng booster để BE xác thực khi kết thúc ải. |
| **Bảng xếp hạng tuần & Lịch sử (`04.01`–`04.03`, `04.13`–`04.15`)** | API leaderboard tuần theo lớp/toàn nền tảng (Top N + thứ hạng cá nhân); API lịch sử trận đấu lọc theo mini-game và thời gian. | Trạng thái rỗng cho học sinh mới chưa chơi trận nào. |
| **Tủ huy hiệu (`04.13`–`04.15`)** | Entity `ArcadeBadge` & `UserArcadeBadge` (6+ huy hiệu mẫu: *Tia chớp 60s*, *Combo ×5*, *Thủy thủ tập sự*, *Săn 40 sao*, *Vua Đại Số*, *Chủ đảo 6*...). | Hiển thị trạng thái đã mở khóa vs chưa mở khóa kèm điều kiện ngắn gọn. |
| **Bản đồ Đảo Kho Báu (`04.16`–`04.18`)** | Entity `TreasureIslandNode` (`chapterNo`, `nodeType`: `stage`/`chest`/`boss`, `positionX/Y`, `starsEarned`, `rewardClaimed`, `isUnlocked`). | Desktop/Tablet hiển thị đường cong ngang; Mobile (`04.18`) chuyển sang đường dẫn **uốn lượn dọc + bottom drawer mục tiêu hiện tại**. Cần đồng bộ API mở rương thưởng và điều kiện mở khóa đảo kế tiếp. |

---

## 4. Lớp học, Bài tập & Giáo viên (`06.01` → `06.30`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Dashboard Giáo viên (`06.01`–`06.03`)** | API KPI tổng hợp: `activeClassCount`, `totalStudents`, `weeklySubmissions`, `weeklySubmissionsDeltaPercent`, `openAssignmentCount`, `pendingJoinRequestsCount`, `weakTopicsCount` (<50% độ thành thạo). | Nên cache ngắn hạn theo giáo viên để tải nhanh khi vào trang chủ; hiển thị banner duyệt nhanh nếu có học sinh chờ duyệt vào lớp. |
| **Quản lý lớp học (`06.07`–`06.09`)** | Bổ sung hành động **Lưu trữ lớp (`Archive`)**, **Xóa lớp**, **Tạo lại mã mời**, duyệt/từ chối học sinh chờ (`Pending`) và **Xuất sổ điểm Excel**. | Modal xác nhận rõ ràng trước khi lưu trữ hoặc xóa; cảnh báo nếu lớp còn bài tập đang mở. Trên UI dùng tiếng Việt thuần (`Chờ duyệt`, `Đang học`). |
| **Quyền đọc chi tiết bài nộp (`06.28`–`06.30`)** | **Quan trọng:** Mở quyền đọc chi tiết từng câu trả lời của học sinh (`GET /api/results/{id}` hoặc endpoint riêng theo assignment) cho **giáo viên phụ trách lớp** (hiện BE chặn 403). | FE kiểm tra đúng vai trò/quyền sở hữu lớp; tuyệt đối không hiển thị banner "chỉ đọc" hoặc tên endpoint kỹ thuật. |
| **Nhận xét của Giáo viên (`06.28`–`06.30`)** | Thêm trường `teacherFeedback` (text) và `feedbackUpdatedAt` trên bản ghi submission/result; API `PUT` lưu nhận xét để học sinh & phụ huynh cùng xem. | Có sẵn ở cả Desktop, Tablet và Mobile (`06.30`); hiển thị trạng thái "Đã lưu nhận xét" và validate độ dài tối đa. |
| **Xuất danh sách bài nộp (`06.25`–`06.27`)** | Endpoint xuất file `.xlsx` theo `assignmentId` (kèm bộ lọc trạng thái: Tất cả / Đã nộp / Chưa nộp). | Hỗ trợ tải file streaming và disable nút khi đang tạo file. |

---

## 5. Phòng thi Live (`07.01` → `07.18`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Cấu hình phòng Live (`07.01`–`07.06`)** | Lưu tùy chọn phiên: `classroomId` (nullable cho phòng mở tự do), `timePerQuestionSec`, `enableSpeedBonus`, `allowGuests`, `shuffleAnswers`. | Dùng thuật ngữ **`Mã tham gia`** (thay cho PIN) và **`Người tham gia`** (thay cho người chơi) xuyên suốt cả 3 breakpoint và thông báo lỗi. |
| **Kiểm soát phòng chờ (`07.04`–`07.06`)** | Lệnh realtime **Loại người tham gia** khỏi phòng chờ (`kickParticipant`) và hỗ trợ QR/chia sẻ link vào nhanh. | Cập nhật danh sách ngay qua WebSocket/SignalR và thông báo lịch sự cho thiết bị bị loại. |
| **Điều khiển Live (`07.07`–`07.09`)** | Event realtime phát **phân bổ đáp án theo từng phương án** (`answerDistribution`) và **Top 5 bảng xếp hạng trực tiếp** sau mỗi câu. | Xử lý reconnect tự động khi mạng chập chờn mà không mất trạng thái câu hiện tại. |
| **Báo cáo phiên Live (`07.16`–`07.18`)** | Bổ sung thống kê **Câu sai nhiều nhất** (`hardestQuestion`) và endpoint xuất báo cáo phiên `.csv`/`.xlsx`/`.pdf`. | Hiển thị podium 1–2–3, độ chính xác, link quay về chi tiết bộ đề hoặc mở phòng mới/giao bài bổ trợ. |

---

## 6. Studio Soạn đề, Ngân hàng câu hỏi & Ma trận (`08.01` → `08.21`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Trang khởi tạo Studio (`08.01`–`08.03`)** | API danh sách `Bộ đề của tôi` hỗ trợ lọc `Tất cả` / `Bản nháp` / `Đã xuất bản`, trả `updatedAt`, `questionCount`, `visibility`, `attemptCount`. | Cung cấp 4 lối vào rõ ràng: Tạo bộ đề bằng **Trợ lý AI** (chat agent), Tạo thủ công, Từ Ngân hàng, Từ Ma trận đề. |
| **Studio & Autosave (`08.04`–`08.06`)** | Hỗ trợ `expectedDraftVersion` (optimistic concurrency), endpoint hủy thay đổi nháp; trả lỗi conflict có cấu trúc để FE bật banner tiếng Việt thân thiện **"Tải lại bản mới nhất"**. | Bỏ mọi debug `<select>` chuyển trạng thái; hiển thị mốc lưu tự động (`Đã lưu bản nháp · X câu`). |
| **Trợ lý AI — Chat với Agent & Tool-call (`08.04`–`08.06`)** | Phiên hội thoại gắn ngữ cảnh `quizId` (đồng bộ trải nghiệm với `03.10–03.12 — Gia sư AI`); nhận tin nhắn tự nhiên kèm tệp đính kèm `sourceText` tùy chọn (≤ 12.000 ký tự). Hỗ trợ **stream trạng thái gọi công cụ** (đọc câu hiện có để tránh trùng, sinh câu đề xuất) và trả mảng `proposedQuestions[]` có trạng thái `pending` / `applied` / `dismissed`. Hành động: `apply` (chèn 1 câu), `applyAll`, `regenerate`, `dismiss`. | **Bề mặt responsive thống nhất:**<br>• Desktop (`08.04`): side panel `460px`, mở rộng `680px`, có thể đóng.<br>• Tablet (`08.05`): drawer trượt bên phải.<br>• Mobile (`08.06`): **Bottom Sheet Chat (`max-h-[82vh]`)** có thanh kéo, mở rộng toàn màn và đóng.<br>Thẻ hoạt động công cụ thu gọn được; mỗi thẻ câu hỏi đề xuất có `Áp dụng`, `Đưa ra trình soạn`, `Tạo lại` (khi có chỗ) và `Bỏ qua`; composer có chip gợi ý nhanh & nút đính kèm tài liệu (`0 / 12.000`). |
| **Chọn từ Ngân hàng & Thống kê dùng (`08.07`–`08.09`, `08.13`–`08.15`)** | Trả kèm `usageCount` (*Đã dùng trong X đề*) và `correctRatePercent` (*Tỉ lệ đúng: XX%*) cho từng câu hỏi; endpoint **Lưu câu công khai về kho cá nhân** (`clone`). | Phân tab `Tất cả` / `Của tôi` / `Công khai`; hỗ trợ chọn hàng loạt kèm nút `Chèn (N)` trên header Mobile/Tablet hoặc footer dính trên Desktop. |
| **Chủ đề tùy chỉnh (`08.13`–`08.18`)** | CRUD chủ đề riêng của giáo viên kèm số câu hỏi thuộc từng chủ đề (`questionCount`). | Phân biệt trực quan chủ đề riêng bằng nhãn `(Riêng)` trong dropdown chọn chủ đề. |
| **Cài đặt & Xuất bản (`08.10`–`08.12`)** | Trả kết quả **Checklist sẵn sàng xuất bản** (số câu, câu thiếu đáp án, thiếu môn/chủ đề, cảnh báo nhẹ thiếu lời giải); job xuất bản bất đồng bộ phát trạng thái qua WebSocket/polling. | Ẩn toàn bộ tên job/mã event kỹ thuật; hiển thị thông điệp tự nhiên kèm nút *Giao bài cho lớp* / *Mở phòng Live* sau khi thành công. |
| **Ma trận đề thi (`08.19`–`08.21`)** | Endpoint trả **số lượng câu hỏi khả dụng (`availableCount`)** theo từng ô `(topicId × cognitiveLevel)` theo phạm vi nguồn đã chọn. | Cảnh báo trực tiếp ngay tại ô vượt quá tồn kho và cung cấp CTA **"Nhờ Trợ lý AI bổ sung câu còn thiếu"** hoặc giảm về số khả dụng. |

---

## 7. Quản trị hệ thống (`09.01` → `09.15`)

| Thành phần UI / Hành vi mới | Đề xuất BE Schema / API / Quyền | Ghi chú tích hợp FE & Edge Cases |
| --- | --- | --- |
| **Dashboard Admin (`09.01`–`09.03`)** | API KPI tổng hợp vận hành: `publicQuizzesCount` (+ tuần), `attemptsLast30Days` (+ tỷ lệ đạt), `activeUsersByRole`, `curriculumTopicsCount`, `pendingApprovalCount`, `reportedQuizzesCount`. | Gộp trong 1 endpoint summary duy nhất cho admin workspace. |
| **Hàng đợi kiểm duyệt & Báo cáo (`09.01`–`09.06`)** | Workflow kiểm duyệt bộ đề công khai (`Pending` → `Approved` / `Hidden` / `Archived`) và bảng `QuizReport` để học sinh/GV gửi báo cáo sai đáp án/vi phạm. | Hiển thị badge đếm số bộ đề chờ rà soát trực tiếp trên mục `Bộ đề` và thẻ Dashboard. |
| **Quản trị kết quả (`09.07`–`09.12`)** | Hỗ trợ lọc theo **nguồn thi**, **trạng thái đạt/chưa đạt** và **khoảng thời gian**; endpoint xuất báo cáo CSV/Excel; chi tiết bài nộp trả đủ `studentName`, đáp án đúng, đáp án học sinh (dạng văn bản hiển thị, không raw JSON), điểm từng câu. | Luôn hiển thị tiêu đề **"Câu trả lời của [Tên học sinh]"** (không dùng "Your answer" hay tên field payload). |
| **Chương trình học 4 cấp (`09.13`–`09.15`)** | CRUD cây `Chương trình` → `Khối lớp` → `Môn học` → `Chủ đề`; API lưu thứ tự kéo-thả (`displayOrder`), bật/tắt `isFeatured` và `isActive`; trả lỗi nghiệp vụ rõ ràng (409) khi xóa mục còn phần tử con. | Thông báo lỗi tiếng Việt thân thiện gợi ý **ẩn hoặc chuyển chủ đề trước khi xóa** để bảo toàn lịch sử học tập. |

---

## 8. Responsive App Shell & Breakpoint Contract (`1440` / `834` / `390`)

### 8.1. Điều hướng theo vai trò

| Vai trò | Desktop (`1440px`) | Tablet (`834px`) | Mobile (`390px`) — Fixed Bottom Tab Bar (`h-16`) |
| --- | --- | --- | --- |
| **Học sinh** | Sidebar đầy đủ | Sidebar gọn / Topbar | **5 tab:** `Trang chủ · Khám phá · Arcade · Bài tập · Cá nhân` |
| **Phụ huynh** | Sidebar đầy đủ | Sidebar gọn / Topbar | **3 tab:** `Tổng quan · Gia đình · Hồ sơ` |
| **Giáo viên** | Sidebar đầy đủ | Sidebar gọn / Topbar | **5 tab:** `Tổng quan · Lớp học · Bài tập · Studio · Live` |
| **Quản trị** | Sidebar đầy đủ | Sidebar gọn / Topbar | **4 tab:** `Tổng quan · Bộ đề · Kết quả · Chương trình` |

> **Lưu ý Arcade (`04.03`):** Thanh tab Học sinh dùng biến thể dark navy (`bg-[#06222C] border-t border-cyan-400/20`) để liền mạch với thẩm mỹ web-game nhưng giữ nguyên 5 điểm đến.

### 8.2. Danh sách màn Focused (ẩn sidebar / ẩn bottom tab bar)
- **Public & Auth:** Landing (`01.01`–`01.03`), Đăng nhập (`01.04`–`01.06`), Đăng ký (`01.07`–`01.09`), Onboarding (`01.10`–`01.12`), 403/404 (`01.16`–`01.21`).
- **Làm bài & AI Tutor:** Làm bài tự luyện (`03.01`–`03.03`), Làm bài hạn giờ lớp (`06.22`–`06.24`), Gia sư AI (`03.10`–`03.12`).
- **Arcade:** Màn chơi (`04.07`–`04.09`), Tổng kết (`04.10`–`04.12`), Bản đồ Đảo Kho Báu (`04.16`–`04.18`).
- **Live Quiz:** Chủ phòng chờ (`07.04`–`07.06`), Điều khiển Live (`07.07`–`07.09`), Nhập mã tham gia (`07.10`–`07.12`), Màn trả lời (`07.13`–`07.15`).
- **Studio:** Soạn đề & `Trợ lý AI` (`08.04`–`08.06`), Chọn từ ngân hàng (`08.07`–`08.09`), Cài đặt & Xuất bản (`08.10`–`08.12`).

### 8.3. Quy ước triển khai FE
- **Mobile (`max-w-[390px]`):** Sticky topbar `h-14 px-4`; mọi màn workspace có bottom tab bar phải đặt `pb-20` (hoặc safe-area inset tương đương).
- **Thành phần cuộn ngang:** Dùng strip cuộn ngang (`overflow-x-auto`) cho dãy số câu hỏi (`08.06`), filter chips và switcher mini-game (`04.06`).
- **Overlay:** Sử dụng Bottom Sheet (`rounded-t-3xl`) trên Mobile cho **Chat `Trợ lý AI` (`08.06`)** và các bảng bộ lọc/hành động nhanh.
- **Thuật ngữ dùng chung:** Thống nhất 100% tiếng Việt: **`Mã tham gia`** (không dùng PIN/Mã PIN), **`Người tham gia`** (Live), **`Trợ lý AI`** (Studio), **`Gia sư AI`** (Học sinh).

---

## 9. Checklist bàn giao kỹ thuật cho BE & FE

- [ ] **Chốt API ưu tiên P0 (BE):** Quyền xem & nhận xét bài nộp (`06.28`–`06.30`), tồn kho Ma trận đề (`08.19`–`08.21`), **Trợ lý AI** chat agent + stream tool-call + `proposedQuestions[]` (`08.04`–`08.06`), KPI Dashboard GV/Admin (`06.01`–`06.03`, `09.01`–`09.03`).
- [ ] **Chốt schema Arcade (`04.01`–`04.18`):** Tách rõ danh mục mini-game, tiến trình ải 3 sao, boosters (*Gợi ý*, *Đóng băng 5s*), tủ huy hiệu, lịch sử trận và Đảo Kho Báu.
- [ ] **Chuẩn hóa múi giờ hiển thị:** Backend lưu UTC, nhưng mọi email/báo cáo/UI hiển thị theo `Asia/Ho_Chi_Minh` (ví dụ báo cáo tuần phụ huynh: **08:00 sáng Thứ 2**).
- [ ] **Thống nhất bảng enum tiếng Việt dùng chung ở FE:** Loại câu hỏi, mức độ nhận thức, nguồn làm bài, trạng thái kiểm duyệt/thành viên lớp để tránh lặp mapping và tránh rò rỉ tên kỹ thuật.
- [ ] **Cấu hình Responsive App Shell ở FE:** Áp dụng đúng ma trận navigation Mục 8.1, danh sách màn Focused Mục 8.2 và mẫu Bottom Sheet Chat `Trợ lý AI` cho Mobile (`< 768px`).
