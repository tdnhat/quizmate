# Arcade — Nghiệm thu và triển khai

> **Lịch sử.** Các bước rollout thuộc đợt pilot. [Cơ chế hiện hành](../../../kb/frontend/areas/arcade.md) dùng lựa chọn theo tài khoản, cờ build chỉ đặt mặc định.

Phase 6 của [kế hoạch thiết kế lại](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/12-arcade-redesign-plan.md). Tài liệu ghi lại kết quả nghiệm thu kỹ thuật, những việc cần người thật kiểm tra, cách chạy pilot và cách rollback.

## Kết quả nghiệm thu kỹ thuật

Kiểm tra ngày 14/12/2026 trên nhánh `feat/arcade-prototypes`.

### Regression

| Phạm vi | Kết quả |
| --- | --- |
| Backend integration (Solo, Assignment, Live, Exam, leaderboard, Arcade) | 715/715 |
| Architecture tests | 27/27 |
| Frontend Vitest | 247/247 |
| TypeScript, ESLint, Tailwind guardrails, vite build | Đạt, không có cảnh báo mới |

### Migration

Thử trên PostgreSQL 16 trống, có dữ liệu tài khoản và chương trình học:

1. Cập nhật đến `AddResultRetry`, ghi số dòng của mọi bảng.
2. Áp dụng `AddArcadePractice`: tạo 5 bảng `arcade_*`, thêm một thử thách.
3. Rollback về `AddResultRetry` khi còn dữ liệu Arcade: xoá 5 bảng `arcade_*`, số dòng các bảng khác không đổi.
4. Áp dụng lại: 5 bảng được tạo lại, migration mới nhất là `AddArcadePractice`.

### Chức năng

| Tiêu chí | Bằng chứng |
| --- | --- |
| Lượt 8 thử thách đúng chủ đề, không trùng | `PracticeUsesLatestApprovedRevisionAndOnlyEligibleTopics`, chơi thử trên stack riêng |
| Chấm đúng 4 game, gồm nhiều đáp án hợp lệ | `BuildAcceptsBothOrdersButRejectsTileReuse`, `RepairChecksBothStepAndChoiceAndAllowsDeferringReview`, `OddRejectsOutOfRangeAnswersAndDoesNotOfferRetryAfterSuccess` |
| Không lộ đáp án trước khi kiểm tra | `PracticeProtectsSolutionsAndKeepsFirstPassSeparateFromRetry` |
| Request lặp không tạo thêm attempt | Cùng test: hai request song song cùng `requestId` cho một kết quả, đổi đáp án trả 409 |
| Câu sai vào danh sách ôn, sửa đúng thì ra | Cùng test và lượt chơi thử: số câu cần ôn 2 → 1 → 0 |
| Kết quả lần đầu không bị ghi đè | `RetryPreservesFirstAttemptAndReplayCannotReopenReview` |
| Reload và mất kết nối không mất câu đã ghi | Test session container (reload giữ phản hồi, lỗi mạng giữ lựa chọn), lượt chơi thử có reload và Exit → Continue |
| Không ảnh hưởng luồng khác | Regression ở trên |

### Giao diện và trợ năng

Script Playwright với axe-core (WCAG 2.2 AA) chạy trọn một lượt, gồm một câu sai và vòng thử lại, ở ba cấu hình:

| Cấu hình | Cách thao tác | Kết quả |
| --- | --- | --- |
| 320 × 700, light | Chỉ bàn phím (Tab, Enter) | 0 vi phạm, không tràn ngang |
| 390 × 844, dark | Chuột | 0 vi phạm, không tràn ngang |
| 1440 × 900, light | Chuột | 0 vi phạm, không tràn ngang |

Mỗi cấu hình kiểm tra trang chủ, chủ đề, mỗi game trước và sau Check, tổng kết, lịch sử và hộp thoại Exit, tổng 66 điểm. Mọi nút và liên kết trong nội dung có kích thước từ 24 × 24 px. Màn hình 320px tương đương zoom 400% ở 1280px, nên đáp ứng tiêu chí zoom 200%. Mọi lượt chạy bật `prefers-reduced-motion`.

Ảnh chụp cho thấy dấu tiếng Việt không bị cắt và thanh hành động không che nội dung.

### Lỗi đã sửa trong Phase 6

- Sau Check, ngân hàng từ của Recall và Build vẫn giữ trạng thái đã chọn có dấu tích, kể cả với đáp án sai. Nay ô trả lời mang kết quả, ngân hàng trở về trung tính. Recall đánh dấu từ đúng chưa dùng là "Correct answer" bằng viền đứt nét.
- Mỗi game tải riêng ở lần đầu xuất hiện, nên mạng chậm có thể hiện Loading giữa lượt. Nay session tải trước các game có trong lượt.

## Việc cần người thật kiểm tra

Các mục này chưa thể tự động hoá và phải hoàn thành trước khi mở rộng:

- Đọc trọn một lượt bằng trình đọc màn hình: NVDA trên Windows và VoiceOver trên iOS. Kiểm tra lời đọc khi chọn ô, khi Check và khi chuyển câu.
- Thử khả năng sử dụng với ít nhất 5 học sinh theo [chỉ số pilot](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/arcade/12-arcade-redesign-plan.md#product-validation). Ghi lại thời gian hiểu luật của từng game, không hướng dẫn trực tiếp.
- Duyệt lại nội dung thật trước khi import: dấu tiếng Việt, đáp án hợp lệ thay thế của Build, lời giải thích.

## Triển khai pilot

1. Deploy backend. Migration `AddArcadePractice` chỉ thêm bảng mới.
2. Import nội dung cho các chủ đề pilot qua `POST /api/arcade/challenges/import` bằng tài khoản admin. Chủ đề cần ít nhất 8 thử thách đã duyệt mới hiện trong Arcade.
3. Build frontend pilot với `VITE_ARCADE_PRACTICE=true`. Bản build chính giữ cờ tắt.
4. Mời nhóm học sinh pilot. Chỉ vai trò Student thấy mục Arcade.
5. Sau một tuần, đo chỉ số bằng các truy vấn bên dưới và so với mục tiêu.

Arcade là chế độ độc lập. Đã gỡ bộ chọn game và cờ thử nghiệm trong Solo Quiz.

### Truy vấn chỉ số

Thời lượng tính từ lúc bắt đầu đến lúc kết thúc, gồm cả thời gian rời màn hình. Tỷ lệ chủ động luyện lại tính cả vòng thử lại trong lượt và lượt Review mistakes.

```sql
-- Tỷ lệ hoàn thành lượt đầu
WITH first_session AS (
  SELECT DISTINCT ON (student_id) student_id, finished_at
  FROM arcade_session
  ORDER BY student_id, started_at
)
SELECT round(100.0 * count(*) FILTER (WHERE finished_at IS NOT NULL) / nullif(count(*), 0), 1) AS first_session_completion_pct
FROM first_session;

-- Thời lượng trung vị của lượt luyện đã kết thúc
SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY finished_at - started_at) AS median_duration
FROM arcade_session
WHERE finished_at IS NOT NULL AND NOT is_review;

-- Tỷ lệ học sinh có câu sai đã quay lại sửa
WITH had_mistake AS (
  SELECT DISTINCT s.student_id
  FROM arcade_session s
  JOIN arcade_session_turn t ON t.session_id = s.id AND NOT t.is_retry
  JOIN arcade_session_answer a ON a.turn_id = t.id AND NOT a.is_correct
), fixed AS (
  SELECT DISTINCT s.student_id
  FROM arcade_session s
  WHERE s.is_review
     OR EXISTS (SELECT 1 FROM arcade_session_turn t WHERE t.session_id = s.id AND t.is_retry)
)
SELECT round(100.0 * count(f.student_id) / nullif(count(*), 0), 1) AS fixed_mistakes_pct
FROM had_mistake m LEFT JOIN fixed f USING (student_id);

-- Tỷ lệ đúng lần đầu theo game, để tìm game gây khó hiểu
SELECT c.game,
       count(*) AS answers,
       round(100.0 * count(*) FILTER (WHERE a.is_correct) / count(*), 1) AS first_try_correct_pct
FROM arcade_session_turn t
JOIN arcade_session_answer a ON a.turn_id = t.id
JOIN arcade_challenge c ON c.id = t.challenge_id
WHERE NOT t.is_retry
GROUP BY c.game
ORDER BY c.game;
```

Chỉ số ghi nhớ sau 24 giờ cần nhóm đối chứng Classic và không lấy được từ các bảng này.

## Rollback

| Mức | Cách làm | Ảnh hưởng |
| --- | --- | --- |
| Ẩn Arcade trên trình duyệt | Tắt Developer mode trong Settings | Menu ẩn Arcade, liên kết chuyển về Settings, tiến độ giữ nguyên. Cờ build chỉ điều khiển mặc định. |
| Gỡ dữ liệu | `dotnet ef database update AddResultRetry` | Xoá 5 bảng `arcade_*` và toàn bộ lịch sử Arcade, dữ liệu khác không đổi |

Nên dừng ở mức ẩn Arcade. Chỉ gỡ dữ liệu khi bỏ hẳn tính năng, vì không khôi phục được lịch sử. Sao lưu cơ sở dữ liệu trước khi gỡ.

## Sau pilot

Khi pilot đạt mục tiêu:

- Bật `VITE_ARCADE_PRACTICE` cho bản build chính.
- Gỡ cờ `VITE_ARCADE_PRACTICE` sau một chu kỳ phát hành ổn định.
