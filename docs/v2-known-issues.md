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
| L2: the mistake notebook and smart practice showed an exam's wrong answers before the exam revealed them. | Both skip quizzes from `IUnrevealedExamProvider`. Test `AnalyticsTests.ExamMistakes_StayOutOfTheNotebookUntilTheExamRevealsItsAnswers`. |
| L3: a student could take an assigned exam's quiz solo for full feedback. | `ResultCommandService.SubmitAsync` returns `409` while the exam hides its answers. Tests `AssignmentExamModeTests.SoloAttempt_*`. |
| L4: reopening an exam or moving `DueAt` later hid released answers again. | Once an assignment has attempts, `Assignment.Update` and `Reopen` refuse a change that hides released answers (`409`). Tests `AssignmentExamModeTests.ReopenExam*`, `MovingDueLater*`, `Practice*`. |
| C1: deleting a group that an assignment targets left the assignment targeting nobody. | `ClassroomCommandService.DeleteGroupAsync` returns `409`. Test `AssignmentTests.DeleteGroup_TargetedByAnAssignment_ReturnsConflictUntilTheAssignmentIsGone`. |
| T1: slugs dropped accented letters, so "Lớp 10" became `lp-10`. | `SlugProvider` keeps each letter's base form ("lop-10"); existing slugs are unchanged. Tests `CurriculumTests.CreateOfficialTopic_VietnameseName_*`, `*_NamesDifferingOnlyInAccents_*`. |
| T2: two topics could become each other's parent. | `TopicCommandService` walks the new parent's ancestors and returns `400` on a loop. Tests `CurriculumTests.Update*Topic_ParentIsItsOwn*`. |
| T3: moving a topic to another subject left its children under a parent in another subject. | A topic with subtopics cannot change subject (`400`). Tests `CurriculumTests.UpdateOfficialTopic_WithChildrenToAnotherSubject_ReturnsBadRequest`, `*_ChildlessTopic_MovesToAnotherSubject`. |
| A managed child could not sign in (`500`): the token required an email, and a managed child has none. | `TokenService.CreateToken` adds the email claim only when the user has one. Tests `FamilyTests` (managed child sign-in). |
| `QuestionTypeGradingTests` compared `GradingConfig` as a string, but the `jsonb` column returns normalized JSON (`{"allowPartialCredit": true}`). | The tests compare the JSON by content. |
| C2: the gradebook showed `NotStarted` for students a `Group` or `SelectedStudents` assignment does not target. | Those cells show `NotAssigned`. Test `ClassroomTests.GetGradebook_StudentOutsideTheTarget_ShowsNotAssigned`. |
| C3: a non-member could probe an assignment's state, because `EnsureSubmittable` ran before the access check. | `ResultCommandService.SubmitAsync` checks membership and target first. Test `AssignmentTests.Submit_NonMemberToClosedAssignment_ReturnsForbiddenNotConflict`. |
| C4: removing a member returned `403` to a caller outside the classroom, while read routes return `404`. | `RemoveMemberAsync` returns `404` to outsiders and `403` to members who do not own the classroom. Test `ClassroomTests.ManagementRoutes_NonOwnerTeacher_*`. |
| C5: `AssignmentResponse.TargetStudentIds` exposed classmates' user ids to targeted students. | Students get an empty list; the teacher and admins see the ids. Test `AssignmentTests.Create_SelectedStudents_VisibleOnlyToSelected`. |
| C6: a removed member stayed in their groups. | `RemoveMemberAsync` also removes them from the classroom's groups. Test `ClassroomTests.RemoveMember_AlsoRemovesThemFromTheirGroups`. |
| Q1: `generate-from-matrix` did not check that `GradeId` and `CurriculumId` exist. | `QuestionBankCommandService.GenerateQuizFromMatrixAsync` checks both and returns `404`. Tests `QuestionBankTests.GenerateFromMatrix_Unknown*_ReturnsNotFound`. |
| Q2: importing from the bank did not check that the item's subject matches the quiz's subject. | `QuestionBankCommandService.ImportIntoQuizDraftAsync` returns `400` on mismatch. Test `QuestionBankTests.ImportFromBank_ItemFromDifferentSubject_ReturnsBadRequest`. |
| Q3: bank items could use an inactive topic. | `QuestionBankCommandService.EnsureTopicValidAsync` rejects inactive topics (`400`). Test `QuestionBankTests.Create_InactiveTopic_ReturnsBadRequest`. |
| G1: an invalid `GradingConfig` JSON string was accepted when authoring and silently fell back to defaults. | `QuestionGradingConfig.NormalizeAndValidate` validates JSON objects on quiz and bank-item authoring (`400`). Test `QuestionTypeGradingTests.Create_InvalidGradingConfig_ReturnsBadRequest`. |
| G2: `FillInTheBlank` trimmed only outer whitespace, so "Ha  Noi" did not match "Ha Noi". | `QuestionGradingConfig.NormalizeText` collapses internal whitespace when `TrimWhitespace` is enabled. Test `QuestionTypeGradingTests.Submit_FillInTheBlank_InternalWhitespace_NormalizedOnlyWhenTrimWhitespaceEnabled`. |
| G3: `Matching` always ignored case and outer whitespace instead of reading `CaseSensitive`/`TrimWhitespace`. | `MatchingQuestionGrader` uses `QuestionGradingConfig.NormalizeText` and `TextComparison`. Test `QuestionTypeGradingTests.Submit_Matching_RespectsCaseSensitiveAndTrimWhitespaceConfig`. |
| A1: a managed child could activate the `Teacher` or `Parent` persona. | `ProfileCommandService.ActivatePersonaAsync` returns `403` for managed children activating non-`Student` personas. Test `FamilyTests.ActivatePersona_ManagedChildActivatingTeacherOrParent_ReturnsForbidden`. |
| A2: a parent could revoke a `ManagedChild` link before upgrading the child. | `ParentStudentLink.Revoke` returns `409` for parents until upgraded (admins can still revoke). Tests `FamilyTests.RevokeLink_ParentRevokesManagedChildLink_ReturnsConflictUntilUpgraded`, `FamilyTests.ResetManagedChildPassword_RevokedLink_ReturnsNotFound`. |
| A3: `PATCH api/auth/me/default-persona` with an undefined persona returned `403` instead of `400`. | `ProfileCommandService.SetDefaultPersonaAsync` validates `Enum.IsDefined` before checking roles (`400`). Test `AccountPersonaTests.SetDefaultPersona_UndefinedPersona_ReturnsBadRequest`. |

## Decisions

Made on 2026-12-11 before the fixes started.

- **L3:** while a quiz is assigned as an open exam, a targeted student cannot take it solo.
- **A2:** upgrading a managed child turns its link into an ordinary link. A parent cannot revoke a `ManagedChild` link: they upgrade the child first, then unlink.
- **C1:** deleting a group that any assignment targets, published or closed, returns `409`.
- **T1:** existing slugs keep their value. Only records created or renamed after the fix get the new slug.

## Classrooms and assignments

| # | Severity | Issue | Where |
|---|---|---|---|
| C7 | Low | `ShuffleQuestions` and `ShuffleAnswers` are stored but nothing applies them when a student takes the quiz. The take view `GET api/quizzes/{id}` does not know which assignment the student is taking, so applying them needs an assignment-aware take route. | `Assignment.cs`, `QuizQueryService.GetTakeQuizAsync` |

## Account and family

| # | Severity | Issue | Where |
|---|---|---|---|
| A4 | Medium | Upgrading a managed child keeps the password the parent chose, so the parent can still sign in to the now-independent account. The upgrade rotates the security stamp, which ends existing sessions, but does not hand the password over to the child. The email is also stored unverified: a parent can attach someone else's address, which then blocks that person from registering (`409`) and receives the child's password resets. Fixing it needs an email sender (none exists yet): send a confirmation link and let the child set a new password before the account counts as independent. | `FamilyCommandService.UpgradeManagedChildAsync`, `AppUser.UpgradeManagedChild` |

## Live sessions

| # | Severity | Issue | Where |
|---|---|---|---|
| S1 | Medium | The time bonus trusts the `timeTaken` the client sends, so a player who always sends `0` gets the maximum bonus (half the question's points) on every correct answer. The server also accepts answers after the question's time limit until the host moves on. Carried over from the V1 hub. Fixing it needs a schema change: store when the current question started on `QuizSession`, compute `timeTaken` on the server from that time and reject answers after the limit. | `QuizSessionParticipant.AnswerQuestion`, `SessionParticipantCommandService.SubmitAnswerAsync`, `QuizSession` |

## Plan items not implemented

- `IQuizAiService` does not take curriculum, grade, subject or topic context and returns no `CognitiveLevel` (Phase 2).
- Weekly digest email delivery (Phase 3).
- SignalR notifications for assignments and digests.
- Frontend V2: no client calls a V2 API yet.
