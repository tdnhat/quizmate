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
- [ ] Còn lại, chuyển sang đợt 4: xóa hoặc sửa bank item không dọn ảnh cũ, nên ảnh có thể bị mồ côi (an toàn, chỉ tốn dung lượng). Gộp vào job quét ảnh mồ côi.

**Đạt khi** test xóa quiz có ảnh dùng chung với bank item vẫn giữ ảnh, và job dọn ảnh không còn scan toàn bảng.

**Lưu ý migration.** EF coi `ix_result_pending_analytics` `(UserId, Id)` là index phủ khóa ngoại `UserId`, dù đó là partial index (`WHERE NOT analytics_processed`), nên migration sinh tự động đã đề xuất xóa `IX_result_UserId`. `ResultConfiguration` giờ khai báo index này tường minh để giữ lại. Khi sinh migration, luôn đọc lại các `DropIndex` mà EF tự thêm.

---

## Đợt 2 · Quiz sessions (live)

### Backend

- [ ] `QuizMate.Application/QuizSessions/Realtime/QuizSessionRealtimePusher.cs:SendAsync`/`GetSessionOwnerKeysAsync`: mỗi lần push, kể cả cập nhật điểm sau từng câu trả lời, đều query danh sách người tham gia rồi `SUNION` Redis. Tải vì vậy tăng theo O(N²) mỗi câu. Chuyển sang SignalR group cho mỗi session (thêm vào group khi join, rời group khi leave/disconnect), hoặc gộp cập nhật điểm theo nhịp ngắn.
- [ ] `QuizSessionRepository.FindLiveAsync`, dùng trong `SessionParticipantCommandService.SubmitAnswerAsync`, nạp và track toàn bộ publication cho mỗi câu trả lời. Chỉ nạp câu hỏi hiện tại.
- [ ] `QuizSessionQueryService.GetAnswerKeyAsync` chứa quy tắc đáp án theo loại câu hỏi. Chuyển quy tắc này vào `Question` trong Domain và đọc bằng projection không track.
- [ ] `QuizSessionReportQueryService.ReadSelectedAnswerIds` tự parse lại định dạng JSON của bộ chấm. Dùng lại logic trong `QuizMate.Domain/Quizzes/Grading` và chuyển các phép tổng hợp vào repository.
- [ ] Thống nhất fallback khi Hangfire tắt: `QuizSessionCommandService` dùng `_backgroundJobManager?.Enqueue` nên bỏ qua analytics mà không báo gì, còn publish và dọn ảnh thì chạy inline.
- [ ] Thêm index cho `CompleteAbandonedAsync` (`Status`, `CreatedAt`/`StartedAt`). Giới hạn `ListHostedAsync`.
- [ ] `WebSocketHub.OnDisconnectedAsync` gọi DB cho mọi kết nối bị ngắt. Chỉ gọi khi kết nối có trong một session. Chuyển `Hubs/QuizSessionTest.html` ra khỏi project production.

### Frontend

- [ ] `frontend/src/features/quiz-sessions/containers/host-session.container.tsx` (617 dòng) có 13 `useState` giữ server state và 10 lời gọi API trực tiếp, trong khi `useSessionDetails`/`useCreateSessionMutation` có sẵn nhưng không dùng. Tách thành `useHostRealtime` (reducer cho các message realtime), view lobby (QR, người tham gia), view câu hỏi và dialog kết thúc. Server state đi qua Query và `setQueryData`.
- [ ] `initSession` gọi `quizzesApi.getById` lấy cả quiz chỉ để đọc `questions.length`. Đưa số câu vào DTO chi tiết session. Thay polling `setInterval` 5 giây bằng `refetchInterval` của Query.
- [ ] `participate-session.container.tsx` (503 dòng) dùng cùng mẫu đó. Dùng chung `useLiveSessionReducer` với host. Suy ra `finalResults` thay vì chép qua effect. Khi reconnect, đồng bộ lại câu hỏi hiện tại *(cần xác minh)*.
- [ ] Sửa `kb/frontend/areas/quiz-sessions.md`: trang này ghi "no views/ folder" nhưng thư mục đó đã có.

**Đạt khi** test tải cho thấy số query và số lệnh Redis mỗi câu trả lời không tăng theo N. Host và participate chạy lại đúng các luồng trong `frontend/VERIFICATION.md`, kể cả khi mất kết nối rồi nối lại.

---

## Đợt 3 · Results + Leaderboards

### Backend

- [ ] `ResultQueryService.ListMineAsync`/`ListAllAsync` dùng `ResultResponse.GetSelection`, nên mỗi dòng mang theo toàn bộ `QuizResponse` cùng mọi câu trả lời, tối đa 100 dòng mỗi trang. Tạo `ResultSummaryResponse` cho danh sách và cập nhật caller FE (`python3 tools/kb.py show <operationId>`).
- [ ] `ListAllAsync` dùng `ToLower().Contains`, làm hỏng translator ILIKE. Bỏ `ToLower`.
- [ ] Thêm index `(user_id, attempted_at)` và `attempted_at` cho `results`. Thêm partial index `WHERE NOT analytics_processed` nếu đợt 5 cần.
- [ ] `QueryableExtensions.ToPagingResultAsync` chạy COUNT rồi mới fetch. Đánh giá thêm tùy chọn giới hạn count hoặc keyset cho danh sách admin *(cần xác minh)*.
- [ ] `RebuildQuizLeaderboardsJob` chạy mỗi giờ (`0 * * * *`) với cửa sổ 24 giờ, nên một quiz có thể bị rebuild khoảng 24 lần. Trong khi đó `UpdateQuizLeaderboardJob` đã cập nhật tăng dần. Thu cửa sổ về khoảng từ lần chạy trước, hoặc bỏ job.
- [ ] `RedisLeaderboardStore`: `ZADD`+`EXPIRE` và `ZRANGE`+`EXPIRE` đang là các round-trip riêng. Gộp bằng batch hoặc Lua. Mục tiêu là một job chỉ còn 1–2 round-trip.
- [ ] `QuizLeaderboardQueryService.GetAsync` kích hoạt rebuild (một thao tác ghi) và chờ `Task.Delay` tới khoảng 500 ms. Chuyển việc populate ra khỏi query path, hoặc trả kết quả rỗng và enqueue rebuild.

### Frontend

- [ ] `frontend/src/features/quizzes/containers/take-quiz.container.tsx` (620 dòng) có `setInterval` cập nhật `elapsedSeconds` mỗi giây, làm re-render toàn bài làm. Tách `<AttemptTimer>`. Tách `RetryContainer`, `SoloContainer`, `SoloPilot` và `useSubmitAttempt` thành file riêng.
- [ ] Bỏ hai `submitAttempt().catch(() => {})`: cho `submitAttempt` trả về kết quả thay vì ném lỗi.
- [ ] `useQuizLeaderboard` re-subscribe khi reconnect nhưng không refetch. Invalidate key leaderboard sau khi subscribe lại. Thêm test cho hook này vì leaderboards chưa có test nào.

**Đạt khi** payload trang `/results` 100 dòng giảm rõ rệt (ghi số KB), job leaderboard mỗi giờ chỉ xử lý quiz có thay đổi, và trang làm bài không còn re-render toàn cây mỗi giây.

---

## Đợt 4 · Quizzes + Quiz Studio

### Backend

- [ ] `QuizMate.Application/Quizzes/Commands/Quizzes/QuizCommandService.cs` (414 dòng) lặp phần dựng `QuizDetails` 3 lần và `ToDraft` 3 lần. Tách `QuizDraftMapper`, và tách archive/reactivate/visibility thành service vòng đời riêng.
- [ ] `QuizPublishCommandService.PublishAsync` → `QuizPublishExecutor.PublishAsync` nạp cây câu hỏi hai lần và gọi `EnsurePublishableAsync` hai lần mỗi lần publish inline.
- [ ] `Quiz.Publish` clone toàn bộ quiz mỗi lần publish. Bỏ qua khi `ComparePublication` không thấy thay đổi. Cần quyết định riêng job dọn các bản `PublishedCopy` không còn tham chiếu.
- [ ] `QuizQueryExtensions.ApplySort` ("rating", "completions") dùng subquery `AVG`/`COUNT` cho từng dòng, và search dùng `ILIKE '%x%'`. Đề xuất bộ đếm denormalize, index `pg_trgm` và index `(is_public, status, created_at)` *(cần xác minh bằng EXPLAIN trên dữ liệu thật)*.
- [ ] Ảnh: thêm rate-limit policy cho upload thumbnail và ảnh câu hỏi, giới hạn kích thước ở `CloudinaryService`, thêm job quét ảnh mồ côi chưa gắn vào quiz, xóa các member không dùng của `IImageStorage`.
- [ ] `QuizAiService.GenerateQuizAsync` bỏ cả phản hồi AI đã trả tiền chỉ vì lệch một câu hoặc một câu không đạt `IsUsable`. Giữ lại phần hợp lệ và báo thiếu. Thêm giới hạn đồng thời. Chuyển `BaseAddress`/`Timeout` sang `AddHttpClient`, `sealed`, đổi tên lambda `q`/`a`/`s`/`t`.

### Frontend

- [ ] `frontend/src/features/quiz-studio/containers/quiz-studio.container.tsx` (1157 dòng). Tách theo các đường nối có sẵn: `useDraftAutosave`, `usePublishFlow`, `useDraftManagement`, view panel settings và khối dialog.
- [ ] Container này dùng `useWatch({control})` cho cả form, rồi `JSON.stringify(getValues())` + `validateForPublish` ở mỗi lần render, nên mỗi phím gõ đều re-render cả cây. Chuyển sang `usePublishChecklist` có memo và subscribe hẹp.
- [ ] `draftVersion`, `quizStatus`, `hasUnpublishedChanges`, `hasPublishedVersion` và `quizId` đang được chép từ `draftQuery.data` vào `useState`, và `quizStudioApi.getDraft` bị gọi trực tiếp 3 lần. Ghi kết quả save và publish bằng `setQueryData(quizStudioKeys.draft(id))` rồi suy ra các cờ từ đó.
- [ ] `useSaveDraftMutation`: mỗi lần autosave 900 ms gửi toàn bộ draft và invalidate Library cùng `quizzesKeys.lists()`. Với autosave, bỏ invalidate chéo tính năng và chỉ làm khi rời trang hoặc lưu tay. Cân nhắc debounce dài hơn hoặc gửi phần thay đổi (đây là việc cần quyết định riêng trong [kế hoạch UX](ux-completion-plan.md)).
- [ ] `question-editor.container.tsx` (577 dòng): tách editor theo loại câu hỏi (choice, matching, ordering, fill-blank) và `AdvancedOptions`, bọc `memo` theo index.
- [ ] Đưa copy cứng ('Manage quizzes', 'Save the draft first.', 'Confirm publish', Beginner/Intermediate/Advanced…) vào `messages.const.ts`.
- [ ] `quiz-detail.container.tsx` gọi thẳng `libraryApi` bằng `useQuery`/`useMutation` inline. Export `useSavedStatus`/`useToggleSaved` từ Library. Chuyển `quizzes/models/admin.ts` vào `request/response`.
- [ ] Quyết định giữ hay bỏ `VITE_ARCADE_PILOT`. Các board Solo cũ trong `features/quizzes` trùng với `features/arcade`.

**Đạt khi** gõ trong Studio không còn re-render toàn container (kiểm bằng React Profiler), autosave không làm refetch Library, và luồng publish, xung đột 409 cùng Undo vẫn qua test hiện có.

---

## Đợt 5 · Analytics + Family (digest và email)

### Backend

- [ ] `QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs:GenerateWeeklyDigestsAsync` nạp mọi liên kết không giới hạn, lưu tất cả trong một `SaveChangesAsync`, rồi lên lịch mỗi digest một job trễ `i` giây. Khi retry, toàn bộ tuần bị lên lịch lại. Xử lý theo lô, enqueue theo lô, và khi retry chỉ lên lịch các digest chưa có dòng outbound.
- [ ] Không gửi digest cho tuần không có hoạt động. Gộp thành một email cho mỗi phụ huynh, không gửi riêng cho mỗi con (cần xác nhận sản phẩm).
- [ ] Thêm index `ix_outbound_emails_template_key` (`OutboundEmailConfiguration`).
- [ ] Phép tổng hợp số giây học, số quiz và tỷ lệ đạt bị chép ở cả `AnalyticsQueryService.GetChildDashboardAsync` lẫn bước sinh digest. Gom về một nơi, trong Domain hoặc repository.
- [ ] `AnalyticsCommandService` (397 dòng): tách smart practice và remedial assignment. `CreateRemedialAssignmentAsync` không tự dựng `Assignment` mà dùng lại đường tạo của Assignments. Dùng chung một builder "quiz từ bank".
- [ ] Chuyển ánh xạ `ResultSource` → trọng số và phép tính tuần của digest vào Domain.
- [ ] `BuildSkillMapAsync` chạy tới 4 `AnyAsync`. Thêm index `(user_id)` cho người tham gia session.
- [ ] Family: `FamilyCommandService` (353 dòng). Tách `ManagedChildCommandService`. Thêm rate limit cho email nâng cấp tài khoản con, chấp nhận lời mời và join bằng mã. Xóa `SendManagedChildUpgradeEmailJob` (không ai enqueue, và nếu dùng sẽ lưu token thô trong Hangfire).

### Frontend

- [ ] `family.queries.ts:useLinks` poll 30 giây dù `AccessChanged` đã được push qua `app/use-account-updates.ts`. Chỉ poll khi realtime chưa kết nối.
- [ ] `analytics.queries.ts:useLearning`: key `mistakes` chứa cờ `hasPendingAnalytics`, nên khi cờ đổi sẽ fetch dưới key mới. Bỏ cờ này khỏi key.
- [ ] Chuyển `models/family.ts` và `models/analytics.ts` sang `request/response/view`.

**Đạt khi** test digest với hơn 500 liên kết chạy theo lô, retry không gửi trùng, và tuần không có hoạt động thì không tạo email.

---

## Đợt 6 · Classrooms + Assignments (sau PR UX 2–3)

### Backend

- [ ] `ClassroomCommandService` (375 dòng): tách `ClassroomMemberCommandService` và `ClassroomGroupCommandService`.
- [ ] Điều kiện "thành viên đang hoạt động" lặp 3 lần trong `AssignmentRepository`, và projection danh sách học sinh lặp ở heatmap, submissions và gradebook. Gom vào `IClassroomMemberRepository`.
- [ ] `AssignmentQueryService` (374 dòng): `GetSubmissionsAsync` và `GetClassroomGradebookAsync` chép logic best attempt, late và status, và cách phá hòa đã lệch nhau (chỉ submissions có `ThenByDescending(Score)`). Gom về một helper trong Domain, và dùng enum thay chuỗi "Late"/"NotStarted".
- [ ] Gradebook đang nạp mọi kết quả rồi group trong bộ nhớ. Chuyển sang tổng hợp bằng SQL.
- [ ] `ClassroomPermissionChecker.EnsureCanAccessAsync` nạp `Classroom` có track rồi query lại. Thêm biến thể chỉ kiểm tra tồn tại cho đường đọc. `GetTakeQuizAsync` cũng nạp rồi project lại.
- [ ] `AssignmentRealtimePusher`: đổi lambda `a`/`m`, bỏ query `TeacherId` lặp lại.

### Frontend

- [ ] `use-upcoming-assignments.ts` lặp mọi trang với `pageSize: 100` chỉ để hiện hạn gần nhất trên `/home`, kèm `refetchOnWindowFocus: 'always'`. Thêm filter hoặc sort "upcoming" ở server và chỉ lấy trang 1.
- [ ] `assignmentKeys.take` trả về `['assignment-take', …]`, nằm ngoài `all`. Đưa vào trong `all` và bỏ key viết tay trong `app/use-account-updates.ts`. Thu hẹp invalidate khi nhận `AssignmentsChanged`.
- [ ] `assignment-take.container.tsx` gọi thẳng `assignmentsApi.detail`. Chuyển sang hook. Chuyển `models/assignments.ts` và `models/classrooms.ts` sang `request/response/view`.

**Đạt khi** submissions và gradebook trả cùng kết quả trên cùng dữ liệu (thêm test đối chiếu), và `/home` chỉ gửi một request cho phần bài tập sắp đến hạn.

---

## Đợt 7 · Question bank

- [ ] **BE:** `QuestionBankQueryService.ListAsync` hiểu scope bỏ trống là "mine", còn `QuestionBankCommandService.ApplyScopeFilter` hiểu là "all". Điều kiện truy cập còn lặp ở 4 nơi. Gom scope và quyền truy cập vào `IQuestionBankRepository` với một enum. Viết test cho hành vi hiện tại trước khi chọn một ngữ nghĩa.
- [ ] **BE:** `GenerateQuizFromMatrixAsync` nạp mọi ID khớp rồi shuffle trong bộ nhớ. `AnalyticsCommandService.PickPublicBankItemIdsAsync` cũng làm vậy. Lấy mẫu ngẫu nhiên có `LIMIT n` trong repository. Tách service sinh đề khỏi `QuestionBankCommandService` (374 dòng).
- [ ] **BE:** search `Text.Contains` cần index trigram (gộp với đợt 4).
- [ ] **FE:** chuyển `models/item.mapper.ts`, `rules.ts`, `list-filter.ts` sang `mappers/` và `utils/`. Bỏ `staleTime: 0` và thu hẹp `refresh`.

---

## Đợt 8 · Arcade

- [ ] **BE:** đưa `Application/Arcade/**`, `ArcadeController`, các configuration và `ArcadeSessionRepository` về house style. Bỏ primary constructor, dùng block-scoped namespace, đặt tên field `_<name>Repo`, dùng `cancellationToken` ở cuối (controller đang để đầu tiên), bỏ lambda một chữ cái, đổi `Catalogue` thành `CatalogueAsync`. Làm thành PR "chỉ đổi cấu trúc".
- [ ] **BE:** `HistoryAsync` tự kiểm tra paging. Dùng `PagingRequest` + `ToPagingResultAsync`. Đổi tên `ArcadeRead` và chuyển quy tắc hiển thị topic về `ITopicRepository`. Tạo repository riêng thay cho `IRepository<ArcadeChallenge>`.
- [ ] **BE:** `StartAsync` nạp mọi revision đã duyệt. Chỉ query revision mới nhất. `Catalogue` chạy subquery cho mọi topic ở mỗi lần gọi; thêm cache.
- [ ] **BE:** bổ sung test cho import, quyền admin, review mode và phân trang lịch sử. Hiện `ArcadeApiTests` chỉ có 1 test.
- [ ] **FE:** chuyển phần prototype (`catalogue.view.tsx`, `practice.view.tsx`, `challenge-board.view.tsx`, `utils/practice.ts`, `fixtures/topics.ts`) vào `pages/prototype/`. Thêm `index.ts`. Thu hẹp invalidate sau mutation.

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
