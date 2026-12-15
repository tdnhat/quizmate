# Nâng cấp UI/UX QuizMate Arcade

15/12/2026 · Đã sửa giao diện theo PR 1–3, chờ kiểm chứng · Student trên `/arcade`

Mục tiêu là giúp học sinh biết nên luyện gì, hiểu thao tác ngay từ câu đầu và thấy mình đã tiến bộ ở đâu sau một lượt. Ưu tiên cách tương tác với câu hỏi trước khi thêm hiệu ứng.

## Căn cứ và giới hạn

Lượt thử local với Fractions đi qua bốn game, đúng 7/8 lần đầu, sửa được một câu và lưu lịch sử. Trong Recall, ô trống thứ 2 và thẻ đáp án “2” cùng hiện số 2. Khi thao tác theo nhãn, trình duyệt chọn nhầm ô thay vì điền số. Đây là tình huống cần kiểm tra với học sinh, chưa phải kết luận về tỷ lệ người dùng gặp khó khăn.

Giữ [luật chơi](12-arcade-redesign-plan.md), [API](14-arcade-api.md), [khôi phục phiên](15-arcade-frontend.md) và cờ `VITE_ARCADE_PRACTICE`. Dùng dữ liệu hiện có. Không thêm đồng hồ, điểm thưởng, bảng xếp hạng hay thay đổi cách chấm. Chỉ sửa luồng Student, tách biệt với prototype `/__arcade` và Solo.

## Tiến độ 15/12/2026

- PR 1 đã thêm chỉ báo lượt sửa và cập nhật khung phản hồi. Cần kiểm tra focus, thao tác chạm và chiều cao thanh hành động ở 320 px.
- PR 2 đã thay danh sách bằng thẻ, gắn Continue với từng phiên và ưu tiên ôn khi không có phiên dở. Đã viết ca kiểm tra nhiều phiên và danh sách ôn trống.
- PR 3 đã tách số liệu phiên khỏi danh sách ôn hiện tại, đưa câu chưa sửa lên trước và thu gọn lời giải của câu đã sửa. Lịch sử giữ bộ lọc và phân trang theo URL như trước.
- Đã kiểm tra một phần bằng agent-browser trên local. Chưa chạy build hoặc bộ test tự động. Các checkbox bên dưới dùng để ghi nhận kết quả nghiệm thu.

### Kiểm tra trình duyệt ngày 15/12/2026

- 320 × 700, giao diện sáng. Đã sửa nút Continue bị thanh điều hướng che khi mở trang. Bấm được trực tiếp để tiếp tục Fractions. Ba ô Build vừa một hàng. Tổng kết phiên đầu hiển thị 7/8 và một lỗi đã sửa trước các nút, tách biệt với 6 câu đang cần ôn.
- Recall 8/12 ở 320 px. Dùng board thật với fixture trong trình duyệt, chọn 2 rồi 3, Check trả ID [1, 3] và không tràn ngang. Chưa gửi đáp án tới server.
- 390 × 844. Tiếp tục phiên Fractions ở Build, không tràn ngang. 1440 × 900. Kiểm tra chiều rộng trang chủ và đường dẫn tới phiên đang mở.
- 390 × 844, dark mode. Hoàn thành Prime numbers qua cả bốn game. Dùng Tab và Enter ở câu Recall đầu, reload giữ phản hồi, Next đưa focus về đề. Cố ý chọn sai câu Odd, sau đó sửa đúng ở vòng retry. Tổng kết và lịch sử lọc theo chủ đề cùng ghi 7/8 lần đầu và 1 câu sửa đúng. Không sửa phiên Fractions đang dở.
- Giả lập trì hoãn gửi XHR 1,6 giây trong tab local. Trước sửa, Enter liên tiếp tạo hai POST cho một câu. Sau khi khóa gửi đồng bộ trong session container, hai lần Enter trên Build chỉ tạo một POST answers (200). Đã thêm ca hồi quy cho hai lần kích hoạt trước khi render lại. Chưa chạy bộ test tự động.
- 320 × 700, giao diện sáng. Từ trang chủ đề Prime numbers, dùng Tab và Enter để bắt đầu, chơi hết 8 câu qua cả 4 game và mở tổng kết. Focus chuyển đến phản hồi sau mỗi lượt chấm. Không tràn ngang ở các trạng thái phản hồi và lịch sử. Tổng kết 8/8, không có lỗi cần ôn. Lịch sử lọc theo chủ đề hiển thị riêng lượt 8/8 và lượt trước 7/8 đã sửa 1 câu.
- Giả lập lỗi mạng trước khi server nhận câu đầu bằng cách chặn yêu cầu gửi đáp án. Giao diện báo lỗi và giữ lựa chọn 2. Bỏ chặn và bấm Check lại bằng bàn phím thành công. Nhật ký phiên có 1 yêu cầu gián đoạn và 8 POST trả 200 cho 8 câu. Chưa mô phỏng trường hợp mất phản hồi sau khi server đã lưu.
- Chưa hoàn tất toàn bộ ma trận, kiểm tra trình đọc màn hình và pilot học sinh.

## Luồng đề xuất

| Tình huống | Hành động nổi bật | Kết quả |
| --- | --- | --- |
| Lần đầu vào Arcade | Chọn thẻ chủ đề | Trang chủ đề giới thiệu cách chơi và nút bắt đầu |
| Có phiên dở | Continue practice ngay trên trang chủ | Mở đúng activeSessionId, không tạo phiên mới |
| Có câu cần ôn | Hiện số câu bên cạnh tên chủ đề | Mở chủ đề và chọn luyện lại |
| Đang chơi | Chọn đáp án → Check → đọc giải thích → Next | Chỉ chuyển câu khi học sinh chủ động |
| Sai ở lượt đầu | Retry mistakes hoặc Review later | Cho sửa một vòng hoặc kết thúc |
| Đã xong | Ôn câu còn sai hoặc chọn chủ đề khác | Có thể xem lại phiên trong Practice history |

## PR 1 · Ưu tiên cao nhất — Bàn chơi và phản hồi

Đã chỉnh nhãn ô, chỉ báo vị trí tiếp theo, gợi ý cạnh Check và khóa bàn chơi khi gửi. Đã viết ca kiểm tra Recall 8/12 và trạng thái chờ. Các ô nghiệm thu giữ mở đến khi xác minh trên trình duyệt.

Trong `frontend/src/features/arcade/views/boards/`, chỉnh `board-parts.tsx` và bốn board hiện có. Dùng `session-header.view.tsx` cho tiến độ, `challenge-feedback.view.tsx` cho kết quả. Giữ cách đặt thanh hành động hiện tại nếu kiểm tra ở chiều rộng 320 px vẫn đạt.

Ví dụ Recall trên điện thoại, khi đã điền ô đầu tiên:

```text
Exit          Fractions          5 / 8
Recall · Reduce 8/12

Your answer
[ Space 1 · 2 ] [ Space 2 · __ ]

Choose a number
[ 4 ]   [ 2 ✓ ]   [ 6 ]   [ 3 ]

1 of 2 filled           Reset    Check
```

- [ ] Recall dùng viền nét đứt cho ô trống, viền rõ cho ô đang nhận đáp án, nút đặc cho thẻ có thể chọn. Dùng nhãn chung “Space 2 of 2” cho nội dung bất kỳ. Không suy đoán nhãn tử số và mẫu số từ đề. Phân biệt tên truy cập của ô và thẻ.
- [ ] Build đặt chuỗi đã ghép trên ngân hàng thẻ. Cho thay một vị trí và lấy lại thẻ đã dùng bằng chạm hoặc bàn phím. Kiểm tra cả hai thứ tự hợp lệ của phép cộng 5/6.
- [ ] Odd one out hiển thị lựa chọn hiện tại bằng dấu chọn và đường viền. Cho đổi trước Check, không tự gửi.
- [ ] Find the mistake tách “Chọn bước sai” và “Chọn cách sửa”. Làm nổi bật bước đang sửa, xóa lựa chọn sửa cũ khi đổi bước.
- [ ] Khi chưa đủ đáp án, ghi rõ còn thiếu gì cạnh Check. Khi gửi, khóa thao tác lặp. Sau Check, đặt focus vào phản hồi, hiện đúng/sai bằng chữ và biểu tượng, giải thích ngay dưới đáp án. Ngân hàng thẻ trở về trung tính.
- [ ] Khi chuyển câu, đưa focus về đề. Tiến độ phân biệt lượt đầu và lượt sửa. Chỉ dùng chuyển động ngắn khi điền ô hoặc cập nhật tiến độ, tắt khi bật reduced motion.

**Nghiệm thu** — Với câu rút gọn 8/12, chọn 2 rồi 3 bằng chuột, chạm và bàn phím mà không phải Reset. Chơi được cả bốn game, không mất câu đã chấm khi reload hoặc gửi lại sau lỗi mạng.

## PR 2 · Trang chủ và chủ đề

Chỉnh `containers/arcade-home.container.tsx` và `arcade-topic.container.tsx`. Tái sử dụng PageHeader, Button, StatusBadge, bộ lọc và token màu hiện có. Nội dung giao diện theo ngôn ngữ hiện tại trong `configurations/messages.const.ts`.

- [ ] Ưu tiên phiên đang dở, sau đó là chủ đề cần ôn, rồi danh sách còn lại. Nếu có nhiều phiên dở, mỗi chủ đề có nút tiếp tục riêng. Giữ bộ lọc lớp, môn và Needs review. Không lặp thẻ hoặc lồng nút trong liên kết.
- [ ] Thẻ hiển thị tên chủ đề trước, môn và lớp sau. Tách số câu có trong kho khỏi số câu cần ôn. Dùng biểu tượng và màu nhấn theo trạng thái, không hiển thị phần trăm thành thạo khi chưa có dữ liệu.
- [ ] Trang chủ đề ưu tiên Continue khi có phiên dở, sau đó là ôn lỗi nếu còn câu cần ôn, mặc định là Start. Giữ Start new là hành động phụ khi đang có phiên.
- [ ] Phân biệt chưa có nội dung, bộ lọc không khớp, đã ôn hết và lỗi tải. Chỉ hiện xóa bộ lọc hoặc thử lại khi phù hợp.

**Nghiệm thu** — Thoát giữa lượt rồi mở lại từ trang chủ bằng một lần chọn. Xác nhận cùng ID và đúng câu chưa chấm. Thử với Fractions, Prime numbers và bộ lọc không có kết quả.

## PR 3 · Tổng kết và lịch sử

Chỉnh `containers/arcade-summary.container.tsx`, `arcade-history.container.tsx` và `views/practice-history.view.tsx`.

- [ ] Hiện kết quả lần đầu lớn nhất. Ví dụ “7/8 đúng lần đầu · Đã sửa 1 · Còn 0”. Không đổi thành 8/8 sau retry.
- [ ] Ưu tiên câu chưa sửa, thu gọn câu đã sửa nhưng vẫn cho xem đáp án và giải thích. Khi đúng toàn bộ, bỏ phần lỗi trống.
- [ ] Dựa vào số câu cần ôn hiện tại của chủ đề để bật hành động ôn. Tách số này khỏi kết quả của phiên cũ. Khi không còn câu cần ôn, ưu tiên chọn chủ đề khác và giữ Practice again.
- [ ] Lịch sử hiển thị cùng cách tính điểm, mở đúng tổng kết, giữ bộ lọc chủ đề và trang khi quay lại.

**Nghiệm thu** — Kiểm tra đúng toàn bộ, sửa hết, còn sai sau retry và Review later. Mở lại một phiên cũ sau khi đã ôn xong để kiểm tra số liệu không bị ghi đè.

## Kiểm chứng trước khi mở rộng

- [ ] Mỗi PR bổ sung ca tương ứng vào `boards.test.tsx`, `arcade-pages.test.tsx` hoặc `arcade-session.container.test.tsx`. Giữ `sessionState`, requestId, tải trước board và cơ chế đọc lại phiên của container.
- [ ] Dùng agent-browser ghi ảnh trước/sau theo [ma trận nghiệm thu](16-arcade-validation-and-rollout.md) ở 320, 390 và 1440 px. Kiểm tra sáng/tối, bàn phím, reduced motion, đề tiếng Việt dài, thanh hành động không che đáp án. Kiểm tra cờ tắt và quyền Student.
- [ ] Chạy lại kịch bản Fractions 7/8 → sửa 1 → lịch sử. Kiểm tra mạng chậm, reload sau Check cuối và nhấn Check liên tiếp chỉ ghi một đáp án.
- [ ] Kiểm tra NVDA và VoiceOver trên thiết bị thật. Pilot ít nhất 5 học sinh theo [tiêu chí đã thống nhất](12-arcade-redesign-plan.md#product-validation). Ghi thời gian hiểu luật, số lần chọn nhầm ô/thẻ và khả năng tự tìm lại phiên dở. So sánh với giao diện cũ bằng câu tương đương.
- [ ] Cập nhật KB và bằng chứng nghiệm thu. Quyết định bật production riêng sau pilot, có thể tắt cờ và build lại frontend để rollback.
