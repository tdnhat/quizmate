# Backend API change log

Record contract-level API or SignalR changes here alongside updates to `frontend/src/api` and `frontend/src/services/signalr/hubs/`.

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
