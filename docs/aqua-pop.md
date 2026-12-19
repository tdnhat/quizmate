# QuizMate · Aqua Pop

Bản thử dành cho môi trường phát triển nằm tại `/__ui?tab=aqua`. Ba bài mẫu dùng dữ liệu cục bộ. Điểm, chuỗi ngày học và thao tác lưu trong bản thử không ghi vào tài khoản.

## Nhận diện

Trong Aqua Pop và Feedback, teal đậm (#006E72) trên nền sáng và teal nhạt (#64D9CE) trên nền tối dùng cho thương hiệu, lựa chọn và focus. Xanh lá và đỏ dành cho kết quả đúng và sai. Mật ghép từ ba ô bo góc và dấu ✓ của QuizMate, với một ô cười nghiêng. Hình môn học dùng cùng khung và nét đơn sắc. Ưu tiên ảnh bìa người dùng.

Badge trạng thái và thông báo lỗi dùng nền trung tính. Đồng hồ đánh dấu trạng thái chờ, dấu ✓ teal cho thành công, dấu chấm than đỏ dịu cho lỗi. Nhãn chữ vẫn nêu rõ từng trạng thái.

## Trạng thái component

| Thành phần | Mặc định | Rê chuột và nhấn | Trạng thái khác |
| --- | --- | --- | --- |
| Primary | Nền teal, chữ trắng. Nền teal nhạt, chữ mực ở chế độ tối | Đậm màu khi rê chuột. Cạnh 3px hạ còn 1px khi nhấn | Khóa khi bận, hiện vòng chờ. Vô hiệu hóa thì bỏ cạnh nổi |
| Secondary | Nền thẻ, viền rõ | Đổi viền và nền teal nhạt, hạ 2px khi nhấn | Giữ kích thước khi khóa |
| Icon button | Biểu tượng có tên truy cập | Nền nhẹ khi rê chuột, đậm hơn lúc nhấn. Tooltip khi rê chuột hoặc focus | Có thể giải thích lý do khóa qua tooltip |
| Quiz Card | Ảnh bìa hoặc SVG theo môn. Tên bài là liên kết | Viền teal, thẻ nhấc 2px rồi trở về khi nhấn | Nút lưu tách khỏi liên kết. Bìa lỗi dùng SVG |
| Answer Option | Vòng tròn chọn một, ô vuông chọn nhiều | Viền teal khi rê chuột. Khi chọn có dấu riêng và aria-pressed | Khóa sau khi gửi. Chỉ dùng ✓ xanh lá và ✕ san hô khi được xem kết quả |
| Progress | Thanh 12px, số hiện tại và tổng trong bài mẫu | Không tương tác | Chuyển độ rộng 200ms. Khi chưa biết tiến độ, dùng trạng thái bất định |
| Score và streak | Lưới dấu cộng kèm điểm, lịch có dấu ✓ kèm số ngày | Không tương tác | Chỉ hiển thị dữ liệu có thật ở màn sản phẩm. Streak hiện chỉ có mẫu |
| Banner và toast | Banner nằm cạnh câu trả lời, toast cho hành động ngắn | Không yêu cầu đóng banner | Đúng, sai và đúng một phần có biểu tượng riêng. Không phát thêm toast cho cùng kết quả |
| Điều hướng | Logo, nhãn ngắn, biểu tượng | Nền dịu khi rê chuột. Trang hiện tại dùng nền teal nhạt, nét đậm và aria-current | Giữ nhóm theo quyền, menu thu gọn và điều hướng di động |

## Bố cục Gallery

Theo chiều rộng vùng nội dung sau khi trừ lề, từ 52rem trở lên bài tập và danh sách nằm cạnh nhau. Từ 56rem trở lên Gallery hiện các tab. Ở chiều rộng nhỏ hơn, dùng menu chọn mục với phím mũi tên, Enter và Escape. Khi đổi bài, focus chuyển về vùng bài tập. Khi làm lại, focus trở về câu hỏi.

## Quy ước

Dùng token tại `frontend/src/styles/theme.css` và component trong `frontend/src/shared/ui`. Nunito dành cho tiêu đề và thành tích. Be Vietnam Pro dành cho câu hỏi và văn bản. Mật xuất hiện khi đạt bài có ngưỡng điểm. Không dùng mascot để gợi ý kết quả chưa công bố.

Icon 24 × 24 dùng nét 2px, đầu và góc tròn. SVG trang trí ẩn khỏi trình đọc màn hình. Giữ vòng focus 2px, không truyền đạt kết quả chỉ bằng màu. Khi người dùng giảm chuyển động, tắt hiệu ứng dịch chuyển.
