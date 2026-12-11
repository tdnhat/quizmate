# Plan cải tiến kiến trúc QuizMate

Plan được chia thành **3 Phase**, mỗi phase triển khai, review và test riêng. Phase 1 và Phase 2 không phụ thuộc nhau; Phase 3 nên làm sau Phase 2 vì cùng chạm vào luồng validation/contract. Mỗi phase giữ đúng quy ước trong [AGENTS.md](../backend/AGENTS.md), [HTTP endpoint conventions](../kb/architecture/api-endpoints.md) và các rule của `QuizMate.ArchitectureTests`.

## Tổng quan lộ trình

```mermaid
flowchart LR
    P1["Phase 1: Quick Wins (Zero contract break)\n#1 AssignmentTargetType\n#4 Analytics Batching\n#6 ArchitectureTests Guards"]
    P2["Phase 2: Validation & Publish\n#5 Contract EnumValueAttribute\n#3 IQuizPublishValidator + Dry-run Endpoint"]
    P3["Phase 3: Full-stack Live QuizSession\n#2 EF Migration + QuestionGrader\nDecimal Partial Credit + FE 6-Type UI"]
    P2 --> P3
```

---

## Phase 1: Quick Wins — Không đổi API contract, không cần Migration

### 1.1. Gom logic `AssignmentTargetType` về 1 nguồn chân lý (#1)

**Hiện trạng:** Logic lọc theo `AssignmentTargetType` đang bị lặp ở **6 chỗ**: 2 trong [AssignmentRepository.cs](../backend/QuizMate.Infrastructure/Repositories/Assignments/AssignmentRepository.cs#L25-L57) (`GetExamsForStudentQuery`, `CountPendingForStudentAsync`), 3 trong [AssignmentQueryService.cs](../backend/QuizMate.Application/Assignments/Queries/Assignments/AssignmentQueryService.cs#L213-L317) (switch của gradebook, `FilterTargetedToStudent`, `ResolveTargetedStudentIds`), 1 trong [ResultCommandService.cs](../backend/QuizMate.Application/Results/Commands/Results/ResultCommandService.cs#L140-L146) (`IsStudentTargeted`).

**Thay đổi chi tiết:**
1. **Domain ([Assignment.Partial.cs](../backend/QuizMate.Domain/Assignments/Entities/Assignment.Partial.cs)):**
   - Thêm `public bool IsTargetedToStudent(int studentId)`.
   - Thêm `public HashSet<int> ResolveTargetedStudentIds(IEnumerable<int> allActiveStudentIds)`.
   - Thêm `public static HashSet<int>? ResolveExplicitTargetIds(AssignmentTargetType targetType, IEnumerable<int> groupStudentIds, IEnumerable<int> targetStudentIds)` (trả `null` = cả lớp; dùng cho projection của gradebook).
   - Hai method instance chạy in-memory nên **yêu cầu `TargetGroup.GroupMembers` đã được load** (caller dùng `GetWithTargetsAsync` hoặc `Include` tương đương). Ghi chú điều này trong XML doc để tránh N+1 âm thầm qua lazy loading.
2. **Repository ([IAssignmentRepository.cs](../backend/QuizMate.Domain/Assignments/Repositories/IAssignmentRepository.cs) & [AssignmentRepository.cs](../backend/QuizMate.Infrastructure/Repositories/Assignments/AssignmentRepository.cs)):**
   - Tách 1 `private static Expression<Func<Assignment, bool>> IsTargetedToStudent(int studentId)` **trong `AssignmentRepository`** (không đưa lên interface Domain), dùng chung cho:
     - `GetExamsForStudentQuery(int studentId)`
     - `CountPendingForStudentAsync(int studentId, DateTime now, CancellationToken)`
     - `GetActiveTargetedByStudentQuery(int studentId)` mới (thay cặp `GetActiveByStudentQuery` + `FilterTargetedToStudent`).
3. **Callers:**
   - [ResultCommandService.cs](../backend/QuizMate.Application/Results/Commands/Results/ResultCommandService.cs): dùng `assignment.IsTargetedToStudent(userId)`, xóa `IsStudentTargeted`; xác nhận assignment được load qua `GetWithTargetsAsync`.
   - [AssignmentQueryService.cs](../backend/QuizMate.Application/Assignments/Queries/Assignments/AssignmentQueryService.cs): dùng `_assignmentRepo.GetActiveTargetedByStudentQuery(...)`, `assignment.ResolveTargetedStudentIds(...)`, `Assignment.ResolveExplicitTargetIds(...)`; xóa `FilterTargetedToStudent` và `ResolveTargetedStudentIds` private.

---

### 1.2. Xử lý N+1 Queries trong `StudentAnalyticsManager` (#4)

**Hiện trạng:** [StudentAnalyticsManager.cs](../backend/QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs) gọi `FindAsync` từng dòng trong vòng lặp ở `UpdateFromLatestResultAsync` / `UpdateFromSessionAsync`, và bắn 3 query lẻ cho mỗi parent-student link trong `GenerateWeeklyDigestsAsync`.

**Thay đổi chi tiết:**
1. **Repositories:**
   - [IStudentTopicMasteryRepository.cs](../backend/QuizMate.Domain/Analytics/Repositories/IStudentTopicMasteryRepository.cs) & [StudentTopicMasteryRepository.cs](../backend/QuizMate.Infrastructure/Repositories/Analytics/StudentTopicMasteryRepository.cs): thêm `GetForBatchAsync(studentIds, topicIds, ct)` và `GetWeakestByStudentsAsync(studentIds, take, ct)`.
   - [IMistakeEntryRepository.cs](../backend/QuizMate.Domain/Analytics/Repositories/IMistakeEntryRepository.cs) & [MistakeEntryRepository.cs](../backend/QuizMate.Infrastructure/Repositories/Analytics/MistakeEntryRepository.cs): thêm `GetForBatchAsync(studentIds, questionIds, ct)`.
   - `IParentWeeklyDigestRepository` / `ParentWeeklyDigestRepository`: thêm `GetExistingPairsForWeekAsync(weekStart, parentIds, ct)`.
   - `IResultRepository` / `ResultRepository`: thêm `GetByStudentsInPeriodQuery(studentIds, start, end)`.
   - Lọc batch bằng `studentIds.Contains(...) && topicIds.Contains(...)` trả về tập cha của các cặp cần (tích chéo). Đây là chủ đích: caller luôn tra lại theo key đầy đủ in-memory.
2. **[StudentAnalyticsManager.cs](../backend/QuizMate.Application/Analytics/Jobs/StudentAnalyticsManager.cs):**
   - `UpdateFromLatestResultAsync`: chỉ có 1 student, nên chỉ thu thập `topicIds` và `questionIds` → preload 2 batch query → nạp vào `_masteryCache` (key `(StudentId, TopicId, Level)`) & `_mistakeCache` (đánh dấu cả key không tồn tại là `null`) → xử lý in-memory → `SaveChangesAsync` 1 lần.
   - `UpdateFromSessionAsync`: như trên nhưng thu thập thêm `studentIds` từ các participant có `UserId`.
   - `GenerateWeeklyDigestsAsync`: xử lý link theo **chunk (mặc định 500)**; mỗi chunk dùng **3 query cố định** thay vì `3 × N`:
     - `existingPairs` cho tuần.
     - `weekResults` group theo `UserId`.
     - Top 3 topic yếu nhất mỗi student, tính **trong DB** bằng `GroupBy(StudentId).Select(g => g.OrderBy(MasteryScore).Take(3))` (EF Core 8 dịch sang `ROW_NUMBER`), không load toàn bộ mastery vào bộ nhớ.

---

### 1.3. Bổ sung Guards trong `QuizMate.ArchitectureTests` (#6)

Thêm 2 test vào [LayerTests.cs](../backend/QuizMate.ArchitectureTests/LayerTests.cs):
1. `Api_DoesNotDeclareRequestOrResponseDtos()`: cấm public `*Request`/`*Response` trong `QuizMate.Api`.
2. `ApiEndpoints_DeclareExplicitAuthorization()`: mọi HTTP action trong `QuizMate.Api` phải có `[Authorize]` hoặc `[AllowAnonymous]` trên action hoặc controller.

> [!NOTE]
> Code hiện tại đã thỏa cả hai rule (mọi controller đều khai báo authorization, `QuizMate.Api` không có DTO). Hai test này là guard chống thụt lùi và phải xanh ngay khi thêm vào.

**Verification Phase 1** (chạy khi review/merge, theo AGENTS.md):
- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `dotnet test backend/QuizMate.ArchitectureTests/QuizMate.ArchitectureTests.csproj`
- `dotnet test backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj --filter "FullyQualifiedName~AssignmentTests|FullyQualifiedName~AnalyticsTests"`

---

## Phase 2: Request Validation & Unified Pre-Publish Validation

### 2.1. Chuẩn hóa Request Validation ở Contract với `[EnumValue]` (#5)

1. Tạo `backend/QuizMate.Contracts/Common/Validation/EnumValueAttribute.cs` (`public sealed class EnumValueAttribute : ValidationAttribute`):
   - Cho qua `null` **và chuỗi rỗng/whitespace** (nhường bắt buộc cho `[Required]`; giữ hành vi hiện tại của `CognitiveLevel`/`ContentFormat` rỗng → giá trị mặc định ở [QuizCommandService.cs](../backend/QuizMate.Application/Quizzes/Commands/Quizzes/QuizCommandService.cs#L324-L332)).
   - Kiểm tra phân biệt hoa thường bằng `Enum.GetNames(_enumType).Contains(value)`, giống `EnumValues.TryParse`.
   - Cập nhật `Contracts_HoldDataTypesAndSelections` trong [LayerTests.cs](../backend/QuizMate.ArchitectureTests/LayerTests.cs#L49-L58) để cho phép lớp kế thừa `ValidationAttribute`.
2. Áp dụng trên các string-enum Request DTO trong `QuizMate.Contracts` ([SaveQuizDraftRequest.cs](../backend/QuizMate.Contracts/Quizzes/Requests/SaveQuizDraftRequest.cs), `CreateQuestionRequest`, `UpdateQuestionRequest`, `QuestionBankRequests.Difficulty`, v.v.).
3. Với các property là enum có kiểu (`CreateQuizRequest.EducationStage`, `UpdateQuizRequest.EducationStage`, `QuestionBankRequests.QuestionType`/`CognitiveLevel`): `[Required]` trên value type không có tác dụng → thay bằng `[EnumDataType(typeof(...))]` để chặn giá trị số ngoài phạm vi.
4. Giữ `EnumValues.Parse` ở Application làm phòng vệ lớp hai.
5. **Bắt buộc** cập nhật integration test: case `"unknown question type"` trong [QuestionTypeGradingTests.cs](../backend/QuizMate.IntegrationTests/Tests/QuestionTypeGradingTests.cs#L611) đang assert `"A question type must be one of"` → đổi sang assert `ValidationProblemDetails.errors` theo key của property. Rà thêm các test khác assert message enum.

> [!NOTE]
> Khi client gửi string enum không hợp lệ (ví dụ `"QuestionType": "Bogus"`), endpoint sẽ trả về `400 ValidationProblemDetails` (`errors`) từ ModelState thay vì `400 ProblemDetails` từ `BadRequestException`. Status code giữ nguyên; FE cần đọc `errors` thay vì `detail`.

---

### 2.2. Thống nhất `IQuizPublishValidator` + Broken References + Dry-run Endpoint (#3)

**Hiện trạng:** Kiểm tra trước publish đang nằm ở **hai nơi**, logic khác nhau:
- [QuizPublishCommandService.cs](../backend/QuizMate.Application/Quizzes/Commands/QuizPublishing/QuizPublishCommandService.cs#L63-L71): preflight HTTP, gom `GetPublishErrors()` + subject inactive.
- [QuizPublishExecutor.cs](../backend/QuizMate.Application/Quizzes/Publishing/QuizPublishExecutor.cs#L94-L100): chạy trong job, chỉ kiểm subject inactive (phần còn lại do `quiz.Publish` ném).

**Định nghĩa "broken reference":** Vì có FK nên reference không thể trỏ vào dòng đã xóa. Một reference được coi là broken khi:
- `SubjectId`, `CurriculumId`, `GradeId`, `PrimaryTopicId` hoặc `question.TopicId` trỏ tới taxonomy có `IsActive = false`; hoặc
- topic (`PrimaryTopicId`, `question.TopicId`) không thuộc `SubjectId` của quiz.

Trạng thái broken được **tính on-the-fly** mỗi lần validate, không lưu cờ trên quiz. Đây là lựa chọn có chủ đích: taxonomy thay đổi ít, và tránh phải đồng bộ cờ khi admin bật/tắt taxonomy.

**Thay đổi chi tiết:**
1. Mở rộng [QuizPublishError.cs](../backend/QuizMate.Domain/Quizzes/Entities/QuizPublishError.cs) (backward-compatible):
   ```csharp
   public sealed record QuizPublishError(
       int? QuestionIndex,
       string Field,
       string Message,
       int? QuestionId = null,
       bool IsBroken = false);
   ```
   Cập nhật [Question.Partial.cs](../backend/QuizMate.Domain/Quizzes/Entities/Question.Partial.cs#L119-L128) truyền `QuestionId: Id`.
2. Tạo `IQuizPublishValidator : IFeatureService` & `QuizPublishValidator` trong `backend/QuizMate.Application/Quizzes/Publishing/`:
   - Gom **đủ lỗi trong 1 lượt**, thứ tự: lỗi broken reference cấp quiz → lỗi cấp quiz của Domain → lỗi theo câu hỏi (theo `QuestionIndex`). Giữ quy ước hiện tại là lỗi subject inactive đứng đầu.
   - Batch-check taxonomy bằng một số query cố định (không query theo từng câu hỏi), gắn `IsBroken = true` + đúng `QuestionIndex`/`QuestionId`.
   - Gom thêm toàn bộ `quiz.GetPublishErrors()` từ Domain.
3. Gọi `_quizPublishValidator.ValidateAsync(quiz, token)` ở **cả hai nơi**:
   - `QuizPublishCommandService.PublishAsync`: thay khối gom lỗi hiện tại.
   - `QuizPublishExecutor.PublishAsync`: thay khối kiểm subject, chạy trước `quiz.Publish(Now)`.
   - `quiz.Publish` vẫn giữ `GetPublishErrors()` làm invariant của Domain.
4. Cập nhật [ApiExceptionHandler.cs](../backend/QuizMate.Api/Infrastructure/ApiExceptionHandler.cs#L70-L76): extension `errors` thêm `QuestionId` và `IsBroken` (hiện chỉ trả `QuestionIndex`, `Field`, `Message`).
5. Thêm dry-run endpoint **`GET /api/quizzes/{id:int}/publish-validation`** (read-only CQRS Query):
   - Response DTO trong Contracts: `QuizPublishValidationResponse(bool IsValid, bool HasBrokenReferences, IReadOnlyList<QuizPublishErrorResponse> Errors)`, không trả thẳng record của Domain.
   - `ValidateQuizPublishQuery` + Handler → `QuizQueryService.ValidatePublishAsync(id, ct)` (owner/admin only, qua `IQuizPermissionChecker.EnsureCanManage`).
   - Controller ([QuizController.cs](../backend/QuizMate.Api/Controllers/QuizController.cs)): `[HttpGet("{id:int}/publish-validation")]`, `[Authorize]`.
   - Cập nhật `kb/api/overlay.json` và `kb/api/changes.md` theo [HTTP endpoint conventions](../kb/architecture/api-endpoints.md).
   - Cập nhật FE type `QuizPublishError` trong [quiz.ts](../frontend/src/types/quiz.ts#L133) và API client của quiz.

**Verification Phase 2** (chạy khi review/merge):
- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `dotnet test backend/QuizMate.ArchitectureTests/QuizMate.ArchitectureTests.csproj`
- `dotnet test backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj --filter "FullyQualifiedName~QuizTests|FullyQualifiedName~QuestionBankTests|FullyQualifiedName~QuestionTypeGradingTests"`

---

## Phase 3: Full-stack Live `QuizSession` hỗ trợ 6 `QuestionType` + Decimal Partial Credit (#2)

### Quyết định cần chốt trước khi code
- **Time limit:** dùng `Question.TimeLimitSeconds` (fallback về `AnswerTimeLimitSeconds` khi `null`) làm nguồn duy nhất cho cả FE countdown và công thức time bonus. Không để FE hiển thị một limit còn server tính bonus theo limit khác.
- **Time bonus với partial credit:** chỉ cộng `timeBonus` khi `outcome.IsCorrect == true`; câu đúng một phần nhận `EarnedPoints` nhưng không có bonus. Đây là quyết định sản phẩm, cần xác nhận.
- **Thống kê lựa chọn trong report:** xem mục 3.2.4.

### 3.1. Domain & EF Migration
1. [QuizSessionAnswer.cs](../backend/QuizMate.Domain/QuizSessions/Entities/QuizSessionAnswer.cs), đặt tên **thống nhất với [ResultAnswer.cs](../backend/QuizMate.Domain/Results/Entities/ResultAnswer.cs)**:
   - `AnswerId` → `int?`, `Answer` → `Answer?`.
   - Thêm `string SubmittedPayload` (`jsonb`, mặc định `"{}"`).
   - Đổi `PointsEarned` (`int`) → `EarnedPoints` (`decimal`, `numeric(8,2)`, như `ResultAnswer`).
2. [QuizSessionParticipant.cs](../backend/QuizMate.Domain/QuizSessions/Entities/QuizSessionParticipant.cs) & [QuizSessionParticipant.Partial.cs](../backend/QuizMate.Domain/QuizSessions/Entities/QuizSessionParticipant.Partial.cs):
   - `Score` → `decimal` (`Answers.Sum(a => a.EarnedPoints)`).
   - `AnswerQuestion` nhận `SubmittedAnswerInput`, gọi `QuestionGrader.Grade(question, input)`, giữ nguyên `outcome.EarnedPoints` và áp dụng quy tắc time bonus đã chốt ở trên.
3. `QuestionGrader`, `SubmittedAnswerInput` và các grader đang nằm ở `QuizMate.Domain.Results.Grading`. Vì giờ cả `Result` và `QuizSession` đều dùng, chuyển sang namespace trung lập `QuizMate.Domain.Quizzes.Grading` (giữ `internal`).
4. [QuizSessionAnswerConfiguration.cs](../backend/QuizMate.Infrastructure/Data/Configurations/QuizSessions/QuizSessionAnswerConfiguration.cs): cấu hình `EarnedPoints` precision `(8, 2)`, `SubmittedPayload` (`jsonb`), FK `(AnswerId, QuestionId)` `.IsRequired(false)` + tạo EF migration `SupportMultiTypeLiveSessionAnswers` theo [EF migration skill](../skills/quizmate-ef-migration/SKILL.md). Migration đổi tên cột `PointsEarned` → `EarnedPoints` bằng `RenameColumn` (không drop/add) rồi `AlterColumn` sang `numeric(8,2)`; dữ liệu cũ được giữ nguyên.

### 3.2. Contracts, Application & SignalR
1. [SubmitQuizSessionAnswerRequest.cs](../backend/QuizMate.Contracts/QuizSessions/Requests/SubmitQuizSessionAnswerRequest.cs): `int? AnswerId` (backward-compatible) + `SelectedAnswerIds`, `TextAnswer`, `MatchingPairs`, `OrderedAnswerIds`.
2. [SubmitQuizSessionAnswerResponse.cs](../backend/QuizMate.Contracts/QuizSessions/Responses/SubmitQuizSessionAnswerResponse.cs) & các response/SignalR payload liên quan ([QuizSessionRealtimePusher.cs](../backend/QuizMate.Application/QuizSessions/Realtime/QuizSessionRealtimePusher.cs): `Score`, `LastPoints`): đổi `Points`, `BasePoints`, `TimeBonus`, `NewScore`, `Score`, `LastPoints` sang `decimal`. Giữ nguyên tên field trên wire.
3. [LiveQuestionMapper.cs](../backend/QuizMate.Application/QuizSessions/Mappers/LiveQuestionMapper.cs) & `LiveQuestionResponse`: thêm `ContentFormat`, `AudioUrl`, `TimeLimitSeconds` (giá trị hiệu lực sau fallback), `MatchOptions`; ẩn `Answers` với `FillInTheBlank` (vì `Answer.Text` là đáp án chấp nhận) và shuffle cho `Ordering`/`Matching`.
4. [SessionParticipantCommandService.cs](../backend/QuizMate.Application/QuizSessions/Commands/SessionParticipants/SessionParticipantCommandService.cs) & [QuizSessionReportQueryService.cs](../backend/QuizMate.Application/QuizSessions/Queries/QuizSessionReports/QuizSessionReportQueryService.cs):
   - Map request sang `SubmittedAnswerInput`.
   - Thống kê lựa chọn hiện group theo `AnswerId`. Với `MultipleChoice` thì `AnswerId` là `null`, nên chỉ "bỏ qua khi `!AnswerId.HasValue`" sẽ làm số lượt chọn bằng 0 **mà không báo lỗi**. Cách xử lý:
     - `SingleChoice`/`TrueFalse`: giữ group theo `AnswerId`.
     - `MultipleChoice`: đọc `SelectedAnswerIds` từ `SubmittedPayload`, đếm mỗi answer được chọn.
     - `FillInTheBlank`/`Matching`/`Ordering`: không có thống kê theo đáp án; report chỉ hiển thị tỉ lệ đúng/sai và điểm trung bình. Response cần cho FE biết câu nào không có thống kê lựa chọn.

### 3.3. Frontend Live Session UI
1. Đồng bộ types trong [sessionApi.ts](../frontend/src/features/quizzes/api/sessionApi.ts) & [quizSessionHub.ts](../frontend/src/services/signalr/hubs/quizSessionHub.ts).
2. Participant UI ([QuestionDisplay.tsx](../frontend/src/features/quizzes/components/quiz-session/QuestionDisplay.tsx) & `participants/`): renderer theo `questionType` cho đủ 6 loại (`SingleChoice`/`TrueFalse`, `MultipleChoice`, `FillInTheBlank`, `Matching`, `Ordering`), countdown theo `TimeLimitSeconds` của câu, hiển thị điểm thập phân gọn (bỏ `.00`).
3. Host UI ([HostQuizContainer.tsx](../frontend/src/features/quizzes/components/quiz-session/HostQuizContainer.tsx) & [SessionSummarize.tsx](../frontend/src/features/quizzes/components/quiz-session/SessionSummarize.tsx)): hiển thị câu hỏi không lộ đáp án `FillInTheBlank`, hỗ trợ điểm `decimal` trên leaderboard, ẩn biểu đồ lựa chọn cho các loại không có thống kê.

**Verification Phase 3** (chạy khi review/merge):
- `./skills/quizmate-backend-change/scripts/check-conventions.sh`
- `dotnet test backend/QuizMate.ArchitectureTests/QuizMate.ArchitectureTests.csproj`
- `dotnet test backend/QuizMate.IntegrationTests/QuizMate.IntegrationTests.csproj --filter "FullyQualifiedName~QuizSessionTests|FullyQualifiedName~AnalyticsTests"`
- `npm run build` trong `frontend/`
