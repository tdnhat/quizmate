# UI/UX Guardrails (Mandatory)

Áp dụng khi triển khai và review UI QuizMate. Xác định người dùng, việc họ cần hoàn thành và trạng thái đang xét. Dùng [quy tắc CR](README.md#consistency-rules), [Light Cyan](light-cyan.md), token và [component dùng chung](../../frontend/src/shared/ui/). Các quy ước về CTA, màu và kích thước vùng chạm là lựa chọn của QuizMate.

## 1. Phân cấp hành động

- Mỗi view có tối đa một CTA primary, tính cả header, nội dung và footer đang hiện. Mỗi modal hoặc drawer cũng có tối đa một. Khi modal mở, nền phải ngừng nhận tương tác. Không đặt hai primary cạnh nhau.
- Theo CR-02/18, đặt hành động cấp trang ở PageHeader, primary cuối cùng. Dùng secondary, outline hoặc IconButton có nền và viền cho hành động phụ. Nếu thiếu quyền, ẩn hành động tương ứng. Không tự đôn nút khác lên primary.
- Giữ các lệnh thường dùng cùng nhau theo thứ tự thao tác và thứ tự Tab. Trong Studio, đặt “Cài đặt” trước cặp “Xem trước” → “Xuất bản”. Khi thiếu chỗ, cho nhóm phụ xuống dòng hoặc tách hàng trước khi tách cặp này.
- Ví dụ trong Studio, khi “Xuất bản” là primary, “Xem trước” là phụ và “Đã lưu nháp” là trạng thái. Khi đang gửi, chặn gửi lặp, giữ nhãn rõ nghĩa và cho phép thử lại khi thất bại.

## 2. Nhóm và khoảng cách

- Đặt nhân bản, xóa và sắp xếp ngay trong hoặc sát header của mục. Với hàng danh sách, giữ tối đa một nút trực tiếp, đưa phần còn lại vào RowActions của hàng. Đặt thao tác phá hủy cuối menu và xác nhận theo CR-22/25. Chỉ hiện thanh hàng loạt khi có lựa chọn.
- Tách footer dialog hoặc sheet khỏi trường cuối bằng khoảng cách hoặc đường phân cách. Khi cuộn hay mở bàn phím ảo, vẫn phải thấy trường đang sửa và lỗi của nó.
- Dùng token khoảng cách theo bội số 4 px, ưu tiên 8 px giữa các điều khiển liên quan và 16 px giữa nhóm. Căn tiêu đề, dropdown và nút theo tâm vùng tương tác. Nếu nhãn dropdown lặp lại nội dung đã rõ, giữ tên truy cập khi ẩn nhãn trực quan.
- Dùng chung lưới cột cho tiêu đề và các hàng phương án. Đặt lỗi ở dòng riêng bắt đầu dưới ô nhập để chữ cái, menu và radio vẫn thẳng hàng. Kiểm tra cả khi lỗi dài hai dòng. Phân nhóm bằng khoảng trắng, đường kẻ mảnh hoặc nền nhẹ. Bỏ gạch chân số thứ tự, chấm đỏ và icon lặp khi trạng thái đã rõ.
- Mỗi nhóm nội dung chỉ có một lớp thẻ. Trong thẻ, hộp thoại hoặc ngăn bên, dùng tiêu đề, khoảng cách và đường phân cách để nhóm nội dung. Giữ dấu hiệu nhận biết vùng tương tác, trạng thái chọn và tiêu điểm bàn phím.
- Tránh viền lồng nhau. Có thể làm phẳng ô trong card nếu nhãn và vùng nhập vẫn dễ nhận ra ở trạng thái nghỉ trên màn hình cảm ứng. Tăng nền hoặc viền khi hover và focus. Giữ viền cần thiết để nhận biết ô nhập.

## 3. Ngữ nghĩa điều khiển

| Ý định | Điều khiển và cách kiểm tra |
| --- | --- |
| Chọn duy nhất trong nhóm | Radio cùng nhóm có tên, phím mũi tên đổi lựa chọn. Ví dụ câu Đúng/Sai chưa chọn vẫn để trống cho đến khi người dùng chọn. |
| Chọn nhiều hoặc xác nhận độc lập | Checkbox cho từng lựa chọn, Space chỉ đổi mục đang focus. |
| Bật/tắt một chế độ có hiệu lực ngay | Switch có nhãn ổn định, trạng thái bật/tắt đọc được. Nếu phải gửi form mới áp dụng, dùng checkbox. |
| Chuyển trang hoặc thực hiện lệnh | Link cho đích điều hướng, button cho lệnh. Nút phụ trong form không được vô tình submit. |

- Ưu tiên HTML gốc. Đặt tên nhóm bằng legend hoặc nhãn tương đương. Menu dùng icon cho toàn bộ lệnh hoặc bỏ hết, căn cùng cột. Dấu chọn trạng thái có cột riêng.
- IconButton có tên truy cập và tooltip khớp nhau (CR-26). Phân biệt các nút lặp lại theo mục. Ẩn hoặc vô hiệu hóa × khi rỗng, trả focus về ô sau khi xóa. Chỉ cho reset khi giá trị khác mặc định.

## 4. Màu và dark mode

- Dùng viền nhẹ cho card nghỉ trong dark mode. Dành viền nhấn sáng cho hover, focus hoặc selected. Trạng thái chọn vẫn phân biệt được khi focus chuyển đi.
- Popover lỗi hoặc cảnh báo dùng nền trung tính theo theme, nhấn bằng icon và chữ đỏ hoặc hổ phách. Tránh mảng đỏ đặc lớn. Lỗi cần có mô tả bằng chữ và màu ngữ nghĩa. Chỉ thêm icon khi giúp nhận biết trạng thái, tránh lặp icon trên từng dòng lỗi.
- Đo trên nền thực ở cả hai theme. Theo [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/#contrast-minimum), chữ thường đạt 4.5:1, chữ lớn 3:1. [Dấu hiệu thị giác cần để nhận biết điều khiển và trạng thái](https://www.w3.org/TR/WCAG22/#non-text-contrast) đạt 3:1 với màu kề. Viền trang trí không chịu ngưỡng này.

## 5. Nhập liệu, phản hồi và câu chữ

- Trong form gửi dữ liệu, giải thích * trước trường đầu tiên. Đánh * trên nhãn của mọi trường bắt buộc cho bước đó, kể cả trường cha phải chọn để mở trường con (CR-12). Đồng bộ required hoặc aria-required với điều kiện thực. Khi ẩn trường con, bỏ lỗi và ràng buộc không còn áp dụng. Phân biệt điều kiện xuất bản với điều kiện lưu nháp.
- Giữ nhãn khi đã nhập. Đặt hướng dẫn trước quyết định khó đảo ngược. Viết cách sửa cụ thể, ví dụ “Chọn môn học để xem danh sách chủ đề”. Không dùng mã lỗi hay tên thuộc tính làm lời nhắc.
- Bỏ dấu chấm cuối nhãn, tiêu đề ngắn và lời nhắc một cụm. Tránh nối nhiều trạng thái bằng “·”. Dùng “Tiêu đề”, “Chưa lưu”, “Nhập phương án”, “Chọn 1 đáp án đúng”. Bỏ câu hướng dẫn lặp lại nhãn. Giữ điều kiện lưu, hệ quả thao tác và ví dụ tính điểm khi chúng giúp người dùng quyết định.
- Không báo hàng loạt lỗi khi vừa mở nháp trống. Sau tương tác hoặc yêu cầu kiểm tra, gắn lỗi ngay dưới ô, dùng aria-invalid và liên kết thông báo bằng aria-describedby. Gộp lỗi client/server cùng trường và cùng nguyên nhân theo định danh mục ổn định. Hai câu khác nhau có thể cùng thiếu đáp án.
- Theo CR-05/24, gửi thất bại đưa focus đến ô lỗi đầu tiên. Mỗi mục trong checklist mở đúng câu và phần đang thu gọn, chờ ô xuất hiện rồi đưa focus đến ô với nhãn trong tầm nhìn. Sửa xong bỏ mục lỗi tương ứng. Lỗi chung nằm trong Alert của form, tránh toast trùng.
- Thông báo tiến trình và kết quả bằng vùng status khi cần, không giành focus khi tự lưu. Dành alert cho lỗi cần chú ý ngay. Giữ nội dung người dùng khi thử lại.

### Editor có lưu nháp và xuất bản

- Trong Studio, chỉ đánh dấu trường lỗi bằng viền đỏ. Giữ mô tả cho trình đọc màn hình qua `aria-describedby` và hiển thị nội dung lỗi trong checklist. Tóm tắt câu hỏi ở thanh bên và Tổng quan chỉ chiếm một dòng.
- Trong Studio, chỉ bật kiểm tra xuất bản và badge số lỗi sau lần bấm “Xuất bản” đầu tiên. Mở danh sách hoặc tự lưu không kích hoạt badge. Lỗi ngăn lưu nháp vẫn cần phản hồi riêng. Tính đủ lỗi cho checklist bằng quy tắc hiện có. Tách danh sách này khỏi lỗi hiện trong editor. Khi gửi, chỉ hiện lỗi tại trường đầu tiên cần sửa. Khi chọn một mục, chuyển sang trường tương ứng. Không tô đỏ tất cả ô trống cùng lúc. Nếu hai đáp án trùng nhau, liên kết thông báo với cả hai ô để người dùng biết cần so sánh gì.
- Tính cả tương tác làm mất đáp án đúng, như xóa phương án đang chọn hoặc bỏ chọn đáp án đúng cuối cùng. Khi đã bật kiểm tra xuất bản, báo lỗi ở nhóm đáp án ngay khi đó, giữ focus ở vị trí hợp lý, không tự chọn thay. Khi sửa xong, bỏ cả thông báo và liên kết lỗi đã hết hiệu lực.
- Phân biệt lưu nháp với xuất bản theo [quy tắc phiên bản](../../kb/shared/patterns/draft-publish.md). Khi còn thay đổi, ưu tiên trạng thái lưu và cho biết bản mới chưa xuất bản. Khi bản đã xuất bản khớp nội dung hiện tại, ưu tiên thời điểm xuất bản nếu có, ẩn “Đủ điều kiện xuất bản” và lời nhắc xuất bản lại. Vô hiệu hóa “Xuất bản” kèm lý do. Vẫn hiển thị lỗi thực nếu có.

## 6. Bàn phím, cảm ứng và bố cục hẹp

- Quy định rõ hover, focus-visible và cursor phù hợp (text cho nhập liệu, pointer cho lệnh khả dụng). Luôn có dấu hiệu tương tác khi thiếu hover. Giữ vòng focus rõ, thứ tự Tab hợp lý và focus không bị thanh cố định che.
- Modal giữ focus bên trong. Escape đi qua cùng cơ chế bảo vệ thay đổi chưa lưu như nút đóng. Khi đóng, trả focus về nút mở hoặc mục hợp lý gần nhất nếu nút đã bị xóa.
- Vùng chạm tối thiểu 44 × 44 CSS px. Theo CR-25, dùng tay kéo và phím mũi tên cho sắp xếp. Bổ sung cách chạm không cần kéo như “Chuyển lên” và “Chuyển xuống” trong menu của mục. Tránh cặp ↑ ↓ chen chúc và menu chỉ có một lệnh (CR-18). Giữ focus trên mục vừa di chuyển và thông báo vị trí mới.
- Theo CR-27, kiểm tra ở 320, 768, 1024 và 1440 CSS px với nhãn tiếng Việt dài. Cho toolbar xuống dòng, giữ hành động trong tầm với, không tràn ngang trang. Kiểm tra cả khi phóng to và khi giảm chuyển động.

## Cách kiểm chứng

Chọn tình huống liên quan đến thay đổi. Khi có preview, thử cả sáng và tối, bàn phím và cảm ứng. Ghi rõ phương thức thực sự đã dùng.

| Thử | Kết quả cần quan sát |
| --- | --- |
| Mở nháp → gửi thiếu → chọn lỗi trong mục ẩn → sửa → gửi lại | Không báo lỗi sớm, focus đến đúng ô kể cả lần hai, số lỗi giảm đúng. |
| Chọn lỗi khi A và B cùng trống → nhập A → tạo rồi sửa đáp án trùng | Ban đầu chỉ A báo lỗi. Khi trùng, cả hai ô cùng liên kết với lỗi. Sửa xong, hai ô hết lỗi và mỗi radio vẫn thẳng cột. |
| Hủy rồi xác nhận xóa đáp án đúng duy nhất → chọn lại | Hủy giữ nguyên đáp án. Xóa xong không tự chọn thay. Sau khi bấm xuất bản, nhóm báo thiếu đáp án đúng. Chọn lại thì hết lỗi. |
| Lưu nháp → mở lại → xuất bản → sửa → chờ tự lưu → mở lại → xuất bản lần nữa | Đối chiếu nội dung, đáp án đúng, quyền hiển thị và trạng thái trong editor và Thư viện. Xác nhận nút và nhãn đổi đúng sau mỗi lần tải lại ở cả hai theme. |
| Đổi thứ tự hai câu cùng lỗi → chọn lỗi thứ hai | Đúng câu nhận focus sau khi đổi vị trí. |
| Mở sheet trên màn hình hẹp → nhập ở ô cuối → đóng | Footer không che ô, nội dung chưa lưu được bảo vệ, focus trở về đúng chỗ. |
| Gửi hai lần khi mạng chậm → gặp lỗi → thử lại | Không ghi trùng, thông báo một lần, dữ liệu nhập còn nguyên. |

Với luồng ghi dữ liệu, phân biệt kiểm tra bằng mock với thao tác trên API thật. Chỉ ghi hoặc xuất bản trong phạm vi được phép. Dùng bài thử riêng tư nếu không cần kiểm tra chia sẻ, ghi lại ID và trạng thái cuối. Khôi phục tùy chọn giao diện ban đầu sau khi kiểm tra.

Gắn bằng chứng vào AC hiện có, nêu màn hình, trạng thái, kết quả và phần chưa kiểm chứng. Đọc mã không xác nhận được độ tương phản thực tế, trải nghiệm cảm ứng hoặc thông báo của trình đọc màn hình. Tuân thủ [phạm vi chạy kiểm tra](../../AGENTS.md).

## Cơ sở đối chiếu

- [WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/) hướng dẫn hành vi bàn phím của radio, checkbox, switch, menu và modal.
- [GOV.UK Error summary](https://design-system.service.gov.uk/components/error-summary/) hướng dẫn liên kết lỗi với ô nhập. QuizMate giữ focus ban đầu ở ô lỗi đầu tiên theo CR-24.
- WCAG 2.2 quy định [thao tác thay thế kéo](https://www.w3.org/TR/WCAG22/#dragging-movements), [focus không bị che](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum) và [thông báo trạng thái](https://www.w3.org/TR/WCAG22/#status-messages).
