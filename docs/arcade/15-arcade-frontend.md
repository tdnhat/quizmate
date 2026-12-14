# Arcade — Frontend foundation

Phase 3 của [kế hoạch Arcade](12-arcade-redesign-plan.md). Frontend gọi [Arcade API](14-arcade-api.md) để tạo, tiếp tục và kết thúc lượt luyện.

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
- **Board** nhận `BoardProps` gồm lượt chơi, trạng thái đang gửi và `onCheck`. Registry `views/boards.ts` lazy-load board theo game. Hiện cả bốn game dùng board của prototype qua `interim-board.view.tsx`. Phase 4 thay từng game bằng module riêng.
- **Component dùng chung trong feature** gồm `SessionHeader`, `SegmentedProgress`, `ChallengeFeedback` và `PracticeHistory`.
- **Exit** hỏi xác nhận rồi về trang chủ đề. Phiên chưa kết thúc vẫn mở và hiện nút Continue practice.

## Thay đổi backend

`ArcadeTopicResponse` có thêm `activeSessionId`, là phiên chưa kết thúc mới nhất của học sinh trong chủ đề. Trang chủ và trang chủ đề dùng giá trị này cho Continue.

## Kiểm chứng

- [x] Vitest cho `sessionState`, `latestTopic`, navigation theo cờ và luồng session: chấm, gửi lại sau lỗi mạng với cùng `requestId`, Review later rồi chuyển sang tổng kết.
- [x] Integration test kiểm tra `activeSessionId` khi bắt đầu và sau khi kết thúc.
- [ ] Chơi trọn lượt trên trình duyệt với API thật và nội dung đã nhập, gồm reload giữa lượt.
- [ ] Kiểm tra light/dark, 320px, zoom 200% và bàn phím trên các trang mới.
