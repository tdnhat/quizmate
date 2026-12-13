# Design principles & anti-AI-slop guidelines

## Principles

1. **Câu hỏi trước, chrome sau.** Màn học/làm bài bỏ mọi thứ không phục vụ câu trả lời (CR-10).
2. **Một việc tiếp theo rõ ràng.** Mỗi màn trả lời "tôi nên làm gì bây giờ": Home theo vai trò, 1 primary action.
3. **Sai là dữ liệu, không phải thất bại.** Kết quả sắp lỗi sai lên đầu, có hướng ôn; không cúp cho bài trượt.
4. **Nhất quán hơn sáng tạo.** Một pattern cho mỗi vấn đề (tabs, empty, error, header).
5. **Dấu ấn có liều lượng.** Ô li chỉ ở khoảnh khắc đáng nhớ.
6. **Truy cập được là mặc định.** WCAG 2.2 AA là điều kiện Done, không phải hạng mục cuối.

## Anti-AI-slop guidelines

"Slop" = dấu hiệu UI được sinh hàng loạt, không xuất phát từ sản phẩm. Cấm trong redesign:

| Cấm | Vì sao | Thay bằng |
| --- | --- | --- |
| Gradient tím-xanh, glow, glassmorphism | Không liên quan brand, giảm tương phản | Mặt phẳng paper/ink, brand cyan |
| Hero "Supercharge your learning with AI ✨" | Copy chung chung | Nói đúng việc: "Join with a code or start a quiz" |
| Lưới 3 feature card icon tròn | Mẫu landing đại trà | Một sample session thật (giữ ngoại lệ landing hiện có) |
| Emoji làm icon UI | Render không đồng nhất | lucide |
| KPI card chỉ có con số không ngữ cảnh | "0 participants" vô nghĩa (I-15) | Số + so sánh/hành động, hoặc bỏ |
| Badge/pill khắp nơi | Nhiễu | ≤1 badge trạng thái/row |
| Dải màu trang trí trên card | I-31 | Không |
| Minh hoạ 3D/phi hành gia/tên lửa | I-25 | Texture ô li + 1 câu hướng dẫn |
| Bo tròn 16–24px mọi thứ | Mềm nhũn, mất cấu trúc | 4/6px |
| Shadow nhiều tầng ở trạng thái nghỉ | Không cần | Border 1px |
| Animation lặp, confetti mặc định | Gây xao nhãng | Motion phản hồi ≤200ms |
| Copy hô hào "Amazing!", "Oops!" | Không cụ thể | Nêu kết quả + bước tiếp |
| Lorem / số liệu bịa trong mockup | Đánh lừa review | Dữ liệu mẫu thực tế (câu hỏi địa lý tiếng Việt) |
| Center mọi thứ | Mất nhịp đọc | Căn trái, lưới 12 cột |

## Checklist review nhanh (dùng với skill unslop-anything)

- [ ] Gỡ logo, màn này có nhận ra là QuizMate không? (ô li, mono, góc vuông)
- [ ] Mỗi màu có nghĩa?
- [ ] Mỗi card/badge/KPI có lý do tồn tại?
- [ ] Copy nói cụ thể điều gì xảy ra và bước tiếp theo?
- [ ] Có 1 primary action?
