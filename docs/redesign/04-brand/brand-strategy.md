# Brand strategy

> Đề xuất của design. Mọi điểm chạm tới business behavior được tách sang [open-questions.md](../09-review/open-questions.md).

## Sản phẩm là gì (từ discovery)

QuizMate là nền tảng quiz cho người học Việt Nam (nội dung ví dụ: Mathematics theo grade, câu hỏi tiếng Việt), phục vụ 4 vai trò: Student, Teacher, Parent, Admin. Các luồng chính: duyệt subject/quiz → làm bài → xem kết quả & ôn lỗi sai; host live session với join code; lớp học & assignment; gia đình; tạo quiz/question bank (có AI draft); quản trị curriculum. Chi tiết: [product-overview.md](../01-discovery/product-overview.md).

## Vấn đề nhận diện hiện tại

- Giao diện đúng nhưng chung chung: rail phẳng, card có dải màu trang trí, wordmark uppercase tương phản thấp (I-30, I-31).
- Không có khoảnh khắc riêng của QuizMate: kết quả, phòng chờ, empty state trông như admin dashboard (I-12, I-23, I-25).
- Landing có palette riêng, tách rời app (I-27).

## Định vị

**"Vở ô li số: học rõ ràng, sai đâu sửa đó."**

| Thuộc tính | Là | Không là |
| --- | --- | --- |
| Tính cách | Kỷ luật nhẹ nhàng, rõ ràng, đáng tin | Game show ồn ào, gamification nặng |
| Giọng | Ngắn, cụ thể, khích lệ có căn cứ ("2 of 3 correct. Review the one you missed.") | Hô hào ("Amazing!!! 🎉"), mơ hồ |
| Hình ảnh | Lưới ô li, lề vở, số mono | Gradient, blob, minh hoạ 3D, phi hành gia |
| Màu | Cyan brand hiện có + mực + giấy | Tím-hồng AI, neon |

## Đối tượng & nhu cầu cảm xúc

| Persona | Cần cảm thấy | Khoảnh khắc then chốt |
| --- | --- | --- |
| Student | "Mình biết mình đang ở đâu và sửa được" | Làm bài, kết quả, mistake notebook |
| Teacher | "Mình kiểm soát lớp, ít thao tác" | Host lobby, assignment, heatmap |
| Parent | "Mình hiểu con học thế nào trong 10 giây" | Family overview |
| Admin | "Dữ liệu chính xác, thao tác an toàn" | Tables, curriculum, result detail |

## Kiến trúc thương hiệu trong UI

- Wordmark sentence case "QuizMate", ink trên paper / night.100 trên dark; **thay icon compa bằng logomark lưới ô li** (PO duyệt Q11, task M3-05).
- Dấu ấn: texture ô li (CR-09), số mono, viền góc vuông.
- Không đổi tên, không đổi brand hue.
