# Glossary

One word per idea, the same in code, docs, UI copy and talk. A new term goes here before it goes in code. When two words could name the same thing, the one here wins and the other goes under [Words to avoid](#words-to-avoid).

Backend details live in the [KB](kb/backend/digest.md) (`python3 tools/kb.py search <words>`); this page only fixes the words.

## People and access

| Term | Meaning |
|---|---|
| **User** | A registered account (`AppUser`, `AspNetUsers`). A user may hold several roles. |
| **Role** | What a user may do across the app: `User`, `Student`, `Teacher`, `Parent`, or `Admin` (`RoleNames`). Read the main one with `ResolvePrimaryRole()`, never `FirstOrDefault()`. |
| **Admin** | A user with the `Admin` role: manages curriculum taxonomy, sees every result, reads private quizzes. |
| **Current user** | Whoever made the request, read from token claims without a DB call (`ICurrentUser`, `HttpCurrentUser`). |
| **Anonymous caller** | A request without any token (`[AllowAnonymous]` routes). Not a guest: a guest holds a guest token. |
| **Owner** | The user who created a quiz (`Quiz.OwnerId`, `Quiz.Owner`, `IsOwnedBy`; `owner` in quiz responses). |
| **Author** | The user who wrote a review (`QuizReview.AuthorId`, `IsAuthoredBy`). Only reviews have authors; quizzes have owners. |
| **Guest** | Someone without an account who joins one quiz session by name. A guest exists only inside that session (`GuestId`, `GuestName`). |
| **Guest token** | A JWT scoped to one quiz session, handed out by `POST {id}/guest-tokens` (`GuestSessionId` claim, `AuthPolicies.GuestSessionScheme`). |
| **Access token** | The JWT a user or guest sends; on the hub only, also as `?access_token=`. |
| **Security stamp** | Identity's per-user stamp; rotating it (password change, role change) revokes every older token (`IUserSecurityStampCache`). |
| **Rate limit** | A cap on repeated calls (`RateLimitPolicy`: `LoginFailure`, `AiChatMessage`, `ImageUpload`, `CodeRedemption`, `ChildUpgradeEmail`); over it the API answers `429`. |

## Quizzes and authoring

| Term | Meaning |
|---|---|
| **Quiz** | A set of questions someone can play, solo or in a quiz session (`Quiz`). |
| **Question** | One thing to answer in a quiz, with its answers (`Question`). Has a question type. |
| **Question type** | How a question is answered: `SingleChoice`, `MultipleChoice`, `TrueFalse`, `FillInTheBlank`, `Matching`, or `Ordering` (`QuestionType`). Type-specific rules live in question type strategies. |
| **Answer** | One of a question's choices, right or wrong (`Answer`, `IsCorrect`). Not what a participant picked: that is a *submitted answer*. |
| **Explanation** | Why an answer is right or wrong, shown after answering, never in player-facing reads. |
| **Slug** | A URL-safe key derived from a grade, subject, or topic name. Quiz URLs use the quiz ID. |
| **Tag** | A free word on a quiz for search (`Quiz.Tags`). Not a category. |
| **Difficulty** | How hard a quiz is: `Beginner`, `Intermediate`, `Advanced` (`QuizDifficulty`). |
| **Passing score** | The percentage a solo result needs to count as passed (`Quiz.PassingScore`, 0–100). |
| **Visibility** | Whether anyone may find a quiz (`IsPublic`, `PATCH {id}/visibility`). A private quiz answers `404` to everyone but its owner and admins. |
| **Thumbnail** | A quiz's cover image (`thumbnails`). |
| **Question image** | An image inside a question (`question-images`). |
| **Review** | A user's rating and comment on a quiz they completed and do not own (`QuizReview`). One per user per quiz. |
| **Saved quiz** | A quiz a user bookmarked (`SavedQuiz`, `api/saved-quizzes`). Not a draft. |
| **Duplicate** | Copy a quiz into a new quiz owned by the caller (`Quiz.Duplicate`, `POST {id}/duplicate`). Not a published copy. |
| **AI conversation** | A persisted multi-turn chat thread owned by one user (`AiConversation`, `api/ai-conversations`), running in `StudioCopilot` or `StudyTutor` mode (`AiConversationMode`). |
| **AI proposal** | Structured question additions or replacements emitted by `StudioCopilot` inside an assistant message (`AiProposalPayload`, `ProposalStatus`: `None`, `Pending`, `Applied`, `Dismissed`). |
| **Studio Copilot** | AI chat mode for quiz owners and admins that reads curriculum and draft context and emits validated proposals for preview and explicit apply into an authoring draft (`AiConversationMode.StudioCopilot`). |
| **Study Tutor** | AI chat mode for learners linked to a topic, released result, or mistake entry (`AiConversationMode.StudyTutor`). Unreleased exam answers are blocked before prompt assembly. |

## Draft and publish

See [Draft/Publish pattern](kb/shared/patterns/draft-publish.md).

| Term | Meaning |
|---|---|
| **Authoring quiz** | The quiz row its owner edits. `QuizRepository.GetQuery()` excludes published copies from authoring and library lists. |
| **Draft** | The editable content of an authoring quiz (`SaveDraft`, `PUT {id}/draft`, `QuestionDraft`, `AnswerDraft`). Also the status of a quiz never published (`QuizStatus.Draft`). |
| **Unpublished changes** | Content differences between a saved draft and its latest publication (`HasUnpublishedChanges`). The flag is false before first publication and when the content matches. |
| **Draft version** | The row version an edit or publish was based on (`Version`, `xmin`, `expectedDraftVersion`); a stale one answers `409`. |
| **Publish** | Publish the draft (`POST {id}/publish`). Create a copy on first publication or content changes. Reuse the current copy otherwise. See [inline and queued publishing](kb/shared/patterns/draft-publish.md). |
| **Publish error** | One reason a draft cannot be published yet (`QuizPublishError`); all of them come back at once (`QuizPublishValidationException`). |
| **Publish tracking** | The progress record of one publish: `InProgress`, `Succeeded`, `Failed` (`QuizPublishTracking`, `QuizPublishStatus`, `GET {quizId}/status`). |
| **Published copy** | The frozen quiz row a publish creates (`QuizStatus.PublishedCopy`, `OriginalQuizId`). Never edited, never listed. The authoring quiz points to its latest one (`PublishedId`, navigation `PublishedCopy`). Not a *published quiz*: that is an authoring quiz with status `Published`. |
| **Publication** | The published copy one quiz session or result was played on (`QuizSession.Publication`, `Result.Publication`). Same row kind as a published copy; the word only marks it as pinned. |
| **Pin** | Keep a session, assignment or result tied to its published copy (`PublishedId`) across later publications. `QuizId` identifies the authoring quiz. |
| **Archive** | Take a quiz out of play without deleting it (`QuizStatus.Archived`, `POST {id}/archive`); **reactivate** undoes it. |

## Live quiz sessions

| Term | Meaning |
|---|---|
| **Quiz session** | One live, hosted play of a quiz, from creation to its end (`QuizSession`, `api/quiz-sessions`). *Session* alone means this. |
| **Host** | The user who created and runs a quiz session (`HostId`, `IsHost`). The host is not a participant and is left out of scores and reports. |
| **Participant** | A user or guest who joined a quiz session (`QuizSessionParticipant`). Not *player*. |
| **Guest participant** | A participant without an account (`IsGuest`, `JoinAsGuest`). |
| **Display name** | What everyone sees for a participant: the user name or the guest name (`DisplayName`). |
| **Join code** | The short code people type to find a quiz session (`JoinCode`, `by-join-code/{joinCode}`). Not *PIN*, *room code* or *session code*. |
| **Join** | Enter a quiz session as a participant (`POST {id}/join`, `Join`). Needs a live connection. |
| **Rejoin** | Join again after leaving; the same participant comes back with its score (`Rejoin`). |
| **Leave** | Stop taking part; the participant stays in results but is no longer active (`Leave`, `IsActive`, `LeftAt`). |
| **Session status** | Where a quiz session is in its life: `Waiting` → `Active` → `Completed` (`QuizSessionStatus`). Stored. |
| **Live state** | What clients show for a quiz session, finer than its status: `Active`, `BetweenQuestions`, `ShowingResults`, `Ended` (`LiveSessionState`). Sent, never stored. |
| **Start** | The host opens the first question (`Start`, `POST {id}/start`). |
| **Current question** | The question being played (`CurrentQuestionIndex`, -1 before start). |
| **Advance** | The host moves to the next question, or to the end after the last (`AdvanceQuestion`, `POST {id}/advance-question`). |
| **Live question** | A question as participants see it during play: no correctness, no fill-in-the-blank answers, ordering items and match options shuffled per session (`LiveQuestionResponse`, `LiveQuestionMapper`). |
| **Submitted answer** | What a participant answered to a question, in the shape its type takes (`SubmittedPayload`), graded by the question type's grader (`QuizSessionAnswer`, `POST {id}/answers`). One per participant per question. |
| **Answer time limit** | Seconds a participant has to answer: the question's `TimeLimitSeconds`, else `AnswerTimeLimitSeconds` (`QuizSessionParticipant.GetAnswerTimeLimitSeconds`). |
| **Time bonus** | Extra points for answering fast; only a fully correct answer earns one. |
| **Points** | What one submitted answer earned, partial credit and time bonus included (`EarnedPoints`, two decimals). |
| **Score** | The sum of a participant's points (`Score`). For solo play, see *result*. |
| **Standings** | Participants ranked by score inside one quiz session, sent when it ends. Not a *leaderboard*. |
| **End** | The host stops a quiz session early; refuses one already completed (`End`, `POST {id}/end`). |
| **Close** | Complete a quiz session; safe to repeat (`Close`, `POST {id}/close`). |
| **Session results** | Final standings and each participant's answers (`GET {id}/results`, `IQuizSessionResultsProvider`). |
| **Session report** | The host's per-question breakdown after a session (`GET {id}/report`, `QuizSessionReportResponse`). |
| **Abandoned session** | A quiz session nobody finished, cleaned up by a recurring job (`CleanAbandonedQuizSessionsJob`, `QuizSessionLifetime`). |

## Solo play and results

| Term | Meaning |
|---|---|
| **Take** | Play a quiz alone, outside any quiz session (`TakeQuizResponse`). |
| **Classic** | The standard Solo answer controls. |
| **Arcade** | Topic-based practice with short challenges, immediate feedback and its own review queue. See [Arcade practice and rollout](docs/arcade/README.md). |
| **Arcade challenge** | One learning task in Recall, Odd one out, Build it or Find the mistake. |
| **Arcade session** | A practice or review round for one topic, including an optional second pass over mistakes. Independent of Solo results. |
| **Solo Arcade pilot** | Earlier optional Solo presentation using Connect, Timeline and Knowledge Runner. Mixed Play selects a compatible game per question and keeps Classic for the rest. |
| **Player-facing read** | A read shaped for whoever takes a quiz: no correctness, no explanations ([ADR 0003](docs/adr/0003-quiz-visibility-and-read-contracts.md)). |
| **Result** | One graded solo play of a quiz (`Result`, `api/results`). Not *attempt* or *submission* in type names; `AttemptedAt` is when it happened. |
| **Retry** | A new practice result for incorrect answers from one Solo result. `RetryOfResultId` links to the original result on the same publication. It updates learning skills and stays out of full-quiz completion counts and leaderboards. |
| **Result answer** | One answer inside a result (`ResultAnswer`). |
| **Time taken** | Seconds a result took (`TimeTaken`). Breaks leaderboard ties. |
| **Passed** | A result at or over the quiz's passing score (`IsPassed`, `PassRate`). |
| **Best result** | A user's highest result on one quiz; the only one a leaderboard counts (`BestQuizResult`). |

## Leaderboards

| Term | Meaning |
|---|---|
| **Leaderboard** | Users ranked by their best result on one quiz, across all solo play (`api/quizzes/{quizId}/leaderboard`). Kept in Redis, rebuilt from results. Not session *standings*. |
| **Entry** | One user's row on a leaderboard (`QuizLeaderboardEntryResponse`). |
| **Rank** | An entry's 1-based place (`LeaderboardRanking.ToRankedEntries`). |
| **Leaderboard score** | Accuracy and time packed into one sortable number (`LeaderboardRanking`). Never shown. |
| **Populate** | Fill a missing leaderboard from results before writing to it (`EnsurePopulatedAsync`). |
| **Rebuild** | Replace a leaderboard wholesale from results (`IQuizLeaderboardManager`, `RebuildQuizLeaderboardsJob`). |

## Realtime

See [WebSockets area](kb/backend/areas/websockets.md).

| Term | Meaning |
|---|---|
| **Hub** | The one SignalR endpoint, `/hubs/websocket` (`WebSocketHub`). It only tracks connections; every client action goes over REST. |
| **Connection** | One open hub link (`ConnectionId`), named to REST calls by the `Ws-Connection-Id` header. |
| **Connection owner** | The user or guest a connection belongs to (`WsOwnerKey`: `userId` or `guest:{guestId}`). |
| **Channel** | A stream of messages a connection subscribes to (`WebSocketEnum.ActionType`: `QuizSession`, `QuizLeaderboard`, `QuizPublish`). The wire still calls it `…Hub` (`QuizSessionHub`); that name is frozen. |
| **Subscription** | A connection listening to one channel for one resource (`POST/DELETE subscription`). |
| **Message** | One push to clients (`WebSocketEnum.MessageContentType`, `…Message` contracts). Numbers are part of the contract: never renumber. |
| **Pusher** | The service that sends one area's messages after commit (`IQuizSessionRealtimePusher`, `IQuizLeaderboardRealtimePusher`, `IQuizPublishRealtimePusher`). |

## V2 domain terms

See the [architecture overview](kb/backend/architecture/overview.md) and [domain model](kb/backend/architecture/domain-model.md).

### Curriculum

| Term | Meaning |
|---|---|
| **Education stage** | International learning tier: `Primary`, `LowerSecondary`, `UpperSecondary`, `HigherEd`, or `Professional` (`EducationStage`). |
| **Curriculum** | Regional or academic framework (`VN-MOET`, `US-K12`, `UK`, `IB`, `General`). |
| **Grade** | Year or level within a curriculum and education stage. |
| **Subject** | Academic discipline within a grade (e.g., Mathematics, Physics, English). |
| **Topic** | Hierarchical knowledge unit under a subject used for tagging questions and tracking mastery. |
| **Official topic** | Admin-curated topic shared across the platform for canonical mastery aggregation. |
| **Custom topic** | Teacher-created topic scoped to their account or classroom under an official subject. |
| **Cognitive level** | Bloom-aligned thinking tier on a question: `Remember`, `Understand`, `Apply`, or `Analyze` (`CognitiveLevel`). |

### Personas and family

| Term | Meaning |
|---|---|
| **Persona** | An active role profile on an `AppUser`: `Student`, `Teacher`, `Parent`, or `Admin`. |
| **Student** | Learner persona with `StudentProfile` (`EducationStage`, `Grade`, learning goals). |
| **Teacher** | Educator or tutor persona with `TeacherProfile` who authors content and manages classrooms. |
| **Parent** | Guardian persona linked to one or more students to monitor progress. |
| **Parent-student link** | Approved relationship connecting a `Parent` and a `Student` (`ParentStudentLink`). |
| **Managed child account** | Student account created and managed by a parent (username + password/PIN, no email required), upgradable later. |

### Question bank and authoring

| Term | Meaning |
|---|---|
| **Question bank item** | Reusable standalone question owned by a teacher or admin (`QuestionBankItem`). |
| **Copy-on-use** | Cloning a `QuestionBankItem` into a quiz draft so `PublishedCopy` immutability is preserved. |
| **Exam matrix** | Rule set specifying topic and cognitive-level distribution to assemble a quiz from the question bank. |

### Classrooms and assignments

| Term | Meaning |
|---|---|
| **Classroom** | Virtual class or tutoring group owned by a teacher with a `JoinCode` (`Classroom`). |
| **Classroom member** | A student enrolled in a classroom (`ClassroomMember`). |
| **Classroom group** | A teacher-defined subset of classroom members (e.g., remedial or advanced group) (`ClassroomGroup`). |
| **Assignment** | A `PublishedCopy` assigned to a classroom, group, or specific students with scheduling and attempt rules. |
| **Practice mode** | Assignment mode showing correctness and explanations immediately during play. |
| **Exam mode** | Assignment mode hiding correctness, points per answer and explanations from the student until the due date passes or the teacher closes the assignment (never, when answers are not shown after due). Once answers are out the exam refuses new attempts. |
| **Assignment submission** | A student's `Result` linked to an `Assignment`. |
| **Gradebook** | Teacher grid of every active classroom member against every assignment of the classroom, one cell per pair (`ClassroomGradebookResponse`). |
| **Submission status** | A gradebook or submissions cell's state: `NotStarted` (assigned, no attempt), `Submitted`, `Late` (last attempt after the due date), or `NotAssigned` (the assignment does not target that student and they have no attempt). |

### Analytics and companion

| Term | Meaning |
|---|---|
| **Topic mastery** | Computed proficiency score for a student on a topic (`StudentTopicMastery`). |
| **Mistake notebook** | Auto-collected queue of questions a student answered incorrectly for targeted review (`MistakeEntry`). |
| **Smart practice** | Adaptive short quiz generated from a student's weak topics and mistake notebook. |
| **Class heatmap** | Teacher matrix showing topic mastery across all students in a classroom. |
| **Weekly digest** | Scheduled In-app/Email summary of a student's weekly activity and progress sent to parents. |

## Backend building blocks

See [Backend digest](kb/backend/digest.md) and [Coding conventions](kb/backend/architecture/coding-conventions.md).

| Term | Meaning |
|---|---|
| **Area** | A slice of the product with its own routes and KB page: `account`, `ai-chat`, `curriculum`, `quizzes`, `quiz-sessions`, `question-bank`, `classrooms`, `assignments`, `results`, `analytics`, `leaderboards`, `websockets`. |
| **Feature** | A folder of one area's commands or queries about one thing (`QuizSessions`, `SessionParticipants`, `QuizPublishing`). |
| **Use case** | One thing a caller can do, one path end to end: controller → dispatcher → handler → feature service. |
| **Command** | A use case that changes state (`<Verb><Resource>Command`). |
| **Query** | A use case that only reads (`Get<Resource>[s]Query`). Query services never get `IUnitOfWork`. |
| **Handler** | The one-line forwarder from a command or query to its feature service (`<Message>Handler`). |
| **Dispatcher** | What controllers and the hub call instead of services (`ICommandDispatcher`, `IQueryDispatcher`). |
| **Feature service** | Where a use case's logic lives (`<Feature>CommandService`, `<Feature>QueryService`, `internal : IFeatureService`). |
| **Aggregate root** | An entity that guards its own children; writes go through it (`IAggregateRoot`). |
| **Behaviour method** | An entity method named for the business action that checks rules and changes state (`Publish`, `Join`, `AdvanceQuestion`). The only way to change an entity. |
| **Domain event** | A past-tense fact an entity raises, carrying ids only (`<Entity><Fact>DomainEvent`), handled in the saving transaction. |
| **Repository** | Loads and stores one aggregate (`I<Entity>Repository`). |
| **Unit of work** | Saves everything in one transaction (`IUnitOfWork`, `ExecuteTransactionAsync`). |
| **Request** / **Response** | The shapes a route takes and returns (`<Verb><Resource>Request`, `<Resource>Response`), in `QuizMate.Contracts`. |
| **Selection** | An EF-translatable projection from entity to response (`GetSelection()`). |
| **Job** | Background work run by Hangfire after commit (`BaseJob`, `<Verb><Thing>Job`); **recurring job** when on a schedule. |
| **Question type strategy** | One class per question type for a rule that differs by type, looked up in a static `<Strategy>Factory`. Kinds: question validator, question grader, take-quiz question preparer. |
| **Question validator** | Checks a question draft's answers for one question type (`IQuestionValidator`, `QuestionValidatorFactory`). Every type has one. |
| **Question grader** | Scores one submitted answer for a question type (`IQuestionGrader`, `QuestionGraderFactory`, called through `QuestionGrader.Grade`). Every type has one. |
| **Take-quiz question preparer** | Rearranges a question in a take read before it is sent, such as shuffling ordering items or match options (`ITakeQuizQuestionPreparer`, `TakeQuizQuestionPreparerFactory`). Optional per type. |
| **Permission checker** | Decides who may read or change a resource (`IQuizPermissionChecker`). |
| **Paging** | `page` and `pageSize` in (`PagingRequest`), `PagingResult<T>` out. |

## Testing

| Term | Meaning |
|---|---|
| **Integration test** | A test that calls the real API against PostgreSQL and Redis in containers (`QuizMate.IntegrationTests`). |
| **Hub client** | The test's SignalR connection for receiving messages (`HubClient`). |
| **Happy, failure and validation cases** | The three groups an integration test file is split into. |

## Naming

How a term becomes a name. Full rules: [Coding conventions](kb/backend/architecture/coding-conventions.md), [HTTP endpoint conventions](kb/backend/architecture/api-endpoints.md).

| Thing | Rule |
|---|---|
| **Type** | The glossary term, singular, PascalCase, with its area's prefix where the bare word is ambiguous: `QuizSession`, `QuizSessionParticipant`, `QuizLeaderboardEntryResponse`. No `Dto`, `Model`, `Info`, `Data`, `Helper`, `Util`. |
| **Shared service** | `<Resource><VerbSuffix>` using familiar suffixes (`Provider`, `Enricher`, `Remover`, `Executor`, `Handler`, `Checker`, `Cloner`, `Manager`, `Cleaner`), e.g. `IQuizPermissionChecker`, `IQuizPublishExecutor`, `IAccountUserProvider`. Avoid inventing new rare verb suffixes. |
| **Repository field** | `private readonly I<Name>Repository _<name>Repo;` and constructor parameter `<name>Repo` (e.g., `IQuizRepository _quizRepo`, `IQuizSessionRepository _quizSessionRepo`). |
| **Service field** | `private readonly I<Name> _<name>;` and constructor parameter `<name>` keeping the full descriptive name and verb suffix (e.g., `IQuizPermissionChecker _quizPermissionChecker`, `IQuizCommandService _quizCommandService`). Never shorten to bare nouns (`_quizPermissions`, `_connections`, `_jobs`) or generic names (`_service`, `_db`, `_s3`). |
| **Method** | A verb from this page: `Join`, `Leave`, `Publish`, `AdvanceQuestion`, `EnsurePopulatedAsync`. Predicates read as questions: `IsHost`, `IsOwnedBy`, `IsPublished`. Async methods end in `Async` and take `cancellationToken` last. |
| **Variable / parameter** | The term in camelCase, ids named by role: `quizId`, `sessionId`, `participantId`, `hostId`, `ownerId`, `authorId`. Never `x`, `q`, `item` or `obj` in production lambdas. |
| **Foreign key** | Named by role, not by type: `HostId`, `AuthorId`, `OwnerId`, `UserId`. Never `AppUserId`, never a navigation named `AppUser`. |
| **Constant** | PascalCase `const` on the entity that owns the limit (`Quiz.TitleMaxLength`, `QuizSessionParticipant.AnswerTimeLimitSeconds`); cross-area values in `QuizMate.Domain/Constants/`; tuning values in `<Area>Defaults` / `<Area>Lifetime`. |
| **Enum** | `<Area>Enums.cs` in `QuizMate.Domain/Enums/`; type named for what it classifies (`QuizSessionStatus`, `QuestionType`), members PascalCase nouns or past states. Stored and sent as the member name; contracts carry `string`. |
| **Route** | `api/<plural-kebab-resource>`, ids as `{id:int}` or `{<resource>Id:int}`; transitions as `POST …/{id}/<verb>` using this page's verbs (`start`, `end`, `close`, `publish`, `archive`); `by-<key>`, `mine`, `management` for alternate reads. |
| **Realtime message** | `<Area><PastTenseFact>` (`QuizSessionParticipantJoined`), contract `…Message`. |
| **DB object** | snake_case tables and columns; `pk_`, `fk_`, `ux_`, `ix_`, `ck_` prefixes. |
| **Frontend** | Same terms: `sessionApi.ts`, `useJoinQuiz`, `HostQuizContext`, `participant/` folders. UI copy may translate a term but keeps one translation per term. |

## Words to avoid

| Avoid | Use |
|---|---|
| *player* (for someone in a quiz session) | **participant** |
| *PIN*, *game PIN*, *room code*, *session code* | **join code** |
| *room*, *lobby*, *game* | **quiz session** (*Waiting* status for the lobby) |
| *attempt*, *submission* (as a solo type or entity) | **result** (`Result`) for solo play; **assignment submission** for an assignment-linked `Result`; **submitted answer** for one session answer |
| *option*, *choice* | **answer** |
| *leaderboard*, *ranking*, *scoreboard* (inside one session) | **standings** |
| *ranking*, *scoreboard* (across a quiz) | **leaderboard** |
| *snapshot*, *version*, *published quiz*, `PublishedQuiz` (for the frozen row) | **published copy** / **publication** |
| *creator*, *author*, `AppUser`, `AppUserId` (of a quiz) | **owner** (`OwnerId`) |
| `AppUser`, `AppUserId` (of a result or saved quiz) | **user** (`UserId`) |
| *bookmark*, *favourite* | **saved quiz** |
| *finish*, *stop*, *terminate* (a session) | **end** (host, early) or **close** (complete) |
| *anonymous user* (for someone in a quiz session) | **guest** |
| *socket*, *channel id* | **connection** |
| *category* (legacy V1 taxonomy) | **curriculum** / **grade** / **subject** / **topic** |
| `*Helper`, `*Util`, `*Utils`, `*Dto`, `*Model`, `*Info`, `*Data` (in type names) | domain term or preferred service suffix (`Provider`, `Presets`, etc.) |
| Rare/ad-hoc service suffixes (`*CleanupService`, `*Updater`, `*Rebuilder`, `*Reader`, `*Publisher`) | familiar suffixes (`Provider`, `Enricher`, `Remover`, `Executor`, `Handler`, `Checker`, `Cloner`, `Manager`, `Cleaner`) |
| `_<name>Repository` or plural repo fields (`_sessions`, `_participants`) | `_<name>Repo` (`I<Name>Repository _<name>Repo;`) |
| Shortened or generic service fields (`_quizPermissions`, `_service`, `_connections`, `_jobs`, `_db`, `_s3`) | full descriptive name with verb suffix (`I<Name> _<name>;`, e.g., `_quizPermissionChecker`, `_quizCommandService`) |
| Single-letter lambda parameters (`x`, `s`, `p`, `q`, `e`) in production code | descriptive domain names (`quiz`, `session`, `participant`, `answer`, `result`) |
