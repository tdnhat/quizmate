# Backend API change log

Record contract-level API or SignalR changes here alongside updates to `frontend/src/config/api-endpoints.ts`, the feature API modules and models under `frontend/src/features/`, and `frontend/src/shared/api/realtime/realtime-codes.ts`.

## 2026-12-15 · Weekly digest emails and code rate limits

- Weekly digest emails go out only for weeks with activity; quiet weeks still get an in-app digest. A retry of the digest job schedules only digests without a delivery attempt.
- `POST /api/family/links/accept` and `POST /api/classrooms/join` share a limit of 20 attempts per user per 15 minutes, counted whether or not the code exists; past it they return `429` with `Retry-After`. `POST /api/family/children/{studentId:int}/upgrade` returns `429` past 5 emails per parent per hour.

## 2026-12-15 · Quiz uploads, AI drafts and unchanged publishes

- `POST /api/quizzes/thumbnails`, `POST /api/quizzes/question-images` and `POST /api/auth/me/avatar` reject images over 5 MB with `400` ("Images must be 5 MB or smaller."); a request body over 6 MB gets `413`. The two quiz image routes return `429` with `Retry-After` past 120 uploads per user per hour.
- `GeneratedQuizDraftResponse` gains `missingQuestionCount`. The draft may hold fewer questions than asked when the AI returned some unusable ones; `502` now means none was usable. Frontend: the studio tells the author how many are missing.
- Publishing a draft that matches its published copy succeeds without a new copy: the tracking row and response carry the current `publishedId`.

## 2026-12-15 · Result list rows and live session details

- `GET /api/results` and `GET /api/results/mine` return `PagingResult<ResultSummaryResponse>`: `id`, `quizId`, `quizTitle` (the graded version's title), `userId`, `studentDisplayName` (admin list only), `source`, `retryOfResultId`, `canRetryMissed`, `assignmentId`, the totals, `passRate`, `attemptedAt`, `timeTaken`, `answersRevealed`. The rows no longer carry `quiz` or `resultAnswers`; read one attempt with `GET /api/results/{id}`. Totals stay zero while the caller's exam keeps its answers hidden. Frontend: library, discover and admin results read `quizId`/`quizTitle`.
- `QuizSessionDetailsResponse` gains `questionCount`, counted from the publication the session plays. The host screen uses it instead of loading the quiz.
- Frontend only: participants read the final standings from `QuizSessionCompleted.results` (they read a `participants` field the message never had), and a leaderboard push no longer clears the viewer's own rank.

## 2026-12-14 · Studio revisions and admin results

- Draft reads expose `draftVersion`. Draft updates accept `expectedDraftVersion` in the JSON body. Archive accepts the same optional value in the query string. A stale version returns 409.
- `POST /api/quizzes/{id:int}/draft/discard?expectedDraftVersion=…` requires a version and management permission. It returns the authoring ID. Refetch the draft for the restored question IDs, answer IDs and version.
- Publish validation includes `draftVersion`, `questionCount`, `detailsChanged`, `questionsChanged`, `assignmentCount` and `classroomCount`. Confirmation publishes the checked version.
- Admin `GET /api/results` accepts optional `isPassed`. Filtering uses the stored outcome before pagination. Equal sort values use descending result ID.

## 2026-12-13: Live answer key once time is up

- New `GET /api/quiz-sessions/{id:int}/questions/{questionId:int}/answer-key` (`UserOrGuestSession`; the host or a participant) returns `QuizSessionAnswerKeyResponse { questionId, correctAnswerIds, correctAnswers, explanation }`. It answers for a question the host has moved past, for any question once the session is completed, and for the open question once its time limit has passed; before that `409`. `403` for anyone else, `404` for a question outside the session. `correctAnswers` holds text lines: the correct choices, a fill-in-the-blank's accepted answers, `left → right` matching pairs, or the ordering items in order.
- Frontend: a participant who answered wrong or not at all sees the right answer when the countdown reaches zero (a `409` is retried up to four times, 1.5 s apart; a `404` from an older API shows nothing). Wrong-answer feedback says the answer shows when time is up. Enter submits a fill-in-the-blank answer in a live session.

## 2026-12-13: Live question countdown and points breakdown

- `LiveQuestionResponse` gains `remainingSeconds`: the full `timeLimitSeconds` in `QuizSessionQuestionStarted`, and what is left of it in the join and host-subscription responses, so a late join or reload counts down from the right time. Additive; the frontend falls back to `timeLimitSeconds` when it is missing.
- Frontend: participants see a countdown and can no longer answer at zero ("Time's up"); answer feedback shows "10 for the answer + 3 speed bonus" from the existing `basePoints` and `timeBonus`. The host's question card shows the countdown and "x of y answered", counted from `QuizSessionScoreUpdated` pushes (live connection only; the count starts again after a reload). Both pages read the push's `score` field; they read a `newScore` field the message never had, which blanked scores in the participant list.

## 2026-12-13: Join codes in any case; public browsing

- Session join codes are matched without regard to case or surrounding spaces in `GET /api/quiz-sessions/by-join-code/{joinCode}`, `POST /api/quiz-sessions/{id:int}/guest-tokens` and `POST /api/quiz-sessions/{id:int}/join`. New sessions get upper-case codes; codes stored in lower case before this change still match. Before, the header form upper-cased what the player typed while stored codes were lower-case hex, so every code typed there returned `404`.
- Frontend: `/subjects`, `/subjects/:slug`, `/quizzes`, `/quizzes/all` and `/quizzes/:quizId` open without signing in, in the app shell with Log in and Register in the header (these GET endpoints were already anonymous). Taking, hosting, the library and settings still send guests to `/login?returnUrl=…`. The landing page gains a join code box.

## 2026-12-13: Hosts follow their live session without joining it

- New `POST /api/quiz-sessions/{id:int}/host-subscription` (host only, needs the `Ws-Connection-Id` header): subscribes the host's realtime connection to the session's `QuizSessionHub` messages and returns `SubscribeQuizSessionHostResponse { currentQuestion }` (`LiveQuestionResponse` while a question is open, else `null`). `403` for anyone but the host, `400` without a connection id, `409` when the connection closed. Before this, only participants were subscribed (on join), so the host page received no participant, question or completion messages.
- Frontend: `/quizzes/:quizId/host` now only creates the session and replaces the URL with the new `/quiz-sessions/:sessionId/host`, which loads, subscribes (again after a reconnect) and resumes the session. Reloading the host page no longer creates a new session. Library → Hosted Sessions shows Resume for waiting and active sessions. Without the subscription (older API, hub down) the host page refreshes the session every 5 seconds.

## 2026-12-11: Live sessions accept every question type

- `POST /api/quiz-sessions/{id:int}/answers` (`SubmitQuizSessionAnswerRequest`) takes the same answer fields as a solo attempt: `answerId` (now optional), `selectedAnswerIds`, `textAnswer`, `matchingPairs`, `orderedAnswerIds`. Answers are graded by the question type's grader, partial credit included. An answer that does not belong to the question returns `400` with the grader's message instead of `Invalid answer`.
- Points become decimals (two places): `points`, `basePoints`, `timeBonus`, `newScore` in `SubmitQuizSessionAnswerResponse`; `score` in session participants, results, the participant-joined message; `score` and `lastPoints` in `QuizSessionScoreUpdated`. `isCorrect` is true only for a fully correct answer, and only such an answer earns a time bonus.
- `LiveQuestionResponse` (join response and `QuizSessionQuestionStarted`) gains `contentFormat`, `audioUrl`, `timeLimitSeconds` (the question's own limit, else 30) and `matchOptions`. `answers` is empty for `FillInTheBlank`; ordering items and match options are shuffled, the same for everyone in the session. The time bonus now uses the same limit.
- `QuizSessionReportResponse.questions[]` gains `questionType` and `hasAnswerBreakdown`. Multiple-choice selection counts come from each answer's selected options; fill-in-the-blank, matching and ordering report only correct, incorrect (partial credit included) and unanswered counts.
- Database: migration `SupportMultiTypeLiveSessionAnswers` renames `quiz_session_answer.PointsEarned` to `EarnedPoints` (`numeric(8,2)`), makes `AnswerId` nullable and adds `submitted_payload` (`jsonb`, backfilled for existing single-choice rows). Its `Down` deletes answers without an `AnswerId` and rounds points.
- Frontend: `sessionApi.ts` and `quizSessionHub.ts` types, `submitQuizSessionAnswer(sessionId, headers, questionId, submission, timeTaken)`, a `LiveAnswerInput` per question type for participants, decimal points display (`formatPoints`), and the report page hides per-option counts when `hasAnswerBreakdown` is false. Release the API and React together.

## 2026-12-11: Publish validation dry-run and enum validation

- New `GET /api/quizzes/{id:int}/publish-validation` (`[Authorize]`, quiz owner or admin) returns `QuizPublishValidationResponse` (`isValid`, `hasBrokenReferences`, `errors`) without publishing. A published copy returns `409`. `frontend/src/api/quiz.ts` adds `validateQuizPublish`.
- Publish errors (the `errors` extension of a `400` from `POST /api/quizzes/{id:int}/publish`, and the dry-run) gain `questionId` and `isBroken`. Both the preflight and the background publish now report curriculum references that are missing, inactive or outside the quiz's subject: `curriculumId`, `gradeId`, `primaryTopicId` and each question's `topicId`, alongside the existing `subjectId` check. `frontend/src/types/quiz.ts` `QuizPublishError` updated.
- An unknown string enum value (`difficulty`, `questionType`, `cognitiveLevel`, `contentFormat`) in a quiz, question, draft or question bank request now returns `400 ValidationProblemDetails` with the message under `errors.<field>` instead of a `400 ProblemDetails` with the message in `detail`. The message text is unchanged. Numeric enum fields (`educationStage`, question bank `questionType`/`cognitiveLevel`/`contentFormat`, matrix rules) reject undefined values the same way.

## 2026-12-11: Quiz links use IDs

| Retired route | Current route | Retirement |
| --- | --- | --- |
| `GET /api/quizzes/by-slug/{slug}` | `GET /api/quizzes/{id:int}` | The retired route is marked `Obsolete` and returns `410 Gone`. Remove the route after clients have moved to IDs. |

- React uses `/quizzes/id/:quizId` and its take, host and result subroutes. The `id` segment keeps old numeric slugs from resolving as quiz IDs. The quiz response payloads drop `slug`. Curriculum slugs and join codes retain their API contracts.
- The `RemoveQuizSlug` migration drops the quiz slug column and its unique index. A schema rollback generates replacement slugs from quiz IDs. Previously issued slug values require a database backup to recover.

## 2026-12-11: Take view hides fill-in-the-blank answers

- `TakeQuizResponse` (`GET api/quizzes/{id:int}`) returns an empty `answers` list for `FillInTheBlank` questions: their answer rows are the accepted answers. Takers submit `textAnswer`. No frontend caller uses fill-in-the-blank yet.

## 2026-12-11: Exam mode hides answers

- `ResultResponse` gains `answersRevealed`. `resultAnswers[].isCorrect` and `earnedPoints` become nullable: `null` while the caller's own exam assignment result keeps its answers hidden, when the quiz content also drops explanations, grading config, match text and order positions and reports every option as not correct. Admins reading another user's result see the full review. `frontend/src/features/quizzes/contexts/QuizResultsContext.tsx` types updated.
- `POST api/results` for an `Exam` assignment returns `409` once its answers are revealed (past `DueAt` or closed, with `showCorrectAnswersAfterDue`).

## 2026-12-10: V2 phase 3 analytics

- New `api/analytics` routes: `GET skill-map/mine`, `GET mistakes/mine`, `POST smart-practice`, `GET children/{studentId:int}/dashboard`, `GET weekly-digests/mine`, `POST weekly-digests/{id:int}/read` (the last three need `Parent`/`Admin`).
- New classroom routes for teachers: `GET api/classrooms/{id:int}/heatmap`, `POST api/classrooms/{id:int}/remedial-assignments` (`201` with `Location` of the assignment).
- Database: tables `student_topic_mastery`, `mistake_entry`, `parent_weekly_digest` in the regenerated `InitialV2` baseline. No frontend client yet.

## 2026-12-10: User references named by role

- Quiz responses (`QuizResponse`, `QuizSummaryResponse`, `TakeQuizResponse`) return the quiz's owner as `owner` instead of `appUser`. `ResultResponse` returns `userId` instead of `appUserId`. `frontend/src/types/quiz.ts`, `QuizResultsContext` and every `quiz.appUser` reader now use the new names.
- `CreateQuizRequest` drops `appUserId`, which the server always ignored; clients that still send it are unaffected.
- Database: `Quizzes.AppUserId` becomes `OwnerId`, and `Results.AppUserId` / `SavedQuizzes.AppUserId` become `UserId` (migration `RenameUserForeignKeysByRole`, renames only). Release the API and React together.

## 2026-12-10: Token revocation by security stamp

- `POST /api/auth/me/change-password` now returns `UserResponse` (with a fresh `token`) instead of the user id. `frontend/src/features/settings/api/settingsApi.ts` stores the new token.
- JWTs carry `quizmate_security_stamp` and `quizmate_id_version` is now `3`; tokens issued earlier, or before a password change, return `401` and users sign in again once.

## Baseline (2026-12-10)

- Catalog baseline generated across 8 controllers (70 HTTP operations) and 1 SignalR hub (`WebSocketHub` at `/hubs/websocket`).
- Draft/Publish lifecycle active on `QuizController`: `POST /api/quizzes/drafts`, `PUT /api/quizzes/{id:int}/draft`, `GET /api/quizzes/{id:int}/draft`, `POST /api/quizzes/{id:int}/publish` (`200` inline or `202` tracking), `GET /api/quizzes/{id:int}/publish-trackings/{trackingId:int}`.
- Canonical REST routes active across `AccountController`, `CategoryController`, `QuizController`, `QuizSessionController`, `ResultController`, and `SavedQuizController`.
