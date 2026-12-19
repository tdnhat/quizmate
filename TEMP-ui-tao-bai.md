# Ghi chú tạm: thiết kế lại tạo bài trắc nghiệm

> **Bản nháp.** Đối chiếu với [Quiz Studio hiện hành](kb/frontend/areas/quiz-studio.md) trước khi dùng.

Đây là đặc tả từ bản phác thảo, chưa phải giao diện đã triển khai.
Mục tiêu: luồng cơ bản ít chữ, dễ dùng với người không chuyên; các tùy chọn nâng cao vẫn có sẵn khi cần.

## Bố cục
- Desktop: hai cột, danh sách câu hỏi bên trái và vùng biên tập rộng bên phải; không có cột cài đặt cố định.
- Đầu trang: tên bài có thể sửa, trạng thái bản nháp, Xem trước và Xuất bản như hiện có.
- Danh sách: số thứ tự, câu đang chọn nổi bật, nút thêm câu; câu đã có nội dung nên có bản xem trước ngắn.
- Trên màn hình hẹp: dải câu hỏi cuộn ngang, editor toàn chiều rộng; tránh tràn ngang và giữ điều khiển dễ chạm.

## Luồng cơ bản
- Editor hiển thị “Câu hỏi N”, ô nhập câu hỏi và lựa chọn dạng câu dễ hiểu như “Một đáp án đúng”.
- Phương án là các hàng A, B... có ô nhập rộng và hành động “+ Phương án”.
- Cột “Đáp án đúng” ở cuối hàng: radio cho một đáp án đúng, checkbox cho nhiều đáp án; không lặp chữ trên từng hàng.
- Dấu chọn nhỏ nhưng vùng nhấn ít nhất 44 px; có nhãn truy cập theo phương án, tương phản và trạng thái rõ, dùng được bằng bàn phím.
- Giữ các dạng câu, thao tác thêm/xóa/sắp xếp và giá trị hiện có; chuyển dạng hay câu không được làm mất dữ liệu ngoài hành vi đã thiết kế.

## Tùy chọn nâng cao
- Đặt dưới phương án, đóng mặc định. Khi đóng chỉ hiện nhãn “Tùy chọn nâng cao”, không liệt kê các option.
- Mở khi cần để dùng cài đặt hiện có như điểm, chủ đề, mức độ, thời gian, âm thanh. Không xóa giá trị khi đóng.
- Nút mở/đóng cần trạng thái truy cập; nếu trường ẩn có lỗi, mở vùng tương ứng để người dùng thấy và sửa.

## Kiểm tra khi triển khai
- Thử tạo/sửa/lưu câu một và nhiều đáp án, thêm/xóa/sắp xếp, chuyển loại; kiểm tra giá trị sau khi mở lại.
- Thiếu đáp án đúng: lỗi cạnh nhóm phương án, focus tới lựa chọn khi Lưu kể cả lần thứ hai; chọn hợp lệ thì lỗi biến mất.
- Kiểm tra Tab, Space, phím mũi tên, nhãn đọc màn hình; thử desktop và màn hình hẹp, không chỉ dựa vào test tự động.

## Trạng thái hiện tại
- Codex báo đã sửa vị trí lỗi/focus và tab Thư viện, 178 test qua; kiểm tra UI thực tế chưa hoàn tất vì kết nối trình duyệt bị ngắt.
- Hai thay đổi trực tiếp chưa lưu vừa thử đã được hoàn tác theo yêu cầu; chưa triển khai bản phác thảo.
- Xem lại các thay đổi hiện có trước khi sửa để không ghi đè công việc của Codex.
## Phác thảo và cách triển khai (đề xuất, chưa sửa code)

![Phác thảo tạo câu hỏi](phac-thao-tao-cau-hoi.png)

Phạm vi là giao diện biên soạn; hình chỉ là tham khảo, chưa phải UI đã triển khai. Giữ dữ liệu và hợp đồng lưu/chấm hiện có; xem thử không làm bẩn form hoặc để lộ đáp án cho người làm bài.

### Điểm nối với form hiện tại

Container `question-editor.container.tsx` đang dùng `useWatch(questionType)`, `useFieldArray(answers)`, `markCorrect`, `answersForTypeChange` và `answersArray.move`. Tách UI theo dạng, nhưng giữ form là nguồn dữ liệu duy nhất; dùng `field.id` ổn định làm key.

Trước khi đổi dạng, phát hiện dữ liệu không chuyển được; giữ nháp theo dạng trong phiên hoặc hỏi trước khi thay thế. Không tự biến True/False thành đáp án điền trống. Kiểm tra schema, adapter và API trước khi đổi cấu trúc lưu.

### Theo từng dạng

**Một/nhiều đáp án:** Mỗi hàng có ô nhập và điều khiển đúng. Ánh xạ về `isCorrect`: một đáp án thì chọn mới bỏ chọn cũ; nhiều đáp án cho phép chọn độc lập. Giữ thêm/xóa, giới hạn hiện tại, lỗi cạnh trường; chỉ hiện chấm từng phần khi dạng hỗ trợ.

**Đúng/Sai:** Hai thẻ Đúng và Sai chọn trực tiếp một đáp án đúng; nhãn cố định, trạng thái không chỉ được biểu đạt bằng màu. Ánh xạ về giá trị hiện có, bảo đảm đúng một lựa chọn.

**Điền trống:** Cho bôi chọn đoạn trong câu hỏi rồi tạo một ô trống; có nút chèn tại con trỏ nếu không bôi chọn. Danh sách biến thể là các ô/chip thêm và xóa được; giữ cờ phân biệt hoa/thường. Dùng hợp đồng một ô và cách so khớp hiện có; kiểm tra serialize/khôi phục trước khi dùng ký hiệu mới.

**Ghép cặp:** Nhập hai cột; kéo từ thẻ trái sang phải hoặc chọn lần lượt hai thẻ để nối. Giữ kết nối theo ID ổn định, cho hủy/nối lại và thêm/xóa cặp. Chuyển liên kết về cấu trúc cặp trái/phải hiện có khi lưu; kiểm tra quy tắc trùng và số cặp tối thiểu theo schema.

**Sắp xếp:** Các mục nhập là thứ tự đúng; kéo tay nắm để đổi vị trí hoặc dùng nút ↑/↓. Khi thả hợp lệ gọi `answersArray.move`, cập nhật thứ tự và focus; hủy kéo không ghi. Xem thử xáo trộn bản sao, không đổi thứ tự đúng trong form.

### Tương tác, tiếp cận và kiểm tra

Kéo chỉ là một cách: hỗ trợ chạm, Tab/Space và nút ↑/↓ hoặc chọn hai thẻ. Nút có tên, trạng thái và focus rõ; thông báo vị trí/kết quả nối bằng vùng live, báo lỗi tại nhóm và trường. Kiểm tra màn hình hẹp và trình đọc màn hình thực tế.

`dnd-kit` là ứng viên cho kéo/sắp xếp; đánh giá phiên bản React, cảm biến chuột/chạm/bàn phím và tích hợp `move` trước khi chọn. Giữ phương án không kéo, không coi thư viện tự giải quyết toàn bộ accessibility. Chưa cài thư viện.

Kiểm thử: tạo/sửa/lưu/mở lại từng dạng; thêm/xóa, đổi dạng và hủy đổi không mất dữ liệu; chọn đúng, ghép/nối lại, kéo và ↑/↓; xem thử không đổi form. Thử dữ liệu rỗng/trùng, cờ hoa/thường, chấm từng phần, lỗi focus và thao tác chuột, chạm, bàn phím.

Trình tự đề xuất: đối chiếu model và chấm điểm → tách editor theo dạng → triển khai điều khiển và adapter → kiểm thử round-trip, responsive, accessibility. Những quyết định về ký hiệu ô trống, quy tắc ghép và công thức điểm từng phần phải đối chiếu backend trước khi thực hiện.
