# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users (inferred from repo & Vietnamese authoring context):** Giáo viên, gia sư và người biên soạn đề tại Việt Nam soạn và chỉnh sửa bài trắc nghiệm trong các phiên làm việc 30–60 phút trên desktop hoặc tablet (đôi khi kiểm tra nhanh trên mobile).
- **Job to be done:** Tạo, cấu trúc, kiểm tra lỗi, xem trước theo góc nhìn học sinh và xuất bản các bài trắc nghiệm tương tác bằng tiếng Việt và công thức Toán/Khoa học (KaTeX).

## Product Purpose

QuizMate Studio là bàn làm việc soạn thảo (authoring workbench) của QuizMate, giúp người biên soạn đi từ bản nháp trống hoặc bản nháp AI đến một bài trắc nghiệm hợp lệ, đã xem trước và sẵn sàng xuất bản mà không làm mất dữ liệu hay gây nhầm lẫn giữa bản nháp và bản đang chạy.

## Positioning

Không gian soạn thảo tập trung cho bài kiểm tra tiếng Việt & STEM (Markdown + KaTeX) hỗ trợ 5 dạng câu hỏi tương tác (Choice, True/False, Fill-in-the-Blank, Matching ghép cặp, Ordering sắp xếp), lưu nháp tự động có kiểm soát phiên bản (`expectedDraftVersion`) và hỗ trợ tạo nháp bằng AI ngay trong cùng một luồng.

## Operating Context

- Web route trong ứng dụng React + TypeScript (`frontend/src/features/quiz-studio/`), yêu cầu xác thực (`RequireAuth` + `AppLayout`) và quyền sở hữu bài quiz (backend từ chối 404 với quiz riêng tư của người khác).
- Tự lưu nháp sau `900 ms` không thao tác; gửi kèm `expectedDraftVersion` (409 yêu cầu xác nhận trước khi tải lại ghi đè).
- Quy trình xuất bản tách biệt hoàn toàn với lưu nháp: kiểm tra client (`validateForPublish`) → lưu nháp → dry-run server (`GET quizzes/{id}/publish-validation`) → theo dõi trạng thái qua SignalR (`QuizPublishSucceeded` / `QuizPublishFailed`) kèm polling 3 giây tối đa 120 giây.
- Tích hợp AI Draft dialog, Preview cục bộ (xóa đáp án khi đóng), Archive / Discard draft (cần bản nháp đã lưu và xác nhận), và đồng bộ cache với Library.

## Capabilities and Constraints

- **5 dạng câu hỏi:**
  - `Choice` (đơn/nhiều đáp án, mặc định chưa đánh dấu đáp án đúng, sắp xếp bằng dnd-kit + menu chạm + phím mũi tên).
  - `True/False` (mặc định chưa chọn cho đến khi người dùng chủ động chọn).
  - `FillInTheBlank` (một lỗi đáp án chấp nhận `answers.0.text` khi rỗng; cảnh báo chuyển đổi `toMatching`/`toOrdering`/`toChoice` khi rời đi có dữ liệu).
  - `Matching` (ghép cặp dùng XYFlow paths; kéo/chạm cổng để hoán đổi giá trị bên phải; di chuyển cả cặp giữ nguyên 2 vế).
  - `Ordering` (sắp xếp thứ tự bằng dnd-kit + menu chạm + phím mũi tên).
- **Nội dung phong phú:** Markdown + KaTeX (Toán học), ví dụ chấm điểm từng phần hiển thị trước khi bật tùy chọn.
- **Quy tắc xác thực & đồng bộ:**
  - `validateForPublish` phải đồng bộ nguyên văn với `Question.FindProblems` ở backend; không thêm rule kiểm tra trùng ở container/view.
  - Chỉ bật badge lỗi và đếm lỗi trên outline **sau lần bấm Xuất bản đầu tiên**; lưu nháp không bật badge.
  - Không làm mất edits khi có save đang bay; lỗi lưu nền không cướp focus.
  - Cache write dùng prefix dùng chung tại `frontend/src/shared/api/library-key.ts` (tránh vòng lặp import với Library).
- **Ràng buộc UI/UX hiện hành (`docs/design-system/ui-ux-guardrails.md`):**
  - Tối đa 1 CTA primary mỗi view / modal / drawer (**Xuất bản**).
  - Thứ tự nhóm lệnh cố định: **Cài đặt** → **Xem trước** → **Xuất bản**.
  - Các hàm upload/delete thumbnail & ảnh câu hỏi đã có ở API module nhưng chưa có màn hình gọi.
- **Phạm vi redesign đã chốt (đã triển khai tại `ef6e6920`):**
  - Thiết kế lại QuizMate Studio từ con số 0 theo hướng **3-Tab Obsidian Dark Split-Studio** (`Soạn câu hỏi` | `Tổng quan & Ma trận` | `Cài đặt`, chuyển tab bằng native radios), tách khỏi diện mạo Aqua Pop cũ.
  - Hỗ trợ lưu bền vững **Exam Settings** trên draft & publish (giới hạn thời gian & lịch mở/đóng đề theo múi giờ local, số lượt làm, yêu cầu đăng nhập, cảnh báo rời màn hình/focus, xáo trộn câu hỏi/đáp án, hiển thị kết quả), **section labels** nhóm outline, **tô sáng cú pháp fenced JS/TS** trong editor & live preview, **xuất Matrix CSV** và **xuất Moodle XML**.

## Brand Commitments

- Tên sản phẩm: **QuizMate** / **QuizMate Studio**.
- Ngôn ngữ giao diện: **Tiếng Việt tự nhiên, ngắn gọn, rõ hành động**, bỏ dấu chấm cuối ở nhãn/tiêu đề ngắn, không nối nhiều trạng thái bằng dấu `·` thừa.
- Nút phụ giữ đúng nghĩa (ví dụ "Lưu nháp" là trạng thái, "Xem trước" là phụ, "Xuất bản" là primary duy nhất).

## Evidence on Hand

- Đặc tả kỹ thuật và ràng buộc trạng thái: `kb/frontend/areas/quiz-studio.md`.
- Ràng buộc UI/UX và kịch bản kiểm chứng: `docs/design-system/ui-ux-guardrails.md`.
- Mã nguồn feature hiện tại: `frontend/src/features/quiz-studio/` (có sẵn các bản chỉnh sửa chưa commit cần bảo toàn trong giai đoạn chuẩn bị design).
- Font tiếng Việt & monospace đã được bundle trong `frontend/package.json` (`@fontsource/be-vietnam-pro`, `@fontsource-variable/jetbrains-mono`).

## Product Principles

1. **Authoring flow first:** Đưa nội dung câu hỏi và thao tác biên tập lên vị trí trung tâm; các công cụ phụ (Cài đặt, Checklist, Nâng cao) chỉ xuất hiện khi cần.
2. **Clear draft vs publish truth:** Luôn phân biệt minh bạch giữa "Đã lưu nháp", "Chưa xuất bản" và "Đã xuất bản"; không bao giờ đánh đồng lưu thành công với đủ điều kiện xuất bản.
3. **Zero-friction keyboard & touch editing:** Mọi thao tác sắp xếp, chọn đáp án, mở checklist và chuyển câu đều dùng được trọn vẹn bằng bàn phím lẫn cảm ứng không cần kéo thả.
4. **Honest validation timing:** Không báo hàng loạt lỗi khi vừa mở nháp trống; chỉ hiển thị lỗi có định hướng sau lần bấm Xuất bản đầu tiên và nhảy focus chính xác tới trường cần sửa.

## Accessibility & Inclusion

- Đạt chuẩn **WCAG 2.2 AA** (tương phản chữ thường ≥ `4.5:1`, chữ lớn & dấu hiệu điều khiển ≥ `3:1`).
- Vùng chạm tối thiểu **`44 × 44` CSS px** trên thiết bị cảm ứng.
- Liên kết lỗi bằng `aria-invalid` và `aria-describedby`; giữ tiêu điểm rõ (`focus-visible`), không bị thanh cố định che khuất; Modal/Drawer trả focus về nút mở khi đóng.
- Kiểm tra bố cục không tràn ngang ở các mốc `320`, `768`, `1024`, `1440` CSS px với nhãn tiếng Việt dài và tôn trọng `prefers-reduced-motion`.
