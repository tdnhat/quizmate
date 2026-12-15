# Arcade — Frontend

Phase 3, 4 và 5 của [kế hoạch Arcade](12-arcade-redesign-plan.md). Frontend gọi [Arcade API](14-arcade-api.md) để tạo, tiếp tục và kết thúc lượt luyện.

## Bật tính năng

Tài khoản Student bật **Settings → Developer mode** rồi chọn **Open Arcade**. Lựa chọn lưu riêng theo tài khoản trên trình duyệt và có hiệu lực ngay. Khi tắt, menu ẩn Arcade và đường dẫn trực tiếp chuyển về `/settings`. Cờ `VITE_ARCADE_PRACTICE` chỉ đặt mặc định khi chưa có lựa chọn. API vẫn kiểm tra quyền Student.

| Route | Layout | Chức năng |
| --- | --- | --- |
| `/arcade` | AppLayout | Tiếp tục từng phiên dở ngay trên thẻ, lọc chủ đề theo khối, môn và câu cần ôn |
| `/arcade/topics/:topicId` | AppLayout | Tổng quan, bắt đầu, tiếp tục, ôn sai và 5 lượt gần nhất |
| `/arcade/sessions/:sessionId` | FocusLayout | Chơi lượt chính, phản hồi, thử lại câu sai và kết thúc |
| `/arcade/sessions/:sessionId/summary` | AppLayout | Tổng kết, lỗi ban đầu kèm trạng thái đã sửa và đường luyện tiếp |
| `/arcade/history` | AppLayout | Lịch sử phân trang, lọc theo chủ đề qua `?topic=` |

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

## Vòng lặp luyện tập (Phase 5)

- **Ôn sai**: trang chủ đề, tổng kết và thẻ chủ đề ở trang chủ hiện số câu cần ôn. Review mistakes tạo phiên chỉ gồm các câu đó. Trả lời đúng gỡ câu khỏi danh sách ngay khi Check.
- **Tổng kết**: mỗi lỗi ban đầu có nhãn Corrected hoặc Not corrected theo kết quả vòng thử lại của chính phiên đó. Mở lại từ lịch sử giữ nguyên kết quả lúc kết thúc. Mở tổng kết của phiên chưa xong sẽ chuyển về phiên.
- **Lịch sử**: liệt kê phiên đã kết thúc, mới nhất trước, gồm chủ đề, thời gian, số đúng lần đầu và số đã sửa. Trang chủ đề hiện 5 phiên gần nhất và View all khi còn nhiều hơn.
- **Khôi phục phiên**: `sessionStorage` (`quizmate.arcade.view.{id}`) nhớ câu đang xem phản hồi. Tải lại trang hoặc Continue mở lại đúng phản hồi đó, sau đó Next đến câu chưa làm. Khi bộ nhớ bị chặn, phiên tiếp tục từ câu chưa làm.
- **Xử lý lỗi**: Check lỗi mạng giữ lựa chọn, đọc lại session và cho gửi lại với cùng `requestId`. Lỗi Retry hoặc Finish hiện ngay dưới phản hồi. Phiên, chủ đề hoặc tổng kết không tồn tại hiện trang lỗi có Retry. Lỗi tải lịch sử hiện inline.

## Bố cục trên điện thoại

- Trang phiên dùng khung như trang làm quiz. Header dính ở đầu trang, gồm Exit, tên chủ đề cắt gọn trên một dòng, số câu đã làm và thanh tiến độ. Trên điện thoại số câu rút thành `3/8`, trình đọc màn hình vẫn đọc đủ câu.
- Check, Undo, Reset, Next, Retry mistakes và View summary nằm trong thanh hành động dính ở đáy màn hình, nền `background-sunken`, chừa vùng an toàn. Board và phần phản hồi đưa nút vào thanh này qua `ActionBar`. Khi board đứng riêng, như trong test, nút hiện ngay dưới board.
- Trên điện thoại board bỏ khung thẻ để tiết kiệm chiều ngang. Lựa chọn ngắn của Odd one out và ngân hàng từ Recall xếp hai cột. Từ đánh giá như Correct answer xuống dòng khi ô hẹp.
- Danh sách chủ đề và lịch sử giới hạn tên ở hai dòng và cắt dòng phụ. Bộ lọc ở trang chủ xếp lưới hai cột. Nhóm nút ở trang chủ đề và tổng kết trải hết chiều ngang trên điện thoại.

## Thay đổi backend

`ArcadeTopicResponse` có thêm `activeSessionId`, là phiên chưa kết thúc mới nhất của học sinh trong chủ đề. Trang chủ và trang chủ đề dùng giá trị này cho Continue.

`ArcadeSummaryResponse` có thêm `correctedPositions`, là vị trí các lỗi ban đầu đã trả lời đúng ở vòng thử lại.

## Kiểm chứng

- [x] Vitest cho `sessionState`, `latestTopic`, navigation theo cờ và luồng session: chấm, gửi lại sau lỗi mạng với cùng `requestId`, Review later rồi chuyển sang tổng kết.
- [x] Integration test kiểm tra `activeSessionId` khi bắt đầu và sau khi kết thúc.
- [x] Vitest cho từng board: điền, thay, gỡ, Undo, Reset, kéo thả, đổi bước và trạng thái sau Check.
- [x] Chơi trọn một lượt Địa lý Việt Nam trên trình duyệt với stack riêng: migration trên database mới, nhập 24 câu mẫu qua `POST /api/arcade/challenges/import`, đăng nhập Student, chơi đủ bốn game, sai 2 câu, reload giữa lượt, Retry mistakes rồi xem tổng kết 6/8 với 2 câu đã sửa.
- [x] Vitest cho tổng kết (nhãn đã sửa, chuyển về phiên chưa xong), lịch sử (lọc, tên chủ đề, trạng thái trống) và khôi phục phản hồi sau reload.
- [x] Trên stack riêng: một lượt Fractions còn 2 câu cần ôn, tổng kết hiện đúng nhãn, Review mistakes, reload giữ phản hồi, Exit rồi Continue, hoàn tất ôn về 0 câu cần ôn, lịch sử lọc theo chủ đề hiện cả hai phiên.
- [ ] Kiểm tra light/dark, 320px, zoom 200% và bàn phím trên các trang mới.
