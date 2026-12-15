# Arcade — API luyện tập theo chủ đề

Phase 2 của [kế hoạch Arcade](12-arcade-redesign-plan.md). [Frontend](15-arcade-frontend.md) dùng API này sau feature flag. [Prototype](13-arcade-prototype.md) vẫn dùng fixture trong tab. Xem [kết quả kiểm tra trên PostgreSQL](16-arcade-validation-and-rollout.md).

## Mô hình dữ liệu

| Bảng | Dữ liệu và ràng buộc |
| --- | --- |
| `arcade_challenge` | Mỗi phiên bản nội dung có bộ khóa duy nhất `(topic_id, code, revision)`. |
| `arcade_session` | Một phiên luyện theo `student_id` và `topic_id`. |
| `arcade_session_turn` | Mỗi vị trí trong phiên trỏ tới một phiên bản thử thách. Thử lại tạo lượt mới. |
| `arcade_session_answer` | Tối đa một câu trả lời cho mỗi `turn_id`. |
| `arcade_challenge_progress` | Một dòng cho mỗi `(student_id, topic_id, challenge_code)` để theo dõi lần luyện gần nhất và nhu cầu ôn qua các phiên bản. |

Tên trong API vẫn dùng `items` và `answer`. Tên bảng và cột là chi tiết lưu trữ nội bộ.

## Chuẩn bị nội dung

Migration `20261214190000_AddArcadePractice` thêm 5 bảng trống. Migration và snapshot được soạn thủ công, cần đối chiếu với EF Core trước khi phát hành. Không tự động nhập nội dung từ quiz, ngân hàng đề hoặc fixture.

Admin dùng `POST /api/arcade/challenges/import` cho mỗi bộ nội dung **đã duyệt**. Endpoint xuất bản ngay, không có hàng đợi duyệt. Mỗi batch có 1–100 câu cùng một Topic chính thức đang hoạt động. Mã câu duy nhất trong batch. Khi sửa, giữ code và tăng revision. Các phiên cũ giữ nguyên bản đã chọn.

Ví dụ một phần tử trong batch cho chủ đề phân số, thay topicId bằng ID thật.

```json
{
  "topicId": 1,
  "challenges": [
    {
      "code": "fraction-sum",
      "revision": 1,
      "game": "build",
      "prompt": "Build a sum equal to 5/6.",
      "choices": ["1/2", "+", "1/3", "1/6"],
      "slots": 3,
      "steps": [],
      "accepted": [[0, 1, 2], [2, 1, 0]],
      "explanation": "Three sixths plus two sixths gives five sixths."
    }
  ]
}
```

API trả số câu đã nhập. Chỉ hiển thị chủ đề có ít nhất 8 mã câu đã duyệt thuộc ít nhất 2 game, tính theo revision cao nhất từng mã. Bốn game dùng `recall`, `odd`, `build`, `repair`. Với recall, prompt có thể dùng `___` đánh dấu từng ô khi số dấu bằng `slots`. Với repair, steps chứa các bước và mỗi đáp án gồm chỉ số bước sai cùng chỉ số bản sửa. Các game khác gửi steps rỗng.

## Luồng Student

Tất cả đường dẫn dưới đây có prefix `/api/arcade`. Chỉ chủ phiên được đọc hoặc thay đổi phiên. ID phiên của người khác trả 404.

| Request | Cách dùng |
| --- | --- |
| GET /topics hoặc /topics/{id} | Danh mục, môn, khối, số câu, số cần ôn, lần luyện gần nhất và `activeSessionId` của phiên chưa kết thúc mới nhất |
| POST /sessions | Gửi `{"topicId":1,"review":false}`, nhận ID. Dùng true để chỉ ôn câu sai. |
| GET /sessions/{id} | Lấy items theo position, khôi phục feedback đã có. Câu chưa trả lời có feedback null. |
| POST /sessions/{id}/answers | Gửi position, requestId dạng UUID và answer dạng mảng số. Nhận ngay kết quả, đáp án và giải thích. |
| POST /sessions/{id}/retry | Sau vòng chính, thêm một lượt cho các câu sai. Nhận ID phiên và lấy lại session. |
| POST /sessions/{id}/finish | Kết thúc khi đã trả lời đủ. Có thể bỏ qua retry. Nhận ID phiên. |
| GET /sessions/{id}/summary | Tổng số câu chính, đúng lần đầu, đã sửa, còn sai, chi tiết lỗi ban đầu và `correctedPositions` |
| GET /history?topicId=1&page=1&pageSize=20 | Lịch sử đã hoàn thành, mới nhất trước. Bỏ topicId để lấy mọi chủ đề. PageSize tối đa 100. |

Position bắt đầu từ 0 và tiếp tục tăng trong vòng retry. Gửi ID gốc của lựa chọn theo thứ tự người học đặt vào ô, không gửi vị trí sau khi đảo. Với repair, phần tử đầu là chỉ số bước tính từ 0.

Giữ nguyên requestId, position và answer khi gửi lại cùng thao tác. Dùng lại requestId với dữ liệu khác hoặc trả lời sai lượt sẽ nhận 409. Khi không rõ trạng thái, đọc lại session trước khi tiếp tục. Mỗi lần chấm cập nhật danh sách ôn ngay trong giao dịch. Phiên chưa finish không hiện trong history.

## Kiểm chứng còn lại

- [x] Áp dụng migration trên PostgreSQL mới qua integration test. Snapshot khớp model Arcade. EF còn báo lệch index `IX_result_UserId` có từ trước Arcade.
- [ ] Kiểm tra migration trên database đã có dữ liệu và thử rollback trên database tạm.
- [x] Chạy [domain tests](../../backend/QuizMate.IntegrationTests/Tests/ArcadeSessionTests.cs) và [API tests](../../backend/QuizMate.IntegrationTests/Tests/ArcadeApiTests.cs), bao gồm gửi đồng thời và quyền sở hữu.
- [x] Kết nối frontend qua feature flag.
- [ ] Duyệt nội dung thật và nhập theo Topic.

## Treasure Island trong phiên Student

Admin có thể đặt `scene: "treasure-island"` cho một revision của câu `odd` hoặc `build`. Bốn lựa chọn phải là chuỗi số nguyên khác nhau từ 1 đến 99, không thêm số 0 ở đầu. Giữ nguyên các quy tắc slots, steps và accepted. Scene lưu trong JSON content hiện tại. Bỏ qua trường này hoặc gửi null để dùng board cũ.

[Batch mẫu](treasure-island-import.json) có 8 câu về số nguyên tố. Thay topicId 0 bằng ID chủ đề chính thức đang hoạt động trước khi import. Import xuất bản ngay. Nếu đã nhập các code này, tăng revision khi cập nhật.

GET session trả scene của từng item kể cả retry. Học sinh nhặt ngọc theo thứ tự rồi xác nhận. POST answers gửi ID gốc theo thứ tự nhặt, không gửi số in trên ngọc. Với câu thứ hai trong batch, nhặt 2 rồi 7 tương ứng answer [3, 0]. Hệ thống dùng cùng quy tắc chấm, lịch sử và ôn tập như các board khác. Khi đã chấm, board thông thường hiển thị lời giải. Chế độ này chỉ dùng cảnh bãi biển, không đồng bộ sao, xu hay checkpoint của game độc lập.

## Campaign Treasure Island

Route Student `/arcade/treasure-island` dùng cờ practice. Áp dụng migration `20261215120000_AddTreasureProgress` trước khi bật. Rollback xóa toàn bộ bản lưu campaign trên server.

GET và PUT `/api/arcade/treasure-island` chỉ truy cập bản lưu của Student đăng nhập. GET trả version 0 nếu chưa có. PUT gửi bản lưu đầy đủ và version đã đọc, nhận version mới. Ghi đồng thời cùng version chỉ thành công một lần, yêu cầu cũ nhận 409. Khi lỗi, client dừng gửi, giữ bản cục bộ nếu storage khả dụng và cho tải lại để chọn bản. Thay đổi cài đặt không gửi PUT.

```json
{"version":0,"stars":[3,0,0,0,0],"coins":[[0,1,2],[1],[],[],[]],"run":{"level":1,"stage":2,"misses":[0,1,0]},"ended":false}
```

Stars là bitmask từng màn (1 hoàn thành, 2 đủ xu, 4 đúng ngay lần đầu). Mỗi màn có các ID xu 0–2. Run null khi không có màn dở. Level tính từ 0, stage là số cổng đã mở. Server kiểm tra cấu trúc và thứ tự mở khóa nhưng không xác minh từng thao tác chơi. Không dùng dữ liệu này để tính điểm học tập, xếp hạng hoặc cấp thưởng có giá trị. Điểm luyện tập vẫn qua POST answers.
