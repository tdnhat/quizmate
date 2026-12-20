# Arcade — Đặc tả và prototype luyện tập theo chủ đề

[Plan tổng thể](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/12-arcade-redesign-plan.md) · [Design system](../design-system/README.md) · [Source prototype](../../frontend/src/features/arcade/pages/prototype/arcade-prototype.page.tsx)

## Phạm vi Phase 0–1

Mở `/__arcade/classic` trên frontend development server. Route này dùng dữ liệu mẫu, không yêu cầu đăng nhập và không xuất hiện trong menu hay router production. Cả bốn game chạy độc lập với Solo Quiz.

Bản mẫu có 24 thử thách, chia đều cho Fractions, Prime numbers và Địa lý Việt Nam. Tên chủ đề, khối và môn là nhãn mẫu. Trước khi dùng thật cần đối chiếu Topic trong Curriculum và duyệt nội dung. Mục tiêu 72 câu áp dụng cho bộ chính thức.

## Luồng và trạng thái

```text
Arcade → Filter / Search → Topic → Start practice ─┐
                            └───→ Review mistakes ─┤
                                                  ↓
        Next challenge ← Feedback ← Check ← Challenge
                              ↓ cuối vòng chính
                   ┌──────────┴──────────┐
              Retry mistakes        Review later
                   ↓                     ↓
             Check → Feedback ──────→ Summary ← History
```

- Home cho phép tìm theo tên, lọc theo khối, môn và chủ đề có lỗi sai. Continue practicing mở chủ đề vừa hoàn thành gần nhất.
- Mỗi lượt chính lấy 8 câu duy nhất. Ưu tiên 3 câu cần ôn, sau đó câu chưa gặp rồi câu lâu chưa làm. Khi thiếu câu mới, dùng các câu còn lại trong danh sách ôn để đủ lượt. Tránh hai game cùng loại liên tiếp khi còn lựa chọn khác trong lượt.
- Review mistakes chỉ lấy câu đang cần ôn của chủ đề, tối đa 8 câu. Khi danh sách trống, vô hiệu hóa nút bắt đầu ôn.
- Check khả dụng khi câu trả lời đủ thành phần. Sau khi kiểm tra, khóa board, hiển thị kết quả và lời giải, chuyển focus tới phản hồi. Chỉ chuyển câu khi người học chủ động chọn.
- Mỗi lần sai đưa câu vào danh sách ôn đúng một lần. Trả lời đúng gỡ câu khỏi danh sách. Cuối vòng chính có thể thử lại từng câu sai một lần với thứ tự lựa chọn khác hoặc để lại ôn sau. Không thêm vòng thứ ba.
- Summary tách số đúng lần đầu, số sửa được và số còn sai khi kết thúc lượt. Mở lại lịch sử giữ nguyên kết quả thời điểm đó. Nút ôn luôn dùng danh sách hiện tại.
- Exit yêu cầu xác nhận. Thoát bỏ lượt chưa hoàn tất nhưng giữ cập nhật ôn của các câu đã kiểm tra. Tải lại trang tiếp tục từ câu đang làm hoặc phần phản hồi đã lưu. Lựa chọn chưa Check sẽ mất.

## Hợp đồng dữ liệu mẫu

[Kiểu dữ liệu](../../frontend/src/features/arcade/models/challenge.model.ts) và [fixture](../../frontend/src/features/arcade/pages/prototype/fixtures/topics.ts) dùng chung quy ước sau.

| Trường | Ý nghĩa |
| --- | --- |
| id | Mã thử thách duy nhất giữa các chủ đề |
| game, prompt | Loại tương tác và yêu cầu học tập |
| choices | Danh sách mảnh hoặc lựa chọn theo thứ tự gốc |
| slots | Số thành phần bắt buộc trong câu trả lời |
| steps | Các dòng cần kiểm tra của Find the mistake |
| accepted | Các đáp án hợp lệ, mỗi đáp án là một dãy chỉ số bắt đầu từ 0 |
| explanation | Giải thích sau Check |

Thứ tự hiển thị chỉ là hoán vị của chỉ số gốc. Ví dụ với các mảnh [1/2, +, 1/3, 1/6, −], cả [0, 1, 2] và [2, 1, 0] đều tạo tổng 5/6. Việc đảo thứ tự hiển thị không đổi đáp án.

| Board | Thao tác | Dữ liệu kiểm tra |
| --- | --- | --- |
| Recall | Chọn mảnh cho ô trống đầu tiên. Chọn lại mảnh hoặc ô đã điền để bỏ. | Một chỉ số mảnh cho mỗi ô, theo thứ tự |
| Odd one out | Chọn một phần tử, chọn phần tử khác để thay đổi. | Một chỉ số lựa chọn |
| Build it | Chọn từng mảnh hoặc kéo vào ô. Có thể gỡ, thay thế và Reset. | Dãy chỉ số mảnh khác nhau, chấp nhận mọi cấu hình đã khai báo |
| Find the mistake | Chọn dòng sai rồi chọn bản sửa. Đổi dòng sẽ xóa bản sửa cũ. | Chỉ số dòng và chỉ số bản sửa, cả hai phải đúng |

Trong prototype, đáp án nằm trong mã mẫu và có thể xem bằng công cụ trình duyệt. Chỉ dùng nội dung minh họa. Board nhận các trường để chơi. Khi tích hợp backend, giữ đáp án và giải thích trên server đến khi chấm, lấy phiên bản câu hỏi theo session và dùng định danh ổn định thay cho vị trí hiển thị.

## Lưu tiến độ

`sessionStorage` dùng khóa `quizmate.arcade.prototype.v1`. Dữ liệu gồm lượt đang chơi, lịch sử hoàn thành và mã các câu cần ôn. Đóng tab sẽ kết thúc phạm vi lưu trữ thông thường. Khi trình duyệt chặn lưu trữ, người học có thể tiếp tục trong bộ nhớ. Không gửi dữ liệu đến API Solo hay ghi điểm vào tài khoản.

## Checklist nghiệm thu prototype

- [ ] Lọc Grade 5 và Geography, kiểm tra dấu tiếng Việt. Chuyển bộ lọc để thử trạng thái trống.
- [ ] Chơi 8 câu Fractions. Chọn 3 ở câu mẫu đầu tiên, kiểm tra lời giải rồi tải lại. Vẫn thấy cùng phản hồi và một câu cần ôn.
- [ ] Dùng bàn phím để điền, gỡ và sửa mảnh. Với Build it, thử hai tổng hợp lệ bằng chạm và kéo thả.
- [ ] Đổi dòng sai khi đã chọn bản sửa. Check phải bị vô hiệu hóa đến khi chọn lại.
- [ ] Thử cả Retry mistakes và Review later. Luyện đúng câu sai, kiểm tra danh sách ôn và kết quả lần đầu trong lịch sử.
- [ ] Thoát giữa lượt, kiểm tra xác nhận và cách ly câu cần ôn giữa các chủ đề.
- [ ] Kiểm tra light/dark, 320px, zoom 200%, reduced motion, focus bàn phím, trình đọc màn hình và thanh hành động.
- [ ] Xác nhận route không mở ở production và không có request ghi kết quả Solo.
- [ ] Ghi nhận khả năng tự chơi của ít nhất 5 học sinh theo tiêu chí trong plan trước khi quyết định chuyển sang pilot.

Đã bổ sung [các ca Vitest](../../frontend/src/features/arcade/pages/prototype/utils/practice.test.ts) cho phối câu, tham chiếu đáp án, ôn theo chủ đề, tải lại, gửi trùng và chấm nhiều đáp án.
