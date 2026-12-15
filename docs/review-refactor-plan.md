# QuizMate · Kế hoạch review và refactor theo tính năng

**Ngày rà soát 15/12/2026 · Mốc code `c6a1a8d1` sau PR #80.** Đây là kế hoạch review và refactor cho từng tính năng, gồm cả backend lẫn frontend. Các ô chưa đánh dấu là việc cần xác minh hoặc cần làm. Những mục ghi *(cần xác minh)* là phát hiện có độ tin cậy trung bình: đọc lại code và đo trước khi sửa.

Chuẩn để đối chiếu là tài liệu sẵn có trong repo, không đặt thêm quy ước mới: [backend digest](../kb/digest.md), [coding conventions](../kb/architecture/coding-conventions.md), [CQRS](../kb/architecture/cqrs.md), [persistence](../kb/architecture/persistence.md), [frontend digest](../kb/frontend/digest.md), các pattern trong `kb/frontend/patterns/` và [consistency rules](design-system/consistency-rules.md).

## Hiện trạng tóm tắt

Phần vệ sinh quy ước đã tốt. Controller và handler chỉ chuyển tiếp, không có query service nào dùng `IUnitOfWork`, không có `.Result`/`.Wait()`, không có hậu tố `Dto`/`Helper`. View phía frontend không import `api/` hay `hooks/`, và `httpClient` chỉ được gọi trong `api/`.

Nợ kỹ thuật thật nằm ở bốn nhóm:

1. **Hiệu năng truy vấn và realtime.** Fan-out của live session, projection quá nặng ở danh sách, index còn thiếu, đếm và phân trang chạy hai lần.
2. **Chi phí vận hành.** Hangfire poll mỗi giây, job leaderboard rebuild lặp lại, email digest gửi theo từng liên kết, ảnh upload không có hạn mức và không được dọn, frontend refetch và invalidate quá rộng.
3. **God service và god container.** Các file trên 300 dòng gộp nhiều use case. Logic còn bị lặp giữa các service.
4. **Lệch quy ước cục bộ.** Arcade gần như không theo house style. Frontend có vài chỗ bỏ qua key factory, copy chưa nằm trong `messages.const.ts`, model chưa theo `request/response/view`.

## Nguyên tắc thực hiện

- **Mỗi PR một tính năng, BE và FE đi cùng nhau** khi đổi hợp đồng API. Ngoài trường hợp đó, tách PR "chỉ đổi cấu trúc" khỏi PR "đổi hành vi".
- **Refactor không đổi hành vi.** Thêm hoặc bổ sung integration test (BE) và Vitest (FE) cho luồng bị chạm *trước* khi tách file.
- **Đo trước, sửa sau** cho mọi mục hiệu năng và chi phí. Ghi số trước/sau vào mô tả PR: số query, thời gian, payload, số request, số lệnh Redis.
- **Giữ KB đồng bộ.** Mỗi PR chạy `python3 tools/kb.py generate` và `check`. Cập nhật trang area tương ứng trong `kb/areas/` và `kb/frontend/areas/` khi đổi cấu trúc. Ghi component bị thay vào `kb/frontend/overlay.json`.
- **Migration đi riêng.** Index, cột mới và cột denormalize đi theo [ADR 0002](adr/0002-integer-entity-ids-and-coordinated-release.md) và quy trình [backup trước migration](container-deployment.md).
- **Tránh xung đột với [kế hoạch UX](ux-completion-plan.md).** PR 2–4 của kế hoạch đó đang sửa Classrooms, Assignments và các danh sách. Refactor các màn này sau khi PR UX tương ứng đã merge, hoặc làm luôn trong PR UX đó.

## Lăng kính review cho mỗi tính năng

| Trục | Backend | Frontend |
| --- | --- | --- |
| Pattern | Một luồng: controller → handler → feature service → entity/repository. Quy tắc nghiệp vụ nằm trong Domain. Filter lặp lại chuyển vào repository. Service không quá ~300 dòng. | Bố cục theo `curriculum-management`. Container gọi hook, view chỉ nhận props. Server state chỉ nằm trong Query. Key lấy từ factory. Invalidate hẹp nhất có thể. |
| Quy ước và đặt tên | Tên field `_<name>Repo`/`_<name>`. Không lambda một chữ cái. `TimeProvider`. `CancellationToken cancellationToken` ở cuối. `sealed`/`internal`. Không `#region`. | Tên file `*.container.tsx`, `*.view.tsx`, `*.queries.ts`, `*.keys.ts`. Model trong `request/response/view`. Copy trong `messages.const.ts`. Không `.catch(() => {})`. |
| Hiệu năng | N+1 qua lazy loading. Thiếu `AsNoTracking` hoặc projection. Thiếu index. `ILIKE '%x%'` khi không có trigram index. COUNT + fetch với projection nặng. | Re-render cả cây theo mỗi phím gõ. Timer ở container gốc. Fetch trùng dưới hai key factory. Polling song song với realtime. |
| Chi phí | Gọi AI, lưu trữ ảnh, tần suất job, số email, số round-trip Redis, fan-out SignalR. | Số request mỗi màn, override `staleTime: 0` và `refetchOnWindowFocus`, autosave, dependency không dùng. |
| Kiểm thử | Happy, failure và validation case cho mỗi endpoint bị chạm. | Test cho hook realtime, luồng chính và trạng thái lỗi. |

## Thứ tự triển khai

| Đợt | Ưu tiên | Nội dung | Lý do |
| --- | --- | --- | --- |
| 0 | P0 | Nền đo lường và các sửa xuyên suốt | Cần số liệu nền. Gỡ chi phí cố định và rủi ro an ninh. |
| 1 | P0 | Quizzes: lỗi dọn ảnh | Có thể xóa ảnh còn được dùng, gây mất dữ liệu |
| 2 | P1 | Quiz sessions (live) | Tải tăng theo bình phương số người tham gia |
| 3 | P1 | Results + Leaderboards | Payload danh sách nặng, job lặp lại |
| 4 | P1 | Quizzes + Quiz Studio | God service và god container, chi phí autosave |
| 5 | P1 | Analytics + Family (digest, email) | Chi phí email và job tăng tuyến tính |
| 6 | P2 | Classrooms + Assignments | Sau PR UX 2–3 |
| 7 | P2 | Question bank | Ngữ nghĩa scope lệch nhau |
| 8 | P2 | Arcade | Lệch quy ước lớn nhất, ít người dùng |
| 9 | P2 | Curriculum, Discover, Library, Reviews, Account | Dọn dẹp còn lại |
| 10 | P3 | Shared UI, landing, dependency | Vệ sinh |

Đợt 2–5 có thể chạy song song vì chạm các file khác nhau. Riêng đợt 3 và 4 cùng chạm `QuizConfiguration`/`ResultConfiguration`, nên gộp các migration index vào một PR.

---

## Đợt 0 · Nền đo lường và sửa xuyên suốt

### Đo lường

- [ ] Bật log số query EF theo request ở môi trường dev (interceptor hoặc `LogTo` có lọc), để PR hiệu năng ghi được số query trước/sau.
- [ ] Ghi số liệu nền: kích thước bundle (`vite build` có report), số request khi mở `/home`, Studio, Host session; số lệnh Redis của một lượt trả lời trong live session có 30 người.
- [ ] Thêm test tải nhỏ trong `QuizMate.IntegrationTests` để đếm số query và số lệnh push cho một session có N người tham gia. Test này làm thước đo cho đợt 2.

### Backend dùng chung

- [ ] `QuizMate.Infrastructure/Hangfire/HangfireServiceCollectionExtensions.cs`: `SchedulePollingInterval = 1s` khiến mỗi worker liên tục poll PostgreSQL. Tăng lên 15 giây (hoặc theo nhu cầu thật của digest) và đo lại độ trễ job.
- [ ] `QuizMate.Infrastructure/Caching/DistributedCacheRepository.cs` (237 dòng) chỉ được đăng ký, không nơi nào inject, và là chỗ duy nhất còn `DateTime.UtcNow`. Xóa file này cùng interface, sau đó sửa câu trong `kb/digest.md`.
- [ ] Gom `EnsureTeacherOrAdmin`/`EnsureAdmin`/`EnsureAuthenticated` đang chép trong khoảng 9 service về một `IRoleChecker` (đặt tên theo hậu tố `Checker`). Bỏ các kiểm tra trùng với `[Authorize(Roles = …)]` ở controller.
- [ ] Gom các bộ sinh mã (invite trong Family, join code trong Classroom) về một `IJoinCodeGenerator`. Thay `ShuffleInPlace` lặp lại bằng `Random.Shared.Shuffle`.
- [ ] `QuizMate.Infrastructure/Hangfire/BackgroundJobManager.cs`: job được park ở `DateTimeOffset.MaxValue` sẽ kẹt mãi nếu process chết giữa chừng. Thêm job quét định kỳ *(cần xác minh)*.
- [ ] Dùng `Configure<>` + `ValidateDataAnnotations().ValidateOnStart()` cho JWT, Email, S3 và AI settings trong `QuizMate.Infrastructure/DependencyInjection.cs`.
- [ ] Bảo mật trong `QuizMate.Api/DependencyInjection.cs` và `QuizMate.Api/Extensions/WebApplicationExtensions.cs`. `KnownNetworks`/`KnownProxies` bị xóa, nên client có thể giả `X-Forwarded-For` và vượt rate limit. Đổi `X-XSS-Protection` sang `0`, thêm `Referrer-Policy` và CSP cho API. Sửa comment Azure/Render cho khớp hạ tầng thật *(cần xác minh)*.
- [ ] Bỏ `#region` trong `QuizMate.Infrastructure/Caching/CacheConst.cs` và `CacheKeys.cs`. Đánh dấu `sealed` cho các job và hub còn thiếu.

### Frontend dùng chung

- [ ] Thay khoảng 20 chỗ override `staleTime: 0`/`gcTime: 0`/`refetchOnWindowFocus: 'always'` (assignments, classrooms, analytics, family, quizzes admin, reviews) bằng một preset có tên trong `frontend/src/app/query-client.ts` (ví dụ `freshOnFocus`). Chỉ dùng preset này cho dữ liệu có thể bị thu hồi quyền truy cập.
- [ ] Tách `libraryKeys` (`frontend/src/features/library/hooks/library.keys.ts`, `frontend/src/shared/api/library-key.ts`). Hiện mỗi lần Studio autosave đều invalidate tất cả tab Library, kể cả `saved`/`savedStatus`/`results`. Tạo khóa riêng cho các thay đổi quiz (mine, sessions) và invalidate theo từng tab.
- [ ] Xóa các file chết theo `kb/frontend/overlay.json`: `shared/ui/form.tsx`, `shared/ui/switch.tsx`, `shared/hooks/use-debounced-value.ts`, `shared/forms/zod-messages.ts`. Kiểm tra lại bằng `fe-show` trước khi xóa.

**Đạt khi** có bảng số liệu nền trong PR đợt 0, `kb.py check` sạch, và số lần poll Hangfire mỗi phút giảm ít nhất 10 lần.

---

## Đợt 1 · Quizzes: lỗi dọn ảnh (P0)

- [x] `QuizMate.Infrastructure/Repositories/Quizzes/QuizRepository.cs:IsImageInUseAsync` chỉ kiểm tra `quizzes` và `questions`, trong khi `QuestionBankItem.ToQuestionDraft()` chép `ImageUrl` sang quiz. Vì vậy xóa quiz có thể xóa ảnh mà question bank vẫn đang dùng. Đã thêm `question_bank_item` vào cả ba phép kiểm tra. Endpoint xóa ảnh trả 409 khi bank item còn dùng ảnh, và 403 khi bank item đó của người khác. Test: `QuestionBankTests.DeleteQuiz_WithImageImportedFromBank_KeepsTheBankItemImage`.
- [x] Phép kiểm tra dùng `LIKE '%/{id}.%'`, nên trước đây phải scan toàn bảng cho mỗi ảnh. Đã thêm extension `pg_trgm` và index GIN trigram trên `quiz.Thumbnail`, `question.ImageUrl` và `question_bank_item.image_url` (migration `AddImageUrlTrigramIndexes`), nên không cần thêm cột hay backfill. Kiểm tra `EXPLAIN` trên dữ liệu thật sau khi deploy.
- [x] Còn lại, chuyển sang đợt 4: xóa hoặc sửa bank item không dọn ảnh cũ, nên ảnh có thể bị mồ côi (an toàn, chỉ tốn dung lượng). Gộp vào job quét ảnh mồ côi. *Đã làm ở đợt 4:* sửa/xóa bank item gọi `IQuizImageCleaner`.

**Đạt khi** test xóa quiz có ảnh dùng chung với bank item vẫn giữ ảnh, và job dọn ảnh không còn scan toàn bảng.

**Lưu ý migration.** EF coi `ix_result_pending_analytics` `(UserId, Id)` là index phủ khóa ngoại `UserId`, dù đó là partial index (`WHERE NOT analytics_processed`), nên migration sinh tự động đã đề xuất xóa `IX_result_UserId`. `ResultConfiguration` giờ khai báo index này tường minh để giữ lại. Khi sinh migration, luôn đọc lại các `DropIndex` mà EF tự thêm.

---

## Đợt 2 · Quiz sessions (live)

### Backend

- [x] `QuizSessionRealtimePusher.SendAsync` trước đây query danh sách người tham gia rồi `SUNION` mọi key của họ trong Redis cho mỗi push, nên một câu có N câu trả lời tốn O(N²). Giờ mỗi push chỉ đọc một set: các kết nối đã subscribe hub của session (`ListSubscribedConnectionsAsync`), không query DB. Chỉ host và người đã join mới subscribe, và ngắt kết nối thì bỏ subscribe. Chưa gộp cập nhật điểm theo nhịp: đó là quyết định sản phẩm.
- [x] `SubmitAnswerAsync` không còn nạp và track cả publication. Repository khóa hàng session (`FOR SHARE`) rồi chỉ đọc câu hỏi hiện tại, không track (`FindPublishedQuestionAtAsync`). `QuizSession.GetAnswerableQuestion` giữ quy tắc kiểm tra.
- [x] Quy tắc đáp án theo loại câu hỏi đã chuyển vào `Question.GetAnswerKey()` (Domain). `GetAnswerKeyAsync` đọc session và một câu hỏi không track. `QuizSession.CanRevealAnswer` giữ quy tắc khi nào được xem đáp án. Thứ tự câu hỏi giờ là `Index` rồi `Id` ở mọi chỗ, để hai câu cùng `Index` không bị đảo.
- [x] Định dạng JSON của câu trả lời trắc nghiệm giờ nằm một chỗ: `SubmittedAnswerPayload` trong `QuizMate.Domain/Quizzes/Grading`, dùng chung cho bộ chấm và report. Chưa chuyển phép tổng hợp của report vào repository.
- [x] `QuizSessionDetailsResponse` có thêm `QuestionCount`, đếm theo publication mà session đang chơi.
- [ ] Để lại: fallback khi Hangfire tắt (`_backgroundJobManager?.Enqueue`). Test chạy với job tắt, nên đổi hành vi này cần một đợt riêng có test.
- [ ] Để lại: index cho `CompleteAbandonedAsync`, giới hạn `ListHostedAsync` (cần đổi contract sang phân trang), lọc `WebSocketHub.OnDisconnectedAsync` (hiện là một lookup theo index trên `ConnectionId`, lợi ích thấp) và chuyển `Hubs/QuizSessionTest.html`.

### Frontend

- [x] Host: `host-session.container.tsx` từ 617 còn khoảng 250 dòng. State live nằm trong `hooks/use-host-session.ts`. Các view mới: `host-join-card`, `host-question-card`, `host-participants`, `host-lobby-actions`. State live vẫn là `useState` trong hook, không đưa vào Query cache: nó là kết quả cộng dồn của các push, không phải dữ liệu đọc lại được từ server. Polling 5 giây khi không có realtime giữ nguyên.
- [x] Host không còn gọi `quizzesApi.getById`. Số câu lấy từ `QuestionCount`. Trước đây số câu đọc từ bản nháp, nên sửa quiz sau khi publish làm sai "Question x of y" và sai nút Finish.
- [x] Participate: `participate-session.container.tsx` từ 503 còn khoảng 140 dòng, logic nằm trong `hooks/use-participate-session.ts`. Các view mới: `participate-question-card`, `answer-feedback`, `live-final-standings`. `finalResults` giờ được suy ra (push, nếu không có thì query) thay vì chép qua effect.
- [x] Sửa hai lỗi tìm thấy khi viết test: (1) re-join sau reconnect bỏ qua `currentQuestion`, nên người chơi lỡ push câu hỏi bị kẹt ở màn chờ; (2) push `QuizSessionCompleted` mang bảng xếp hạng trong `results` nhưng FE đọc `participants`, nên lần nào cũng phải gọi thêm `GET results`.
- [x] Danh sách người tham gia dùng chung `utils/live-participants.utility.ts`. Đã xóa `useSessionDetails`, `useCreateSessionMutation` và key `detail` không dùng.
- [x] Test mới: `host-session.container.test.tsx`, `participate-session.container.test.tsx`, `live-participants.utility.test.ts`.

**Đạt khi** test tải cho thấy số query và số lệnh Redis mỗi câu trả lời không tăng theo N. Host và participate chạy lại đúng các luồng trong `frontend/VERIFICATION.md`, kể cả khi mất kết nối rồi nối lại.

---

## Đợt 3 · Results + Leaderboards

### Backend

- [x] `GET results/mine` và `GET results` giờ trả `ResultSummaryResponse`: chỉ có tổng điểm, `quizId` và `quizTitle`, không còn `QuizResponse` và câu trả lời, nên cũng bỏ được `AsSplitQuery`. Chi tiết vẫn đọc qua `GET results/{id}`. Quy tắc ẩn tổng điểm khi assignment chưa công bố đáp án dùng chung cho danh sách và chi tiết. *Chưa đo payload trên dữ liệu thật; trước đây mỗi dòng mang cả nội dung quiz.*
- [x] Tìm kiếm của `ListAllAsync` bỏ `ToLower`: `Contains` đã được dịch thành `ILIKE`, còn `ToLower` bọc cột trong `lower()`.
- [x] Index mới `ix_results_user_id_attempted_at` `(UserId, AttemptedAt)` thay cho `IX_result_UserId` (vẫn phủ khóa ngoại), và `ix_results_attempted_at`. Migration: `AddResultAttemptedAtIndexes`. Partial index cho analytics đã có sẵn (`ix_result_pending_analytics`).
- [x] Job rebuild hằng giờ giờ chỉ xét kết quả mới trong 2 giờ thay vì 24 giờ. Riêng exam vừa qua hạn (công bố đáp án) vẫn xét trong 24 giờ, vì ngoài job này không có gì làm mới leaderboard khi hết hạn.
- [x] `RedisLeaderboardStore`: `ZADD`+`EXPIRE` gộp thành một batch. `EXPIRE` sau `ZRANGE` là fire-and-forget. `ReplaceAsync` chạy trong một transaction. Mới có `GetSnapshotAsync`: top, hạng của người gọi, tổng và làm mới TTL trong một round-trip (trước đây 3–6 lần).
- [x] Query leaderboard không còn chờ `Task.Delay`. Khi chưa có key, `LoadSnapshotAsync` xếp hạng từ DB và trả ngay. Nếu lấy được lock thì ghi lại vào Redis, còn không thì để người giữ lock ghi.
- [ ] Để lại: `ToPagingResultAsync` chạy COUNT rồi mới fetch. Cần đo trên dữ liệu thật trước khi đổi sang giới hạn count hoặc keyset.

### Frontend

- [x] `take-quiz.container.tsx` từ 620 còn 83 dòng (chỉ còn route, retry và solo; `quiz-attempt.container.tsx` khoảng 410 dòng). `QuizAttempt` chuyển sang `quiz-attempt.container.tsx`, `SoloPilot` sang `solo-pilot.container.tsx`. Đồng hồ nằm trong `views/attempt-timer.view.tsx`, nên mỗi giây chỉ đồng hồ render lại.
- [x] `hooks/use-submit-attempt.ts` giữ việc nộp bài, kiểm tra lại và các trạng thái lỗi. `submit` trả `false` khi người chơi cần thử lại và không bao giờ reject, nên đã bỏ hai `.catch(() => {})`. Dialog xác nhận chỉ reject để giữ dialog mở.
- [x] Danh sách result ở Library, Discover và admin đọc `quizId` và `quizTitle` từ DTO tóm tắt.
- [x] `useQuizLeaderboard` reload sau khi subscribe lại khi reconnect. Sửa thêm một lỗi: push ghi đè cả object nên mất hạng của người xem (`currentUserRank`, `currentUserEntry`), và danh sách dài hơn `top` đang hiển thị. Giờ dùng `applyLeaderboardUpdate`. Test mới: `leaderboards.queries.test.tsx`, `leaderboard-update.utility.test.ts`.

**Đạt khi** payload trang `/results` 100 dòng giảm rõ rệt (ghi số KB), job leaderboard mỗi giờ chỉ xử lý quiz có thay đổi, và trang làm bài không còn re-render toàn cây mỗi giây.

---

## Đợt 4 · Quizzes + Quiz Studio

### Backend

- [x] `QuizMate.Application/Quizzes/Commands/Quizzes/QuizCommandService.cs` (414 dòng) lặp phần dựng `QuizDetails` 3 lần và `ToDraft` 3 lần. Tách `QuizDraftMapper`, và tách archive/reactivate/visibility thành service vòng đời riêng. *Đã làm:* ba request cùng implement `IQuizContentRequest`, `QuizDraftMapper` đọc cả ba; `QuizLifecycleCommandService` (`Commands/QuizLifecycle`) nhận archive/reactivate/visibility; `QuizCommandService` còn 288 dòng.
- [x] `QuizPublishCommandService.PublishAsync` → `QuizPublishExecutor.PublishAsync` nạp cây câu hỏi hai lần và gọi `EnsurePublishableAsync` hai lần mỗi lần publish inline. *Đã làm:* publish inline bỏ lần validate thứ hai (`revalidate: false`). Vẫn nạp cây hai lần: preflight phải trả 400 trước khi tạo tracking, còn executor cần bản tracked đúng version; gộp lại cần attach graph no-tracking, rủi ro hơn lợi ích.
- [x] `Quiz.Publish` clone toàn bộ quiz mỗi lần publish. Bỏ qua khi `ComparePublication` không thấy thay đổi. *Đã làm:* `Quiz.HasContentToPublish()`; executor giữ bản cũ khi không đổi, `PUT` đầy đủ so với bản publish trước khi publish lại. Còn mở: job dọn các bản `PublishedCopy` không còn tham chiếu (cần quyết định riêng).
- [ ] *(Chưa làm, cần EXPLAIN trên dữ liệu thật trước khi thêm cột hay index.)* `QuizQueryExtensions.ApplySort` ("rating", "completions") dùng subquery `AVG`/`COUNT` cho từng dòng, và search dùng `ILIKE '%x%'`. Đề xuất bộ đếm denormalize, index `pg_trgm` và index `(is_public, status, created_at)` *(cần xác minh bằng EXPLAIN trên dữ liệu thật)*.
- [x] Ảnh: thêm rate-limit policy cho upload thumbnail và ảnh câu hỏi, giới hạn kích thước ở `CloudinaryService`, thêm job quét ảnh mồ côi chưa gắn vào quiz, xóa các member không dùng của `IImageStorage`. *Đã làm:* policy `ImageUpload` (120 ảnh/giờ/người), giới hạn 5 MB trong `ImageFileValidator` (dùng cho mọi storage, cả avatar) và `RequestSizeLimit` 6 MB, bỏ `UploadQuestionImageAsync`/`DestroyQuestionImageAsync`, sửa/xóa bank item giờ dọn ảnh cũ. Còn mở: job quét ảnh đã upload nhưng chưa từng gắn vào quiz, vì cần API liệt kê object của Cloudinary/S3 và một khoảng ân hạn.
- [x] `QuizAiService.GenerateQuizAsync` bỏ cả phản hồi AI đã trả tiền chỉ vì lệch một câu hoặc một câu không đạt `IsUsable`. Giữ lại phần hợp lệ và báo thiếu. Thêm giới hạn đồng thời. Chuyển `BaseAddress`/`Timeout` sang `AddHttpClient`, `sealed`, đổi tên lambda `q`/`a`/`s`/`t`. *Đã làm:* `missingQuestionCount` trong response, title/difficulty lỗi thì lấy của request, `QuizAiConcurrencyGate` (mặc định 4 call mỗi instance).

### Frontend

- [x] `frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx` (1157 dòng). Tách theo các đường nối có sẵn: `useDraftAutosave`, `usePublishFlow`, `useDraftManagement`, view panel settings và khối dialog. *Đã làm:* còn 729 dòng, phần lớn là JSX của header và khung trang; thêm `StudioSettingsPanelContainer`, `StudioChecklistContainer`, `StudioQuestionsContainer`, `StudioDialogsView`.
- [x] Container này dùng `useWatch({control})` cho cả form, rồi `JSON.stringify(getValues())` + `validateForPublish` ở mỗi lần render, nên mỗi phím gõ đều re-render cả cây. Chuyển sang `usePublishChecklist` có memo và subscribe hẹp. *Đã làm:* chỉ checklist và danh sách câu hỏi theo dõi cả form, autosave dùng `form.watch(callback)`. Test mới đếm số lần container render: bản cũ 8 lần cho 8 phím, bản mới tối đa 2. Chưa đo bằng React Profiler trên trình duyệt.
- [x] `draftVersion`, `quizStatus`, `hasUnpublishedChanges`, `hasPublishedVersion` và `quizId` đang được chép từ `draftQuery.data` vào `useState`, và `quizStudioApi.getDraft` bị gọi trực tiếp 3 lần. Ghi kết quả save và publish bằng `setQueryData(quizStudioKeys.draft(id))` rồi suy ra các cờ từ đó. *Đã làm một phần:* năm cờ gộp thành một `StudioDraftState`, cập nhật qua `applyDraftState`; ba lần gọi `getDraft` đi qua `fetchFreshDraft` (ghi vào cache). Không suy cờ hoàn toàn từ cache vì ở chế độ tạo mới chưa có query draft, và response publish không có `draftVersion` mới.
- [x] `useSaveDraftMutation`: mỗi lần autosave 900 ms gửi toàn bộ draft và invalidate Library cùng `quizzesKeys.lists()`. Với autosave, bỏ invalidate chéo tính năng và chỉ làm khi rời trang hoặc lưu tay. *Đã làm*, có test; gửi phần thay đổi vẫn để cho kế hoạch UX. Cân nhắc debounce dài hơn hoặc gửi phần thay đổi (đây là việc cần quyết định riêng trong [kế hoạch UX](ux-completion-plan.md)).
- [x] `question-editor.container.tsx` (577 dòng): tách editor theo loại câu hỏi (choice, matching, ordering, fill-blank) và `AdvancedOptions`, bọc `memo` theo index. *Đã làm:* `QuestionAdvancedOptionsContainer` và `memo`, editor còn 409 dòng. Không tách theo loại: phần khác nhau giữa các loại chỉ là vài nhánh trong cùng một dòng đáp án, tách ra sẽ lặp lại dòng đó.
- [x] Đưa copy cứng ('Manage quizzes', 'Save the draft first.', 'Confirm publish', Beginner/Intermediate/Advanced…) vào `messages.const.ts`.
- [x] `quiz-detail.container.tsx` gọi thẳng `libraryApi` bằng `useQuery`/`useMutation` inline. Export `useSavedStatus`/`useToggleSaved` từ Library. Chuyển `quizzes/models/admin.ts` vào `request/response`. *Đã làm:* `useSavedQuizStatus`, `useToggleSavedStatus`; `admin.ts` thành `mappers/admin-list.mapper.ts` cộng `models/request/list-all-results.request.ts`.
- [ ] *(Chưa làm, cần chủ sản phẩm quyết định.)* Quyết định giữ hay bỏ `VITE_ARCADE_PILOT`. Các board Solo cũ trong `features/quizzes` trùng với `features/arcade`.

**Đạt khi** gõ trong Studio không còn re-render toàn container (kiểm bằng React Profiler), autosave không làm refetch Library, và luồng publish, xung đột 409 cùng Undo vẫn qua test hiện có.

---

## Đợt 5 · Analytics + Family (digest và email)

### Backend

- [x] `QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs:GenerateWeeklyDigestsAsync` nạp mọi liên kết không giới hạn, lưu tất cả trong một `SaveChangesAsync`, rồi lên lịch mỗi digest một job trễ `i` giây. Khi retry, toàn bộ tuần bị lên lịch lại. Xử lý theo lô, enqueue theo lô, và khi retry chỉ lên lịch các digest chưa có dòng outbound. *Đã làm:* đọc liên kết theo trang 500 theo ID, lưu và lên lịch từng trang. Test với 502 liên kết. Digest đã lên lịch nhưng job gửi chưa chạy vẫn chưa có dòng outbound, nên retry sẽ lên lịch lại nó; khi đó khóa idempotency của nhà cung cấp chặn gửi trùng.
- [ ] Không gửi digest cho tuần không có hoạt động. Gộp thành một email cho mỗi phụ huynh, không gửi riêng cho mỗi con (cần xác nhận sản phẩm). *Đã làm một phần:* tuần không có hoạt động vẫn có digest trong ứng dụng nhưng không có email. Gộp email theo phụ huynh vẫn chờ sản phẩm quyết định.
- [x] Thêm index `ix_outbound_emails_template_key` (`OutboundEmailConfiguration`). *Đã làm:* migration `AddOutboundEmailTemplateKeyIndex`.
- [x] Phép tổng hợp số giây học, số quiz và tỷ lệ đạt bị chép ở cả `AnalyticsQueryService.GetChildDashboardAsync` lẫn bước sinh digest. Gom về một nơi, trong Domain hoặc repository. *Đã làm:* `Domain/Analytics/Metrics/StudyActivity.Summarize`.
- [x] `AnalyticsCommandService` (397 dòng): tách smart practice và remedial assignment. `CreateRemedialAssignmentAsync` không tự dựng `Assignment` mà dùng lại đường tạo của Assignments. Dùng chung một builder "quiz từ bank". *Đã làm:* `SmartPracticeCommandService`, `RemedialAssignmentCommandService`, `GeneratedQuizBuilder`. Cả `AssignmentCommandService` lẫn remedial đều tạo assignment qua `IAssignmentCreator`, nên remedial giờ cũng kiểm tra học sinh được giao.
- [x] Chuyển ánh xạ `ResultSource` → trọng số và phép tính tuần của digest vào Domain. *Đã làm:* `MasterySourceWeight`, `ParentWeeklyDigest.CompletedWeekBefore` và `EmailKey`.
- [x] `BuildSkillMapAsync` chạy tới 4 `AnyAsync`. Thêm index `(user_id)` cho người tham gia session. *Đã làm:* còn 2 truy vấn, mỗi truy vấn lấy 1 dòng (chưa xử lý xếp trước). Index `UserId` của `quiz_session_participant` đã có sẵn (index của khóa ngoại), nên không thêm.
- [x] Family: `FamilyCommandService` (353 dòng). Tách `ManagedChildCommandService`. Thêm rate limit cho email nâng cấp tài khoản con, chấp nhận lời mời và join bằng mã. Xóa `SendManagedChildUpgradeEmailJob` (không ai enqueue, và nếu dùng sẽ lưu token thô trong Hangfire). *Đã làm:* `CodeRedemption` (20 lần/15 phút/người, dùng chung cho mời gia đình và join lớp) và `ChildUpgradeEmail` (5 lần/giờ/phụ huynh), có test.

### Frontend

- [x] `family.queries.ts:useLinks` poll 30 giây dù `AccessChanged` đã được push qua `app/use-account-updates.ts`. Chỉ poll khi realtime chưa kết nối. *Đã làm:* `pollLinksWhileOffline` xét kết nối sau mỗi lần fetch. Nếu kết nối rớt giữa hai lần fetch, danh sách chờ lần refetch kế tiếp (focus hoặc reconnect) mới bắt đầu poll lại.
- [x] `analytics.queries.ts:useLearning`: key `mistakes` chứa cờ `hasPendingAnalytics`, nên khi cờ đổi sẽ fetch dưới key mới. Bỏ cờ này khỏi key. *Đã làm:* invalidate tại chỗ khi cờ chuyển sang false; test xác nhận bản cũ fetch thừa một lần.
- [x] Chuyển `models/family.ts` và `models/analytics.ts` sang `request/response/view`. *Đã làm*, đổi tên kiểu theo backend (`SkillMapResponse`, `ListMistakesRequest`, `LinkedChildResponse`…).

**Đạt khi** test digest với hơn 500 liên kết chạy theo lô, retry không gửi trùng, và tuần không có hoạt động thì không tạo email.

---

## Đợt 6 · Classrooms + Assignments

Đã triển khai trên nhánh hiện tại. UX 2–3 vẫn có checklist riêng cho tìm kiếm, phân trang và drawer. Khi tích hợp, giữ `ListMyAssignmentsRequest` kế thừa bộ lọc chung và thêm tham số danh sách dưới `assignmentKeys.records(user)`.

### Backend

- [x] Tách `ClassroomMemberCommandService` và `ClassroomGroupCommandService`. Các handler dùng chung kiểm tra vai trò trong `ClassroomPermissionChecker`.
- [x] Dùng `GetActiveClassroomIdsQuery` cho bài thi, danh sách và số bài chờ làm. Heatmap, submissions và gradebook dùng `ListActiveStudentsAsync`.
- [x] `AssignmentGrade` chọn tỷ lệ cao nhất, rồi điểm cao nhất, rồi ID nhỏ nhất. Lần nộp cuối quyết định trễ hạn. `SubmissionStatus` giữ tên chuỗi trên API.
- [x] Gom lượt làm theo bài và học sinh trong IQueryable trước khi đọc kết quả cho cả hai màn.
- [x] `EnsureReadAccessAsync` chỉ đọc quyền. Take kiểm tra quyền, đối tượng và lịch bằng projection trước khi đọc câu hỏi.
- [x] `AssignmentRealtimePusher` dùng lại TeacherId từ truy vấn người nhận và đặt tên lambda theo thực thể.

### Frontend

- [x] Home gọi `mine?page=1&pageSize=1&upcoming=true`. Server lọc bài chưa làm đang mở, xếp hạn gần trước, bài không hạn sau cùng, rồi ID.
- [x] Nhóm key theo tài khoản dưới `assignmentKeys.all`. Khi đổi quyền, reset dữ liệu danh sách và chi tiết, chỉ invalidate lượt làm đang mở.
- [x] `useCheckAttempt` đọc lại trạng thái khi cần xác minh lượt nộp. Tách model cả hai feature theo request, response và view.

### Kiểm chứng

- [x] Thêm test đối chiếu submissions với gradebook, test thứ tự upcoming và test một lần gọi API khi có nhiều trang.
- [ ] Chạy integration test PostgreSQL và Vitest, kiểm tra SQL sinh ra và đo trên dữ liệu thật. Các số dưới đây suy ra từ code, chưa đo runtime.

| Luồng | Trước | Sau |
| --- | --- | --- |
| Home với 201 bài, mỗi lần tải thành công | 3 request, 201 bài | 1 request, tối đa 1 bài |
| Bảng điểm với 30 học sinh, 10 bài, 3 lượt mỗi cặp | 900 dòng kết quả | 300 dòng tổng hợp dự kiến |
| Kiểm tra trước khi đọc nội dung take của học sinh hợp lệ | 4 truy vấn | 1 truy vấn |
| Push khi nộp bài ở lớp đang hoạt động | 3 truy vấn người nhận | 2 truy vấn |

---

## Đợt 7 · Question bank

- [x] **BE** Dùng `QuestionBankScope` và `GetScopedQuery` cho danh sách, chi tiết, import và sinh đề. Giữ mặc định của DTO và màn hình hiện tại. Danh sách mặc định `mine`, ma trận mặc định `all`. Test `OmittedScope_ListsOwnItemsButMatrixIncludesPublicItems` gửi request không chứa scope.
- [x] **BE** Tách `MatrixQuizCommandService` và `QuestionBankValidator`. Repository lấy mẫu ngẫu nhiên bằng `EF.Functions.Random()` và `Take(count)` cho từng rule, Smart Practice và bài bổ trợ. Áp dụng lại phạm vi khi đọc đáp án. Với 10.000 ứng viên và yêu cầu 10 câu, số ID trả về dự kiến giảm từ 10.000 xuống 10. PostgreSQL vẫn phải xét tập ứng viên.
- [ ] **BE** Đánh giá GIN trigram cho `question_bank_item.text` cùng search đợt 4. Ngày 15/12/2026, cả `quizmate-db` và `quizmate-phase12-db-1` có 0 dòng trong bảng này. Chờ `EXPLAIN (ANALYZE, BUFFERS)` trên dữ liệu đại diện trước khi tạo migration riêng.
- [x] **FE** Chuyển mapper sang `mappers/`, rule và filter sang `utils/` cùng các test. Chi tiết dùng stale time chung. Tạo mới làm mới danh sách của tài khoản hiện tại, sửa làm mới thêm đúng câu bị sửa, xóa loại chi tiết khỏi cache.
- [ ] Chạy integration test, Vitest và đo truy vấn thực tế. Các số trên là ví dụ tính theo code.

---

## Đợt 8 · Arcade

- [x] **BE** Chuẩn hóa constructor, namespace, field, lambda và `cancellationToken` ở cuối. Đổi tên `CatalogueAsync`. Giữ thứ tự khóa session và học sinh khi chấm.
- [x] **BE** Dùng `ArcadeHistoryRequest : PagingRequest` và `ToPagingResultAsync`, giữ mặc định 20, tối đa 100 và lỗi 400 khi vượt giới hạn. Tách `ArcadeResponseMapper`, `ITopicRepository.GetActiveOfficialQuery` và `IArcadeChallengeRepository`.
- [x] **BE** Chỉ lấy revision đã duyệt mới nhất theo topic và code khi bắt đầu. Cache Redis số câu của các chủ đề đủ điều kiện trong 60 giây, xóa sau import. Quyền hiển thị và trạng thái học sinh luôn đọc từ DB.
- [x] **BE** Bổ sung test quyền import, mã trùng, revision mới, cập nhật cache, ôn tập riêng theo học sinh và lịch sử nhiều trang.
- [x] **FE** Đưa prototype, fixture và test vào `pages/prototype/`. Thêm `index.ts`, giới hạn invalidate theo chủ đề và phiên. Giữ riêng Solo pilot.
- [ ] Chạy integration test, Vitest, kiểm tra convention và đo chi phí trên dữ liệu thật. Chưa mở PR riêng cho thay đổi cấu trúc.

**Ước tính từ code** Với 8 mã, mỗi mã có 3 revision đã duyệt, Start đọc 8 thay vì 24 dòng challenge. Khi cache hit, catalogue đọc 1 khóa Redis và không tính lại số câu hay số game trong SQL. Khi cache miss, thêm 1 truy vấn tổng hợp và 1 lần ghi cache. Với 8 câu được chấm thành công khi trang phiên đang mở, số lần tự gọi lại chi tiết chủ đề do Check giảm từ 8 xuống 0.

---

## Đợt 9 · Curriculum, Discover, Library, Reviews, Account

- [ ] **Curriculum (BE):** cache Redis cho các đọc taxonomy, invalidate khi admin ghi. Thay `EnsureNotOwnAncestorAsync` (một query mỗi cấp) bằng CTE đệ quy. Ưu tiên thấp.
- [ ] **Curriculum-management (FE, feature tham chiếu):** `hooks/levels.queries.ts` có 4 key viết tay ngoài factory, nên feature mẫu đang vi phạm chính quy tắc của nó. Đưa các key đó vào `curriculum-management.keys.ts` và thu hẹp `invalidateCurriculum`. Làm việc này sớm, vì các feature khác chép theo feature mẫu.
- [ ] **Discover (FE):** `useRecommendedQuizzes` gửi đúng request của `usePopularQuizzes` nhưng dưới `discoverKeys`. `useDiscoverSubjects` gọi tuần tự tới 3 lần. Dùng lại key của quizzes và curriculum, xóa `discoverKeys` không ai import, và thêm test (hiện chưa có test nào).
- [ ] **Library (FE):** `library.container.tsx` tự dựng tab `?tab=` trong khi `RoutedTabs` không được dùng. Chọn một trong hai và xóa phần còn lại.
- [ ] **Reviews (FE):** lỗi tạo hoặc sửa review bị toast hai lần, một từ `onError` toàn cục và một từ `notify.error` trong catch. Thêm `skipGlobalError` hoặc bỏ toast trong catch.
- [ ] **Account:** `ProfileCommandService.UploadAvatarAsync` chưa giới hạn kích thước và chưa resize trên S3. Thêm `RequestSizeLimit`, resize hoặc chuyển WebP. Đổi `_ => _.ExecuteAsync` thành `job => …` và bỏ fallback đồng bộ. Rate limit đăng nhập đang chỉ phân vùng theo identifier, nên ai cũng có thể khóa tài khoản người khác; thêm thành phần IP. Thống nhất thư mục `Configurations/Identity` với `Account`.
- [ ] **Account (FE):** tách `persona-settings.container.tsx` (334 dòng) thành các form view. Xóa `account/index.ts` không ai import.

---

## Đợt 10 · Shared UI, landing và dependency

- [ ] `frontend/src/shared/ui/sidebar.tsx` (693 dòng, port từ shadcn) chỉ dùng khoảng 10 trên 25 export. Trạng thái sidebar còn được lưu ở cả cookie `sidebar_state` lẫn localStorage. Cắt phần không dùng, tách provider, shell và menu, và chỉ giữ một nơi lưu.
- [ ] Đổi tên `features/landing/components/*.tsx` sang `*.view.tsx` và dùng token ngữ nghĩa (ngoại lệ đã ghi trong overlay).
- [ ] Gỡ `framer-motion` và `embla-carousel-react` khỏi `package.json` sau khi xác nhận không còn nơi nào import.

---

## Cần quyết định riêng

| Câu hỏi | Ảnh hưởng | Ai quyết |
| --- | --- | --- |
| Chuyển live session sang SignalR group hay gộp push theo nhịp? | Kiến trúc realtime, cần ADR mới | Backend |
| Bỏ hẳn `RebuildQuizLeaderboardsJob` hay chỉ thu cửa sổ? | Độ tươi của leaderboard sau sự cố Redis | Backend |
| Dùng bộ đếm denormalize cho rating và completions? | Migration, cần cập nhật [ADR 0005](adr/0005-derived-values-and-rebuildable-caches.md) | Backend |
| Có prune các bản `PublishedCopy` không còn tham chiếu không? | Dung lượng DB, lịch sử kết quả | Sản phẩm + Backend |
| Gửi một email digest cho mỗi phụ huynh, bỏ tuần không có hoạt động? | Trải nghiệm phụ huynh, chi phí email | Sản phẩm |
| Có giữ `VITE_ARCADE_PILOT` (Solo) không? | Xóa được khoảng 4 file trùng | Sản phẩm |
| Autosave Studio: debounce dài hơn hay gửi phần thay đổi? | Chi phí request, đổi hợp đồng API | Sản phẩm + Frontend |

## Tiêu chí hoàn tất toàn kế hoạch

- Không còn feature service nào trên 300 dòng và container nào trên 400 dòng, trừ khi có ghi chú lý do trong KB.
- Arcade qua được `check-conventions.sh` mà không cần ngoại lệ.
- Có số liệu trước/sau cho mỗi mục hiệu năng và chi phí đã làm, tổng hợp vào cuối tài liệu này.
- `npm run check`, `dotnet test` và `python3 tools/kb.py check` đều xanh. Các luồng bị chạm đã được cập nhật trong `frontend/VERIFICATION.md`.
