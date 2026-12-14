# QuizMate Arcade — Thiết kế lại trải nghiệm luyện tập theo chủ đề

> **Kế hoạch đề xuất ngày 14/12/2026.** Tài liệu này mô tả Arcade mới. Các tài liệu 01–11 ghi lại nghiên cứu, thiết kế và hiện trạng pilot Solo trước khi thiết kế lại.

## 1. Định hướng sản phẩm

Arcade trở thành một khu vực luyện tập độc lập trong QuizMate. Học sinh chọn chủ đề, trải qua các thử thách ngắn, nhận phản hồi ngay và luyện lại những kiến thức còn sai.

Trải nghiệm tuân theo [QuizMate Design System](../design-system/README.md), giữ tinh thần **Vở ô li số**. Cảm giác chơi đến từ cách học sinh tương tác với kiến thức.

| Tiêu chí | Arcade mới |
| --- | --- |
| Đối tượng | Học sinh đã đăng nhập |
| Điểm bắt đầu | Arcade trong nhóm Learn |
| Nội dung | Bộ nội dung riêng, được duyệt theo Topic |
| Gameplay | Hệ thống tự phối nhiều mini-game |
| Thời lượng | Khoảng 3–5 phút mỗi lượt, không đếm ngược |
| Phản hồi | Ngay sau mỗi thử thách |
| Tiến độ | Lịch sử riêng và danh sách kiến thức cần ôn |
| Kết quả | Độc lập với Solo, Assignment, Exam và leaderboard |

**Mục tiêu chính** là giúp học sinh nhớ lại kiến thức, nhận diện lỗi sai và chủ động luyện lại.

## 2. Product flow

```text
Learn
 └── Arcade
      ├── Continue practicing
      ├── Review mistakes
      ├── Browse topics
      │    └── Topic overview
      │         └── Start practice
      │              ├── Challenge 1
      │              ├── Feedback
      │              ├── Challenge 2
      │              ├── Feedback
      │              ├── ...
      │              ├── Retry mistakes
      │              └── Session summary
      └── Practice history
```

### Arcade home

- Hiển thị chủ đề đang luyện gần nhất và số câu cần ôn.
- Cho phép lọc theo khối lớp, môn học và tìm kiếm chủ đề.
- Mỗi chủ đề thể hiện tên, số thử thách khả dụng và tiến độ cá nhân.
- Đưa người dùng mới thẳng đến danh sách chủ đề.
- Chỉ hiển thị chủ đề có nội dung Arcade đã duyệt.

### Topic overview

```text
← Arcade

Fractions
Mathematics · Grade 6

Practice comparing, simplifying and adding fractions.

┌─────────────────────────────────────────┐
│ 8 challenges       About 4 min          │
│ 3 activities       2 to review          │
└─────────────────────────────────────────┘

[ Start practice ]    [ Review mistakes ]

Recent practice
──────────────────────────────────────────
Today                         6/8 correct
Yesterday                     5/8 correct
```

Học sinh xem mình sắp luyện kiến thức gì. Hệ thống chọn game và sắp xếp thử thách.

### Gameplay

Mỗi thử thách sử dụng chung một khung giao diện.

```text
← Exit             Fractions             3/8

━━ ━━ ━━ ── ── ── ── ──

Find the mistake

Which step is incorrect?

┌─────────────────────────────────────────┐
│  1     1/2 + 1/3                        │
│  2     = (1 + 1) / (2 + 3)              │
│  3     = 2/5                            │
└─────────────────────────────────────────┘

Select a step to correct it.

                              [ Check ]
```

Sau khi kiểm tra, giữ nguyên board để học sinh đối chiếu thao tác của mình, hiển thị lời giải thích và nút `Next challenge`. Không tự động chuyển câu.

### Session summary

- Hiển thị số câu đúng lần đầu, số câu đã sửa được và số câu còn cần ôn.
- Liệt kê lỗi sai trước, kèm lời giải thích.
- Cung cấp `Review mistakes`, `Practice again` và đường quay lại chủ đề.
- Không quy đổi thành điểm thi hoặc kết quả Solo.

## 3. Thiết kế gameplay mới

MVP gồm **4 mini-game**, mỗi game phục vụ một mục tiêu nhận thức khác nhau.

| Game | Mục tiêu học tập | Cơ chế |
| --- | --- | --- |
| **Recall** | Gợi nhớ kiến thức | Khôi phục phần thông tin bị thiếu |
| **Odd one out** | Phân biệt khái niệm | Tìm phần tử không thuộc nhóm |
| **Build it** | Hiểu cấu trúc và quan hệ | Lắp ghép các thành phần để tạo đáp án |
| **Find the mistake** | Phát hiện và sửa hiểu lầm | Xác định vị trí sai và chọn cách sửa |

### Game 1 — Recall

Học sinh hoàn thiện một thông tin bị khuyết bằng các mảnh kiến thức cho sẵn.

```text
Complete the statement

The capital of Vietnam is [          ].

[ Huế ]   [ Hà Nội ]   [ Đà Nẵng ]
```

- Chạm vào mảnh để điền, chạm lại để bỏ.
- Hỗ trợ một hoặc nhiều vị trí trống.
- Tăng độ khó bằng số lượng mảnh gây nhiễu.
- Phản hồi giải thích thông tin đúng và lý do.

### Game 2 — Odd one out

Học sinh tìm phần tử khác biệt dựa trên tiêu chí được nêu rõ.

```text
Which number is not prime?

┌───────────┐   ┌───────────┐
│     7     │   │    11     │
└───────────┘   └───────────┘

┌───────────┐   ┌───────────┐
│     9     │   │    13     │
└───────────┘   └───────────┘
```

- Chọn một phần tử để loại khỏi nhóm.
- Sau khi kiểm tra, giải thích đặc điểm chung của nhóm và điểm khác biệt.
- Nội dung phải có một đáp án rõ ràng theo tiêu chí đã cho.

### Game 3 — Build it

Học sinh dựng một biểu thức, quy trình hoặc câu hoàn chỉnh từ các thành phần rời.

```text
Build a correct equation

[     ] [     ] [     ] = 12

[ 3 ]   [ × ]   [ 4 ]   [ + ]   [ 5 ]
```

- Chạm hoặc kéo mảnh vào vị trí tương ứng.
- Cho phép thay thế, hoàn tác và làm lại.
- Hỗ trợ nhiều cấu hình đáp án hợp lệ được khai báo trong nội dung.
- Giữ nguyên thứ tự thao tác khi chuyển sang phản hồi.

### Game 4 — Find the mistake

Học sinh đóng vai người kiểm tra một lời giải có sẵn.

```text
Find and correct the mistake

  1    1/2 + 1/3
  2    = 2/5
```

Sau khi chọn bước sai, học sinh chọn cách sửa.

```text
Replace step 2 with

[ 3/6 + 2/6 ]
[ 2/6 + 1/6 ]
[ 1/5 + 1/5 ]
```

- Bước một xác định vị trí sai.
- Bước hai chọn phương án sửa.
- Chỉ hoàn thành đúng khi cả hai bước chính xác.
- Phản hồi giải thích nguyên nhân dẫn đến lỗi và cách sửa.

### Quy tắc chung

- Không giới hạn thời gian, mất mạng sống hoặc phạt tốc độ.
- Không dùng XP, tiền ảo, vật phẩm, streak hay bảng xếp hạng trong MVP.
- Không yêu cầu thao tác kéo thả để hoàn thành game.
- Mỗi game có hướng dẫn ngắn ngay trên board.
- Triển khai cả bốn game bằng React, DOM và CSS. MVP không cần Canvas hoặc game engine.

## 4. Cơ chế phối game và luyện lại

### Tạo một lượt chơi

Mặc định một lượt gồm 8 thử thách. Bảng dưới minh họa một cách phối game.

| Thứ tự | Game | Mục đích |
| --- | --- | --- |
| 1 | Recall | Khởi động |
| 2 | Odd one out | Phân biệt |
| 3 | Build it | Vận dụng |
| 4 | Recall | Gợi nhớ |
| 5 | Find the mistake | Phân tích |
| 6 | Odd one out | Phân biệt |
| 7 | Build it | Vận dụng |
| 8 | Find the mistake | Củng cố |

Backend tạo danh sách dựa trên nội dung khả dụng.

- Ưu tiên tối đa 3 câu đang cần ôn trong lượt luyện thông thường.
- Phần còn lại ưu tiên câu chưa gặp, sau đó đến câu có lần gặp gần nhất cách hiện tại lâu nhất.
- Không lặp câu trong cùng lượt chính.
- Tránh hai game giống nhau liên tiếp khi có lựa chọn khác.
- Một chủ đề cần tối thiểu 8 thử thách đã duyệt thuộc ít nhất 2 loại game để mở luyện tập.
- Chế độ `Review mistakes` cho phép lượt ngắn hơn, chỉ lấy các câu cần ôn.

### Vòng lặp sửa sai

```text
Check answer
    │
    ├── Correct → Explanation → Next
    │
    └── Incorrect
          ├── Show correction
          ├── Save for review
          └── Next
                │
         End of main round
                │
         Retry missed challenges
                │
         Session summary
```

Mỗi câu sai được thử lại tối đa một lần ở cuối lượt. Học sinh có thể kết thúc và ôn sau. Khi thử lại, đảo thứ tự các lựa chọn nếu cấu trúc game cho phép.

Lưu riêng kết quả lần đầu và kết quả sửa sai. Khi học sinh trả lời đúng trong lần luyện lại, bỏ câu đó khỏi danh sách cần ôn và giữ lịch sử lần sai.

## 5. Áp dụng Design System

Dùng [brand book](../design-system/artifact/README.md) và [token hiện hành](../design-system/tokens.css) làm chuẩn cho toàn bộ Arcade.

### Visual direction

| Thành phần | Quy tắc |
| --- | --- |
| Font | Be Vietnam Pro |
| Số và tiến độ | JetBrains Mono, tabular numbers |
| Board | Surface mặc định, viền mảnh, radius 6px |
| Answer tile | Radius 4px, chiều cao tối thiểu 56px |
| Selected | `brand-default` và `brand-subtle` |
| Correct | Success, check icon và nội dung giải thích |
| Incorrect | Danger, cross icon và nội dung giải thích |
| Icon | Lucide, stroke 2px |
| Texture ô li | Summary band và empty state lớn |
| Motion | 140ms khi chọn, 200ms khi đổi thử thách |
| Touch target | Tối thiểu 44×44px |

Gameplay dùng layout tập trung, bỏ navigation rail, giới hạn chiều rộng 1080px và vùng đọc câu hỏi tối đa 72ch. Trên mobile ưu tiên bố cục một cột với action bar cố định.

Không dùng gradient, neon, emoji, confetti, animation trang trí lặp hoặc màu sắc riêng cho từng game.

### Component strategy

| Component | Hướng sử dụng |
| --- | --- |
| PageHeader | Arcade home, topic overview, history |
| ListRow | Danh sách chủ đề, lịch sử, câu cần ôn |
| StatusBadge | Trạng thái luyện tập bằng chữ |
| SegmentedProgress | Tiến độ lượt chơi |
| AnswerOption | Các lựa chọn tương thích |
| InlineAlert | Lỗi tải và lỗi kiểm tra câu trả lời |
| ConfirmDialog | Xác nhận thoát lượt |
| ScoreBand | Tham chiếu bố cục cho tổng kết luyện tập |
| EmptyState | Chưa luyện tập, không còn câu cần ôn |

Bổ sung các component đặc thù trong feature Arcade gồm `ChallengeBoard`, `AnswerTile`, `AnswerSlot`, `ChallengeFeedback` và `PracticeSummary`. Chỉ đưa vào shared UI khi có nhu cầu sử dụng chung thực tế.

Bổ sung guideline và preview cho các board mới trong design system, đồng bộ artifact theo quy trình hiện có.

## 6. Kiến trúc kỹ thuật

### Frontend

Tạo feature độc lập `frontend/src/features/arcade`, tuân theo cấu trúc feature hiện tại của QuizMate.

| Route | Chức năng |
| --- | --- |
| `/arcade` | Trang chủ |
| `/arcade/topics/:topicId` | Tổng quan chủ đề |
| `/arcade/sessions/:sessionId` | Gameplay và luyện lại |
| `/arcade/sessions/:sessionId/summary` | Tổng kết |
| `/arcade/history` | Lịch sử luyện tập |

- Dùng AppLayout cho trang khám phá, FocusLayout cho gameplay.
- Dùng TanStack Query, HTTP client và API endpoint registry hiện có.
- Container quản lý phiên chơi, điều hướng và phản hồi từ server.
- Mỗi board chỉ nhận dữ liệu thử thách, trạng thái hiện tại và phát sinh lựa chọn của người chơi.
- Lazy-load board theo loại game.
- Giữ UI copy bằng tiếng Anh theo design system, nội dung học tập hỗ trợ tiếng Việt.

### Backend

Tạo module Arcade trong kiến trúc .NET 8 hiện có, áp dụng controller → dispatcher → handler → feature service → domain/repository.

| Entity | Trách nhiệm |
| --- | --- |
| `ArcadeChallenge` | Nội dung, Topic, loại game, cấu hình, đáp án, giải thích, phiên bản và trạng thái duyệt |
| `ArcadeSession` | Người học, chủ đề, chế độ, trạng thái và thời gian |
| `ArcadeSessionTurn` | Thứ tự và phiên bản thử thách trong lượt |
| `ArcadeSessionAnswer` | Lựa chọn, kết quả từng lần trả lời |
| `ArcadeChallengeProgress` | Lần luyện gần nhất và trạng thái cần ôn theo học sinh, chủ đề và mã thử thách |

Dùng PostgreSQL và EF Core. Cấu hình đặc thù từng game lưu bằng JSONB với kiểu dữ liệu và validation riêng cho từng loại. Nội dung đã phát hành được giữ theo phiên bản để lịch sử không thay đổi khi chỉnh sửa.

Không ghi vào `Result`, `ResultAnswer`, `StudentTopicMastery`, `MistakeEntry` hoặc leaderboard hiện tại.

### API dự kiến

| Method | Endpoint | Chức năng |
| --- | --- | --- |
| GET | `/api/arcade/topics` | Chủ đề và tiến độ |
| GET | `/api/arcade/topics/{id}` | Tổng quan và số câu cần ôn |
| POST | `/api/arcade/sessions` | Tạo lượt luyện hoặc ôn sai |
| GET | `/api/arcade/sessions/{id}` | Tải hoặc tiếp tục lượt |
| POST | `/api/arcade/sessions/{id}/answers` | Kiểm tra và lưu câu trả lời |
| POST | `/api/arcade/sessions/{id}/finish` | Kết thúc lượt |
| GET | `/api/arcade/sessions/{id}/summary` | Tổng kết |
| GET | `/api/arcade/history` | Lịch sử phân trang, lọc theo Topic |

Server chịu trách nhiệm phối game, chấm từng thử thách và quản lý danh sách ôn.

- Payload trước khi trả lời không chứa đáp án hoặc lời giải.
- API trả lời trả về ngay kết quả, đáp án được phép hiển thị và giải thích.
- Dùng mã định danh lần gửi để xử lý request lặp khi mất kết nối.
- Lưu sau mỗi lần kiểm tra thành công. Khi reload, tiếp tục từ trạng thái đã lưu.
- Chỉ chủ sở hữu được truy cập phiên chơi và lịch sử của mình.

### Nội dung ban đầu

Sử dụng Topic chính thức đang hoạt động trong hệ thống Curriculum. Chuẩn bị fixture cho ba chủ đề mẫu.

| Chủ đề | Số thử thách |
| --- | ---: |
| Phân số | 24 |
| Số nguyên tố | 24 |
| Địa lý Việt Nam | 24 |
| **Tổng** | **72** |

Mỗi chủ đề cần ít nhất 3 loại game phù hợp. Nội dung có lời giải thích, đáp án hợp lệ và được duyệt trước khi phát hành.

MVP quản lý nội dung bằng bộ dữ liệu có version, validation và quy trình import nội bộ. Màn hình quản trị nội dung được triển khai ở giai đoạn sau.

## 7. Roadmap triển khai

| Phase | Công việc | Điều kiện hoàn thành |
| --- | --- | --- |
| **0. Product specification** | Viết lại `docs/arcade`, gameplay rules, user flow, content schema, wireframe | Thống nhất trải nghiệm và dữ liệu cho 4 game |
| **1. Design & prototype** | Prototype Arcade home → gameplay → feedback → summary bằng fixture | Chơi được một lượt hoàn chỉnh trên mobile và desktop |
| **2. Backend foundation** | Module, migration, import nội dung, session, grading, review và history | Chơi trọn lượt qua API, không ảnh hưởng Solo |
| **3. Frontend foundation** | Navigation, routes, topic discovery, session container và component dùng chung | Tạo, tiếp tục và kết thúc được lượt luyện |
| **4. Gameplay integration** | Tích hợp lần lượt Recall, Odd one out, Build it và Find the mistake | Bốn game hoạt động với dữ liệu thực |
| **5. Learning loop** | Ôn sai, summary, lịch sử, khôi phục phiên và xử lý lỗi | Hoàn thành vòng lặp luyện tập |
| **6. Validation & rollout** | Accessibility, usability, regression và pilot | Đạt tiêu chí nghiệm thu trước khi mở rộng |

### Xử lý Arcade cũ

- Giữ nguyên Classic và các luồng làm quiz thông thường.
- Thay thế Arcade selector trong Solo bằng entry Arcade độc lập khi phiên bản mới sẵn sàng.
- Giữ `dev/arcade` làm tài liệu tham khảo trong quá trình phát triển.
- Loại bỏ integration cũ sau khi phiên bản mới vượt qua regression và rollback được xác nhận.
- Dùng feature flag mặc định tắt trong thời gian thử nghiệm.

## 8. Testing và tiêu chí nghiệm thu

### Functional

- [x] Tạo lượt gồm 8 thử thách đúng chủ đề, không trùng câu.
- [x] Chấm chính xác cả 4 game, bao gồm nhiều đáp án hợp lệ.
- [x] Không tiết lộ đáp án trước khi kiểm tra.
- [x] Gửi request lặp không tạo thêm attempt.
- [x] Câu sai được thêm vào danh sách ôn và loại khỏi danh sách khi sửa đúng.
- [x] Kết quả lần đầu không bị ghi đè bởi lần luyện lại.
- [x] Reload và mất kết nối không làm mất câu đã ghi nhận.
- [x] Không ảnh hưởng Solo, Assignment, Live, Exam và leaderboard.

### UI/UX

- [x] Light mode và dark mode đúng semantic token.
- [x] Hoàn thành được toàn bộ game bằng bàn phím.
- [x] Hoạt động tại 320px và zoom 200%.
- [x] Không cắt dấu tiếng Việt hoặc che nội dung bằng action bar.
- [ ] Hỗ trợ screen reader và reduced motion.
- [x] Không có trạng thái chỉ được biểu diễn bằng màu.

Kết quả và phần còn cần người thật kiểm tra nằm trong [nghiệm thu và triển khai](16-arcade-validation-and-rollout.md).

### Product validation

Thử nghiệm với tối thiểu 5 học sinh trước khi mở pilot rộng hơn.

| Chỉ số | Mục tiêu pilot đề xuất |
| --- | --- |
| Hiểu cách chơi mà không cần hướng dẫn trực tiếp | ≥ 4/5 học sinh trong 15 giây mỗi game |
| Hoàn thành lượt đầu | ≥ 80% |
| Thời lượng trung vị | 3–5 phút |
| Chủ động luyện lại câu sai | ≥ 50% người có câu sai |
| Ghi nhớ sau 24 giờ | So sánh với nhóm luyện tập Classic tương đương |

Các ngưỡng trên là giả thuyết cần kiểm chứng, chưa có dữ liệu thực nghiệm.

## 9. Phạm vi và giả định

Các quyết định đề xuất cho MVP gồm 4 game mới, 8 thử thách mỗi lượt, 72 thử thách mẫu và giới hạn đối tượng ban đầu ở học sinh đăng nhập.

Chưa triển khai multiplayer, bản đồ mở khóa, AI sinh nội dung, trình biên soạn game dành cho giáo viên hoặc đồng bộ điểm Arcade vào hệ thống mastery.

**Ưu tiên thực hiện Phase 0 và Phase 1 trước khi xây dựng backend đầy đủ.** Bốn game cần chứng minh được giá trị luyện tập và tính dễ sử dụng qua prototype.
