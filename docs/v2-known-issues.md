# QuizMate V2 known issues

Status: **Open.** Last updated: 2026-12-11.

Related: [V2 architecture plan](v2-architecture-plan.md) · [Phase 1 spec](v2-phase1-spec.md) · [Glossary](../glossary.md)

Issues found by reading the code on branch `v2` while writing the V2 integration tests. Reading the code is the only evidence so far: none was reproduced by a test run. Each entry gives the file to start from. Remove an entry when it is fixed, and add its test.

## Fixed during the review

| Issue | Fix |
|---|---|
| `GET api/quizzes/{id:int}` listed a `FillInTheBlank` question's accepted answers. | `TakeQuizResponse` returns no answers for that type. Test `QuestionTypeGradingTests.TakeView_FillInTheBlank_HidesAcceptedAnswers`. |
| Resetting a managed child's password needed a token provider that Identity did not register (expected `500`). | `.AddDefaultTokenProviders()` in `backend/QuizMate.Api/DependencyInjection.cs`. Tests `FamilyTests.ResetManagedChildPassword_*`. |
| `Exam` assignments showed correctness and explanations straight after submission. | `Assignment.AreAnswersRevealed` and `ResultQueryService`. Tests `AssignmentExamModeTests`. |
| L1: the take view listed `Ordering` items in authored order and sorted `Matching` right-hand items alphabetically. | `QuizQueryService` shuffles both, seeded by question and caller. Tests `QuestionTypeGradingTests.TakeView_*_AuthoredInOrder_*`. |
| L2: the mistake notebook and smart practice showed an exam's wrong answers before the exam revealed them. | Both skip quizzes from `IUnrevealedExamReader`. Test `AnalyticsTests.ExamMistakes_StayOutOfTheNotebookUntilTheExamRevealsItsAnswers`. |
| L3: a student could take an assigned exam's quiz solo for full feedback. | `ResultCommandService.SubmitAsync` returns `409` while the exam hides its answers. Tests `AssignmentExamModeTests.SoloAttempt_*`. |
| L4: reopening an exam or moving `DueAt` later hid released answers again. | Once an assignment has attempts, `Assignment.Update` and `Reopen` refuse a change that hides released answers (`409`). Tests `AssignmentExamModeTests.ReopenExam*`, `MovingDueLater*`, `Practice*`. |
| C1: deleting a group that an assignment targets left the assignment targeting nobody. | `ClassroomCommandService.DeleteGroupAsync` returns `409`. Test `AssignmentTests.DeleteGroup_TargetedByAnAssignment_ReturnsConflictUntilTheAssignmentIsGone`. |

## Decisions

Made on 2026-12-11 before the fixes started.

- **L3:** while a quiz is assigned as an open exam, a targeted student cannot take it solo.
- **A2:** upgrading a managed child turns its link into an ordinary link. A parent cannot revoke a `ManagedChild` link: they upgrade the child first, then unlink.
- **C1:** deleting a group that any assignment targets, published or closed, returns `409`.
- **T1:** existing slugs keep their value. Only records created or renamed after the fix get the new slug.

## Classrooms and assignments

| # | Severity | Issue | Where |
|---|---|---|---|
| C2 | Medium | The gradebook builds a cell for every active member and every assignment. Students outside a `Group` or `SelectedStudents` assignment show `NotStarted`. `GetSubmissionsAsync` filters by target correctly. | `AssignmentQueryService.GetClassroomGradebookAsync` |
| C3 | Low | Submitting runs `EnsureSubmittable` (`409`/`400`) before the membership and target check (`403`), so a non-member can probe whether an assignment exists and whether it is closed or not yet started. | `ResultCommandService.SubmitAsync` |
| C4 | Low | Removing a member returns `403` to a non-member who is not the owner, while the read routes hide the classroom with `404`. | `ClassroomCommandService.RemoveMemberAsync`, `ClassroomPermissionChecker.cs` |
| C5 | Low | `AssignmentResponse.TargetStudentIds` is shown to every targeted student, which exposes classmates' user ids. | `backend/QuizMate.Contracts/Assignments/Responses/AssignmentResponses.cs` |
| C6 | Low | Removing a member does not remove them from their groups, so `GET groups` still lists their ids. | `ClassroomCommandService.RemoveMemberAsync` |
| C7 | Low | `ShuffleQuestions` and `ShuffleAnswers` are stored but nothing applies them when a student takes the quiz. The take view `GET api/quizzes/{id}` does not know which assignment the student is taking, so applying them needs an assignment-aware take route. | `Assignment.cs`, `QuizQueryService.GetTakeQuizAsync` |

## Curriculum

| # | Severity | Issue | Where |
|---|---|---|---|
| T1 | High | Slugs drop every character outside `a-z`, `0-9` and `-`, so Vietnamese names lose their accented letters ("Lớp 10" becomes `lp-10`). This can cause false `409` slug conflicts, or a `400` for names made only of such letters. It matters for the `VN-MOET` curriculum. | `backend/QuizMate.Domain/Helpers/SlugHelper.cs` |
| T2 | Medium | Two topics can become each other's parent. `Topic.EnsureValidParent` only rejects a topic being its own parent. | `backend/QuizMate.Domain/Curriculum/Entities/Topic.Partial.cs` |
| T3 | Medium | Moving a topic to another subject leaves its child topics with a parent in a different subject, which the create path forbids. | `TopicCommandService` update paths |

## Question bank

| # | Severity | Issue | Where |
|---|---|---|---|
| Q1 | Medium | `generate-from-matrix` does not check that `GradeId` and `CurriculumId` exist; an unknown id probably hits the foreign key and returns `500`. | `QuestionBankCommandService.GenerateQuizFromMatrixAsync` |
| Q2 | Low | Importing from the bank does not check that the item's subject matches the quiz's subject. | `QuestionBankCommandService.ImportIntoQuizDraftAsync` |
| Q3 | Low | Bank items can use an inactive topic. | `QuestionBankCommandService.EnsureTopicValidAsync` |

## Grading

| # | Severity | Issue | Where |
|---|---|---|---|
| G1 | Low | An invalid `GradingConfig` JSON string is accepted when authoring and silently falls back to the defaults. | `QuestionGradingConfig.cs` |
| G2 | Low | `FillInTheBlank` trims only outer whitespace, so "Ha  Noi" does not match "Ha Noi". | `backend/QuizMate.Domain/Results/Grading/QuestionGrader.cs` |
| G3 | Low | `Matching` always ignores case and outer whitespace and does not read `CaseSensitive`/`TrimWhitespace` from `GradingConfig`. | `QuestionGrader.cs` |

## Account and family

| # | Severity | Issue | Where |
|---|---|---|---|
| A1 | Medium | A managed child can activate the `Teacher` or `Parent` persona. | `ProfileCommandService.ActivatePersonaAsync` |
| A2 | Low | An upgraded child's link keeps the `ManagedChild` type, so the now-independent student still cannot unlink. A parent can revoke a managed child link, which leaves a managed account that no parent can reset or upgrade. The spec does not say what should happen. | `ParentStudentLink.Partial.cs` |
| A3 | Low | `PATCH api/auth/me/default-persona` with an undefined persona returns `403` instead of `400`, because the role check runs first. | `ProfileCommandService.cs` |

## Plan items not implemented

- `IQuizAiService` does not take curriculum, grade, subject or topic context and returns no `CognitiveLevel` (Phase 2).
- Weekly digest email delivery (Phase 3).
- SignalR notifications for assignments and digests.
- Frontend V2: no client calls a V2 API yet.
