# Arcade — Frontend

Phase 3 và 4 của [kế hoạch Arcade](12-arcade-redesign-plan.md). Frontend gọi [Arcade API](14-arcade-api.md) để tạo, tiếp tục và kết thúc lượt luyện.

## Bật tính năng

Build frontend với `VITE_ARCADE_PRACTICE=true`. Khi cờ tắt, router không đăng ký route Arcade và navigation không hiện mục Arcade. Chỉ tài khoản có vai trò Student mở được các trang này, đúng với quyền của API.

| Route | Layout | Chức năng |
| --- | --- | --- |
| `/arcade` | AppLayout | Tiếp tục lượt gần nhất, tìm và lọc chủ đề theo khối, môn và câu cần ôn |
| `/arcade/topics/:topicId` | AppLayout | Tổng quan, bắt đầu, tiếp tục, ôn sai và 5 lượt gần nhất |
| `/arcade/sessions/:sessionId` | FocusLayout | Chơi lượt chính, phản hồi, thử lại câu sai và kết thúc |
| `/arcade/sessions/:sessionId/summary` | AppLayout | Tổng kết, lỗi ban đầu và đường luyện tiếp |

Lịch sử đầy đủ tại `/arcade/history` thuộc Phase 5.

## Cấu trúc

Feature `frontend/src/features/arcade` theo cấu trúc chung: `api`, `hooks` (TanStack Query), `models/request|response`, `configurations/messages.const.ts`, `containers` và `views`.

- **Session container** suy ra trạng thái từ dữ liệu server bằng `sessionState`: câu đang làm là lượt đầu tiên chưa có feedback. Tải lại trang tiếp tục từ câu đó. Khi mọi lượt đã chấm, màn hình giữ phản hồi cuối cùng cùng hành động thử lại hoặc tổng kết.
- **Gửi câu trả lời** dùng một `requestId` cho mỗi cặp vị trí và đáp án. Mất kết nối thì đọc lại session. Gửi lại cùng đáp án dùng lại ID, nên server chỉ ghi một lần.
- **Board** nhận `BoardProps` gồm lượt chơi, trạng thái đang gửi và `onCheck`. Registry `views/boards/index.ts` lazy-load board theo game.
- **Component dùng chung trong feature** gồm `SessionHeader`, `SegmentedProgress`, `ChallengeFeedback` và `PracticeHistory`.
- **Exit** hỏi xác nhận rồi về trang chủ đề. Phiên chưa kết thúc vẫn mở và hiện nút Continue practice.

## Bốn game (Phase 4)

Mỗi game có module riêng trong `views/boards`, dùng chung `BoardFrame` (hướng dẫn, board, thanh Undo/Reset/Check), `AnswerTile` và `AnswerSlot`. Trạng thái sau Check theo AnswerOption: Correct, Your answer và Correct answer luôn đi kèm icon và chữ.

| Game | Thao tác | Đánh dấu sau Check |
| --- | --- | --- |
| Recall | Chạm mảnh để điền ô đang chọn hoặc ô trống đầu tiên. Chọn ô để thay, chạm mảnh đã dùng để gỡ. Reset. | Từng ô so với đáp án |
| Odd one out | Chọn một phần tử, đổi được trước khi Check | Lựa chọn của người học và đáp án đúng |
| Build it | Như Recall, thêm kéo thả vào ô và Undo | Cả câu trả lời, vì có thể có nhiều thứ tự đúng |
| Find the mistake | Chọn bước sai rồi chọn bản sửa. Đổi bước xóa bản sửa. Reset. | Bước đã chọn, bước cần sửa. Bản sửa chỉ được đánh dấu khi chọn đúng bước |

Prompt Recall có thể chứa `___` cho từng ô. Khi số `___` bằng `slots`, câu được hiển thị trên board với ô trống tại chỗ và tiêu đề đổi thành Complete the statement. Nếu không, các ô xếp thành một hàng dưới câu hỏi.

## Thay đổi backend

`ArcadeTopicResponse` có thêm `activeSessionId`, là phiên chưa kết thúc mới nhất của học sinh trong chủ đề. Trang chủ và trang chủ đề dùng giá trị này cho Continue.

## Kiểm chứng

- [x] Vitest cho `sessionState`, `latestTopic`, navigation theo cờ và luồng session: chấm, gửi lại sau lỗi mạng với cùng `requestId`, Review later rồi chuyển sang tổng kết.
- [x] Integration test kiểm tra `activeSessionId` khi bắt đầu và sau khi kết thúc.
- [x] Vitest cho từng board: điền, thay, gỡ, Undo, Reset, kéo thả, đổi bước và trạng thái sau Check.
- [x] Chơi trọn một lượt Địa lý Việt Nam trên trình duyệt với stack riêng: migration trên database mới, nhập 24 câu mẫu qua `POST /api/arcade/challenges/import`, đăng nhập Student, chơi đủ bốn game, sai 2 câu, reload giữa lượt, Retry mistakes rồi xem tổng kết 6/8 với 2 câu đã sửa.
- [ ] Kiểm tra light/dark, 320px, zoom 200% và bàn phím trên các trang mới.
