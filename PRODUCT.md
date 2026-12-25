# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Học sinh:** Khám phá môn học và bộ đề, tự luyện tập, xem kết quả/giải thích, trao đổi với gia sư AI, tham gia phòng thi trực tiếp (Live) và Arcade (khi bật cờ tính năng).
- **Giáo viên / Người biên soạn đề:** Tạo, cấu trúc, kiểm tra lỗi, xem trước và xuất bản đề trong QuizMate Studio, quản lý ngân hàng câu hỏi, lớp học, giao bài và theo dõi bài nộp.
- **Phụ huynh:** Liên kết tài khoản con, theo dõi tiến độ học tập và thiết lập tài khoản gia đình.
- **Quản trị viên:** Quản lý danh mục chương trình học, rà soát đề thi và kết quả trên toàn hệ thống.
- Thiết bị sử dụng: desktop (`1440px`), tablet (`834px`) và mobile (`390px`), tối thiểu không tràn ngang ở `320px`.

## Product Purpose

QuizMate là nền tảng học tập và kiểm tra trắc nghiệm tương tác tiếng Việt & STEM (Markdown + KaTeX), nối liền khám phá đề, tự luyện/gia sư AI, lớp học & giao bài, phòng thi trực tiếp (Live), bàn soạn thảo QuizMate Studio, quản trị chương trình và chế độ Arcade (feature-flagged).

## Positioning

Môi trường học tập và soạn thảo chuẩn **Light Cyan** (một giao diện sáng thống nhất trên nền giấy ô li nhẹ), ưu tiên độ rõ ràng học thuật, phản hồi trung thực giữa bản nháp và bản đã xuất bản, cùng sự nhất quán theo đặc tả Stitch.

## Operating Context

- Ứng dụng web **React 19 + TypeScript + Vite + Tailwind CSS v4** (`frontend/`) kết nối .NET backend qua REST API và SignalR.
- Các nhóm route chính theo [kiểm kê màn hình Light Cyan](docs/design-system/light-cyan.md):
  - **Auth & Landing (`01`):** `/`, `/login`, `/register`, `/account/complete-upgrade`, `/forbidden`, `/404`.
  - **Discover & Curriculum (`02`):** `/home`, `/subjects`, `/subjects/:slug`, `/quizzes`, `/quizzes/all`, `/quizzes/:id` và đánh giá.
  - **Solo Play, Results & AI Tutor (`03`):** `/quizzes/:id/take`, `/quizzes/:id/results/:resultId`, `/learning`.
  - **Arcade (`04`):** `/arcade` và các phiên chơi (feature-flagged, ngoại lệ nền sân khấu tối).
  - **Library, Family & Settings (`05`):** `/library`, `/settings`, `/family`.
  - **Classrooms & Assignments (`06`):** `/classrooms`, `/classrooms/:id`, heatmap, bài tập lớp, `/assignments`, `/submissions`.
  - **Live Host & Play (`07`):** `/library/host`, `/quizzes/:id/host`, `/join/:code`, `/quizzes/participate/:id`, `/quiz-sessions/:id/host` và report.
  - **Studio & Question Bank (`08`):** `/studio`, `/studio/quizzes/:id`, `/question-bank/:id?`.
  - **Admin (`09`):** `/admin/quizzes`, `/admin/results`, `/admin/results/:id`, `/admin/curriculum`.
- Ràng buộc vòng đời draft/publish cho **QuizMate Studio**:
  - Tự lưu nháp có kiểm soát phiên bản (`expectedDraftVersion`, xung đột 409 yêu cầu xác nhận trước khi tải lại).
  - Hỗ trợ 5 dạng câu hỏi tương tác: `Choice` (đơn/nhiều đáp án), `True/False` (mặc định chưa chọn), `FillInTheBlank`, `Matching` (ghép cặp) và `Ordering` (sắp xếp).
  - Tách biệt lưu nháp và xuất bản; chỉ bật badge lỗi và đếm lỗi sau lần bấm **Xuất bản** đầu tiên.

## Capabilities and Constraints

- Tuân thủ bắt buộc [UI/UX Guardrails](docs/design-system/ui-ux-guardrails.md) và quy tắc nhất quán `CR-01`..`CR-27` trong [design system README](docs/design-system/README.md).
- Chỉ dùng **Light Mode** trên nền ô li nhẹ cho toàn bộ ứng dụng (ngoại lệ duy nhất: sân khấu `.arcade-stage` trong Arcade).
- Tối đa **1 CTA primary** mỗi view / modal / drawer; trong Studio giữ thứ tự lệnh **Cài đặt** → **Xem trước** → **Xuất bản**.
- Không bịa dữ liệu, số liệu hay API ngoài hợp đồng backend; bảo toàn quyền truy cập và trạng thái lỗi thực tế.
- Mọi thay đổi giao diện đối chiếu theo [quy trình Stitch](docs/workflow.md#ui-design-and-comparison) và [ánh xạ route Stitch](docs/design-system/stitch-coverage.md).

## Brand Commitments

- Tên sản phẩm: **QuizMate**.
- Ngôn ngữ giao diện: **Tiếng Việt tự nhiên, ngắn gọn, rõ hành động**, dùng sentence case, bỏ dấu chấm cuối ở nhãn/tiêu đề ngắn, không nối nhiều trạng thái bằng dấu `·` thừa.
- Hệ thống token theo vai trò (`brand-default`, `text-subtle`, `border-control`, ...); màu `success`/`danger` chỉ dùng cho đúng/sai hoặc đạt/không đạt, không dùng màu làm tín hiệu duy nhất (`CR-16`).

## Evidence on Hand

- Quy tắc design system & `CR-01`..`CR-27`: [docs/design-system/README.md](docs/design-system/README.md).
- Kiểm kê màn hình Light Cyan (`QM-97`): [docs/design-system/light-cyan.md](docs/design-system/light-cyan.md).
- Ràng buộc UI/UX bắt buộc: [docs/design-system/ui-ux-guardrails.md](docs/design-system/ui-ux-guardrails.md).
- Ánh xạ route & khung Stitch: [docs/design-system/stitch-coverage.md](docs/design-system/stitch-coverage.md).
- Tổng quan kiến trúc frontend: [kb/frontend/digest.md](kb/frontend/digest.md).

## Product Principles

1. **Academic clarity first:** Đưa nội dung bài học, câu hỏi và thao tác chính lên trung tâm; công cụ phụ xuất hiện đúng lúc cần.
2. **Clear draft vs publish truth:** Phân biệt minh bạch giữa "Đã lưu nháp", "Chưa xuất bản" và "Đã xuất bản"; không đánh đồng lưu nháp với đủ điều kiện xuất bản.
3. **Zero-friction keyboard & touch editing:** Mọi điều khiển, sắp xếp, chọn đáp án, modal và chuyển mục đều dùng được đầy đủ bằng bàn phím lẫn cảm ứng không cần kéo thả.
4. **Honest validation timing:** Không báo hàng loạt lỗi khi vừa mở nháp trống; chỉ hiển thị lỗi có định hướng và đưa focus tới đúng trường cần sửa.
5. **Consistent across breakpoints:** Một hệ thống Light Cyan nhất quán trên desktop, tablet và mobile mà không ẩn cột hành động hay tràn ngang.

## Accessibility & Inclusion

- Đạt chuẩn **WCAG 2.2 AA** (tương phản chữ thường ≥ `4.5:1`, chữ lớn và dấu hiệu điều khiển ≥ `3:1`).
- Vùng chạm tối thiểu **`44 × 44` CSS px** trên thiết bị cảm ứng.
- Liên kết lỗi bằng `aria-invalid` và `aria-describedby`; giữ vòng focus rõ (`focus-visible`), không bị thanh cố định che; modal/drawer trả focus về nút mở khi đóng.
- Kiểm tra không tràn ngang ở `320`, `390`, `768`, `834`, `1024`, `1440` CSS px với nhãn tiếng Việt dài, đệm dấu bằng `.clamp-vi` và tôn trọng `prefers-reduced-motion`.
