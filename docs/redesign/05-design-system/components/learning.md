# Learning-specific

Nguồn hiện tại: `features/quiz-taking, quiz-results, play`. Xem thêm [consistency-rules](../consistency-rules.md).

## AnswerOption

- **Variants:** single (radio) · multiple (checkbox) · true/false
- **States:** Default; Hover; Focus; Selected (2px brand + brand.subtle + key badge đặc); Disabled (đã nộp); Review-correct (success + ✓); Review-incorrect (danger + ✕ 'Your answer'); Review-missed (success viền đứt 'Correct answer')
- **Accessibility:** Native radio/checkbox ẩn trực quan, label bao toàn option; phím A–D chọn
- **Tokens:** `answerOption`

## SegmentedProgress

- **Variants:** ≤30 câu: segment; >30: bar + nhãn số
- **States:** answered; current; todo; flagged
- **Accessibility:** Có text 'N of M answered' `aria-live=polite` (prototype PT-01)
- **Tokens:** `progressSegment`

## QuestionMap (sheet)

- **Variants:** grid số câu
- **States:** Answered; Unanswered; Flagged; Current
- **Accessibility:** Mỗi ô là button 'Question 3, flagged'
- **Tokens:** `progressSegment`

## TakeQuizActionBar

- **Variants:** Back · Flag · Next/'Review & submit'
- **States:** Câu đầu (Back disabled); Câu giữa; Câu cuối (Next → 'Review & submit'); Submitting
- **Accessibility:** Sticky dưới, không che nội dung (scroll-padding)
- **Tokens:** `button.*`

## Timer

- **Variants:** countdown
- **States:** Normal; <10s attention; Hết giờ
- **Accessibility:** Không đọc mỗi giây; thông báo ở mốc 60s/10s qua `aria-live`
- **Tokens:** `typography.numeric, attention`

## ScoreBand

- **Variants:** pass · fail
- **States:** Pass (success, icon check); Fail (danger, icon x, không cúp — I-12)
- **Accessibility:** Điểm dạng chữ 'You scored 2 of 3 (67%)'
- **Tokens:** `scoreBand`

## JoinTicket / LobbyCode

- **Variants:** lobby host · home
- **States:** Waiting; Ready (≥1 participant, Start enabled); Started
- **Accessibility:** Code đọc từng ký tự (`aria-label` tách ký tự); QR có alt
- **Tokens:** `joinTicket`

## ParticipantList

- **Variants:** lobby, live
- **States:** Empty (hướng dẫn chia sẻ code); Joining (fade-in); Left
- **Accessibility:** `aria-live=polite` tóm tắt số người, không đọc từng tên khi đông
- **Tokens:** `surface.default`
