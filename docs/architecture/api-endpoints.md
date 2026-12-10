# HTTP endpoints

Controllers in [QuizMate.Api](../../backend/QuizMate.Api/Controllers) own the route templates. Use the development Swagger UI at `/swagger` to inspect the API by controller. The Swagger document identifier `v1` is separate from URL paths, which start with `/api/`.

## Resource and operation

| Decision | Convention | QuizMate example |
| --- | --- | --- |
| Resource | Use a singular controller name and a plural, lowercase kebab-case collection. Put the common prefix on the controller and use relative action routes. | `QuizSessionController` → `api/quiz-sessions` |
| Scope | Nest children when the parent supplies their access or lookup scope. Constrain numeric entity IDs with `:int` and name nested IDs for their resource. | `GET /api/quizzes/{quizId:int}/reviews/{reviewId:int}` |
| Read | Use `GET` for detail, collection, and read-only views. Put filtering and paging in query parameters. Use `by-<selector>` for alternate identifiers and `mine` for a collection scoped to the signed-in user. | `GET /api/quiz-sessions/by-join-code/{joinCode}` reads join information. `POST /api/quiz-sessions/{id:int}/join` joins. |
| Resource write | Use `POST` to create in a collection, `PUT` to update a complete resource or set a named subresource, `PATCH` for partial updates, and `DELETE` to remove. Give a single resource a common path across methods. | `GET/PUT /api/auth/me`, `POST/DELETE /api/auth/me/avatar` |
| Business action | Put the operation after its resource for a state transition such as publish or duplicate. Use `POST` for a transition that is not a simple resource update. | `POST /api/quizzes/{id:int}/publish` |
| Action and messages | Use the feature's vocabulary for the action, command or query, and DTOs. Bind inputs explicitly with `[FromRoute]`, `[FromQuery]`, or `[FromBody]` as appropriate. | `GetSavedQuizStatus` dispatches `GetSavedQuizStatusQuery`. |

Return `201 Created` with a `Location` pointing to a readable resource when a create operation exposes one. Use `200 OK` when returning a completed operation's result, `202 Accepted` with tracking for queued work, and `204 No Content` when a successful operation has no response body. Choose the response based on what the caller needs and preserve it during URL-only migrations.

Controllers bind HTTP inputs, declare endpoint authorization and dispatch. The Application use case enforces ownership, resource visibility and business rules. Keep the Contracts DTOs, authorization, error behavior and realtime effects aligned with the existing use case when adding a route to it.

## Change a published route

1. Identify consumers in `frontend/src/api`, feature API modules, integration tests and any known deployed clients. Check method, path, inputs, responses and headers together.
2. Prefer additive changes. When replacing a method or path with equivalent inputs, behavior and response, put the preferred template first and retain the old method and path as a compatibility route on the same action. Give new semantics a separate action and reuse the use case where applicable.
3. Document the replacement, update the React API module and move representative integration calls to the preferred URL. Check that links and known old callers still resolve. Name the preferred route when an action with multiple templates is the target of `CreatedAtRoute` or `AcceptedAtRoute`.
4. Release the backend before the consumer update when those releases are independent. Remove the compatibility route in a later change after confirming consumer migration.

## Current URL migration

Every path below is relative to `/api`. The preferred and compatibility URLs use the same controller action. The React clients in this repository use the preferred URLs wherever they call these operations. Removal depends on verification of deployed consumers.

| Preferred endpoint | Compatibility endpoint |
| --- | --- |
| `PUT /auth/me` | `PUT /auth/update-profile` |
| `POST /auth/me/avatar` | `POST /auth/upload-avatar` |
| `DELETE /auth/me/avatar` | `DELETE /auth/destroy-avatar` |
| `POST /auth/me/change-password` | `POST /auth/change-password` |
| `GET /categories/management` | `GET /categories/manage` |
| `GET /categories/by-slug/{slug}` | `GET /categories/slug/{slug}` |
| `POST /categories/{id:int}/toggle-featured` | `POST /categories/toggle-featured/{id:int}` |
| `POST /categories/{id:int}/toggle-active` | `PATCH /categories/{id:int}/active` |
| `PATCH /categories/display-order` | `PUT /categories/reorder` |
| `GET /quizzes/management` | `GET /quizzes/manage` |
| `GET /quizzes/{id:int}/draft` | `GET /quizzes/{id:int}/manage` |
| `GET /quizzes/by-slug/{slug}` | `GET /quizzes/slug/{slug}` |
| `GET /quizzes/by-category-slug/{slug}` | `GET /quizzes/category/{slug}` |
| `POST /quizzes/thumbnails` | `POST /quizzes/upload-thumbnail` |
| `POST /quizzes/question-images` | `POST /quizzes/upload-question-image` |
| `DELETE /quizzes/thumbnails/{publicId}` | `DELETE /quizzes/destroy-thumbnail/{publicId}` |
| `DELETE /quizzes/question-images/{publicId}` | `DELETE /quizzes/destroy-question-image/{publicId}` |
| `POST /quizzes/drafts` | `PUT /quizzes/draft` |
| `GET /quizzes/{id:int}/publish-trackings/{trackingId:int}` | `GET /quizzes/{id:int}/publish/{trackingId:int}` |
| `POST /quizzes/generate-draft` | `POST /quizzes/ai-generate` |
| `GET /quizzes/mine` | `GET /quizzes/my-quizzes` |
| `GET /quiz-sessions/by-join-code/{joinCode}` | `GET /quiz-sessions/join/{joinCode}` |
| `GET /quiz-sessions/mine` | `GET /quiz-sessions/my-sessions` |
| `POST /quiz-sessions/{id:int}/advance-question` | `POST /quiz-sessions/{id:int}/next-question` |
| `POST /quiz-sessions/{id:int}/close` | `DELETE /quiz-sessions/{id:int}` |
| `GET /results/mine` | `GET /results/user` |
| `GET /saved-quizzes/{quizId:int}/status` | `GET /saved-quizzes/is-saved/{quizId:int}` |

Quiz image uploads are collection-scoped so the editor can upload before it has a quiz ID. Category toggles invert the current value, and display-order updates apply only to submitted items. Creating a draft retains the existing `200 OK` and save response. Reading or updating an existing draft uses `/quizzes/{id:int}/draft`. Session `close` accepts already completed sessions, while `end` completes a live session and broadcasts standings.

## Cleeksy references

- `docs/technicals/write-api-guideline.md` and the BusinessWorkflow configuration and node controllers show contract-first design, scoped resources, relative action templates and CQRS dispatch.
- `docs/api-changes/form-setting-api-url-migration.md` and the CustomApp legacy form controllers show how to record replacement URLs and keep existing consumers working during a transition.
