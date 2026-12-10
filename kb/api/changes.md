# Backend API change log

Record contract-level API or SignalR changes here alongside updates to `frontend/src/api` and `frontend/src/services/signalr/hubs/`.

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
