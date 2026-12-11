# QuizMate V2 architecture and product blueprint

Status: **Accepted — in implementation on branch `v2`** (see "Implementation progress" in section 7). Last updated: 2026-12-11.

Related documents: [Backend digest](../kb/digest.md) · [Glossary](../glossary.md) · [Frontend V2 plan](frontend-v2-plan.md) · [V2 known issues](v2-known-issues.md)

---

## 1. Vision, target audiences, and market positioning

QuizMate V2 evolves the platform from a standalone quiz-and-live-game tool into a **Study Companion & Smart Classroom** connecting **Teachers/Tutors**, **Students**, and **Parents** around a shared **Skill/Knowledge Map**.

### Target audiences and value proposition

- **Teachers & Tutors:** Manage classes or small tutoring groups, author or import curriculum-aligned quizzes and reusable question banks, assign targeted homework (`Practice` or `Exam`), and pinpoint topic-level weaknesses via a Class Knowledge Heatmap.
- **Students (Primary through Higher Education):** Practice alongside school coursework, track mastery per topic and cognitive level, review errors in a **Mistake Notebook**, and complete short **Smart Practice** sessions tailored to weak areas.
- **Parents:** Monitor their children's weekly study time, assignment completion, and topic strengths/weaknesses in plain language via a dedicated Parent Dashboard and Weekly Digest — including **Managed Child Accounts** for younger learners without personal email addresses.

### Market positioning

- **International-first, stage-differentiated:** Supports multiple national/international curricula (`VN-MOET`, `US-K12`, `UK`, `IB`, `General`) and adapts UX across `Primary`, `LowerSecondary`, `UpperSecondary`, `HigherEd`, and `Professional` stages.
- **Greenfield V2 schema:** Because V1 has no production user data to preserve, V2 introduces clean breaking changes on a dedicated V2 branch with a fresh EF Core migration baseline.

---

## 2. Locked-in architecture decisions (10 decisions)

| # | Design axis | Locked-in decision |
|---|---|---|
| 1 | **Multi-country curriculum taxonomy** | Two-layer international model: `EducationStage` (`Primary`, `LowerSecondary`, `UpperSecondary`, `HigherEd`, `Professional`) + optional `Curriculum` (`VN-MOET`, `US-K12`, `UK`, `IB`, `General`) -> `Grade` -> `Subject` -> hierarchical `Topic` tree. |
| 2 | **Knowledge tree governance** | **Hybrid (Official + Custom):** Admins curate official `Curriculum`, `Grade`, `Subject`, and `OfficialTopic` nodes. Teachers/Tutors can create scoped `CustomTopic` nodes under an `OfficialSubject` (for university courses or specialized tutoring) without polluting global mastery analytics. |
| 3 | **Question-level pedagogical tagging** | Every `Question` carries `TopicId` (falling back to the parent `Quiz` primary topic when omitted) and a 4-level Bloom-aligned `CognitiveLevel` (`Remember`, `Understand`, `Apply`, `Analyze`). `Quiz` retains `Difficulty` (`Beginner`, `Intermediate`, `Advanced`) for search and discovery. |
| 4 | **Multi-persona `AppUser`** | Single `AppUser` account supports multiple active personas (`Student`, `Teacher`, `Parent`, `Admin`) backed by `StudentProfile` / `TeacherProfile` and a UI Workspace Switcher. |
| 5 | **Parent-student linking** | Dual `ParentStudentLink` flows: (1) invite-code linking for secondary/high-school students with their own accounts; (2) **Managed Child Account** created by a parent (username + password/PIN, no email required) for primary students, upgradable to a full email account later. |
| 6 | **Question ownership & bank** | `Question` remains owned by `Quiz` to preserve `Draft/Publish` and immutable `PublishedCopy` guarantees. A separate `QuestionBankItem` aggregate supports reusable personal/official questions using **copy-on-use** into quiz drafts and exam-matrix generation. |
| 7 | **Question types & rich media** | Auto-gradable academic suite: `SingleChoice`, `MultipleChoice`, `TrueFalse`, `FillInTheBlank` (normalized multi-accepted answers), `Matching`, and `Ordering`, plus Markdown/LaTeX math and Audio attachments. Manual/AI-graded essays are deferred past Phase 1. |
| 8 | **Focused classroom & assignment** | No heavy LMS bloat (no video lectures, attendance, tuition billing, or class chat). Includes `Classroom` (`JoinCode`, roster, `ClassroomGroup`), `Assignment` (pinning `PublishedCopy`, targeting whole class or weak-student groups, `Practice` vs `Exam` mode, deadlines, shuffle, max attempts), and gradebook. |
| 9 | **Live `QuizSession` integration** | `QuizSession` supports an optional `ClassroomId` (or standalone play). Answers from authenticated students across Solo, Assignment, Smart Practice, and Live Session feed into `StudentTopicMastery` and `MistakeEntry` with source weighting. |
| 10 | **Analytics, companion & AI** | **Deterministic Mastery** computed via Hangfire jobs (`StudentTopicMastery`, Class Heatmap, `MistakeEntry`, Smart Practice). AI focuses on curriculum-aware draft generation, auto-tagging `Topic`/`CognitiveLevel`, and step-by-step explanations. Parents receive Dashboard + In-app/Email Weekly Digest. |

---

## 3. V1 baseline vs V2 target

### Preserved from V1

The core architectural foundations documented in [Backend digest](../kb/digest.md) remain intact:
- **.NET 8 Modular Monolith** (`Domain`, `Contracts`, `Application`, `Infrastructure`, `Api`, `ArchitectureTests`, `IntegrationTests`).
- **CQRS Dispatchers** (`ICommandDispatcher`, `IQueryDispatcher`) with one-line handlers forwarding to internal feature services and `IUnitOfWork` (`UnitOfWorkBase` + `IDbFactory`).
- **`QuizMate.ArchitectureTests`** enforcing dependency direction, DTO purity, handler naming, and read-only query services.
- **Draft/Publish & Version Pinning** (`PublishedCopy` + `PublishedId` pinning on `Result`, `QuizSession`, and now `Assignment`).
- **SignalR `/hubs/websocket` + Redis scale-out** and **Hangfire transactional job flush** (`TransactionalJobFlushInterceptor`).

### Breaking changes in V2

- **Replace `categories` with `curriculum`:** Remove flat `Category` taxonomy; introduce `EducationStage`, `Curriculum`, `Grade`, `Subject`, and `Topic`.
- **Redesign `account`:** Move from `User`/`Admin` to multi-persona (`Student`, `Teacher`, `Parent`, `Admin`), `StudentProfile`, `TeacherProfile`, `ParentStudentLink`, and Managed Child Accounts.
- **Extend `Quiz`, `Question`, and `Result`:** Add curriculum FKs, `TopicId` + `CognitiveLevel` on `Question`, 4 new `QuestionType` values (`MultipleChoice`, `FillInTheBlank`, `Matching`, `Ordering`), LaTeX/Audio support, and `AssignmentId`/`Source` on `Result`.
- **Add new backend areas:** `question-bank`, `classrooms`, `assignments`, and `analytics`.
- **Greenfield EF Core baseline:** Reset migrations on the V2 branch to match the V2 schema cleanly.

---

## 4. Modular monolith area map (10 areas)

| Area | Status vs V1 | Primary responsibilities |
|---|---|---|
| `account` | **Upgraded** | Multi-persona `AppUser`, `StudentProfile`, `TeacherProfile`, `ParentStudentLink`, Managed Child Accounts, auth & profile management |
| `curriculum` | **Replaces `categories`** | `EducationStage`, `Curriculum`, `Grade`, `Subject`, `Topic` (Official + Teacher Custom), localized metadata |
| `quizzes` | **Upgraded** | Draft/Publish & `PublishedCopy`, curriculum classification, `Question` with `TopicId` & `CognitiveLevel`, 6 `QuestionType`s, LaTeX/Audio, AI Draft v2 |
| `question-bank` | **New** | `QuestionBankItem` CRUD, filtering by `Subject`/`Topic`/`CognitiveLevel`, copy-on-use into drafts, exam-matrix generation |
| `classrooms` | **New** | `Classroom`, `JoinCode`, `ClassroomMember` enrollment/approval, `ClassroomGroup` (ability/remedial groups), class gradebook |
| `assignments` | **New** | `Assignment` pinning `PublishedId`, whole-class or group/student targeting, `Practice` vs `Exam` mode, deadlines, max attempts, shuffle, `AssignmentSubmission` |
| `quiz-sessions` | **Enhanced** | Optional `ClassroomId`, support for new `QuestionType`s, emits completion events to feed mastery analytics |
| `results` | **Upgraded** | `AssignmentId?`, `ResultSource` (`Solo`, `Assignment`, `SmartPractice`), grading for 6 `QuestionType`s, emits `ResultSubmittedDomainEvent` |
| `analytics` | **New** | `StudentTopicMastery` (Hangfire aggregation), `MistakeEntry` (Mistake Notebook), Smart Practice generator, Class Heatmap, Parent Dashboard & Weekly Digest |
| `leaderboards` & `websockets` | **Retained / Extended** | Redis leaderboards (de-emphasized/hidden for `Primary` stage in UI); SignalR `/hubs/websocket` extended with assignment and digest notifications |

---

## 5. Core domain model and ERD

```mermaid
erDiagram
    AppUser ||--o| StudentProfile : has
    AppUser ||--o| TeacherProfile : has
    AppUser ||--o{ ParentStudentLink : links

    Curriculum ||--o{ Grade : contains
    Grade ||--o{ Subject : offers
    Subject ||--o{ Topic : structures
    Topic ||--o{ Topic : parent_of

    AppUser ||--o{ Quiz : owns
    Subject ||--o{ Quiz : classifies
    Quiz ||--o{ Question : contains
    Topic ||--o{ Question : tags
    Question ||--o{ Answer : has

    AppUser ||--o{ QuestionBankItem : owns
    Topic ||--o{ QuestionBankItem : tags

    AppUser ||--o{ Classroom : teaches
    Subject ||--o{ Classroom : focuses_on
    Classroom ||--o{ ClassroomMember : enrolls
    Classroom ||--o{ ClassroomGroup : segments
    Classroom ||--o{ Assignment : assigns
    Quiz ||--o{ Assignment : pins_published_copy

    Classroom ||--o{ QuizSession : hosts_optional
    Quiz ||--o{ QuizSession : pins_published_copy

    AppUser ||--o{ Result : submits
    Assignment ||--o{ Result : records_optional
    Quiz ||--o{ Result : pins_published_copy

    AppUser ||--o{ StudentTopicMastery : tracks
    Topic ||--o{ StudentTopicMastery : measures
    AppUser ||--o{ MistakeEntry : collects
    Question ||--o{ MistakeEntry : references
```

### Pillar invariants

- **Curriculum:** `OfficialTopic` nodes are Admin-managed and form the canonical tree for cross-platform mastery. `CustomTopic` nodes belong to a `TeacherId` under an `OfficialSubject` and roll up to the subject level in global reports.
- **Personas & Family:** A `Parent` may only view analytics and assignments for `Student` accounts with an active `ParentStudentLink`. Managed Child Accounts have a parent-controlled recovery path and can be upgraded to independent email accounts later.
- **Quizzes & Question Bank:** `PublishedCopy` rows remain immutable. Editing a `QuestionBankItem` never mutates already-copied quiz questions or historical `PublishedCopy` snapshots.
- **Classrooms & Assignments:** Every `Assignment` pins a specific `PublishedId` at creation time. `Exam` mode hides correctness and explanations until `DueAt` passes (or teacher release), whereas `Practice` mode provides immediate feedback.
- **Analytics & Companion:** `StudentTopicMastery` and `MistakeEntry` are derived asynchronously via Hangfire jobs triggered on `ResultSubmittedDomainEvent` and `QuizSession` completion, never blocking the submission transaction.

---

## 6. Education-stage UX differentiation

| Stage | Target learners | UX & feature adaptations |
|---|---|---|
| **`Primary`** | Grades 1–5 | Visual, encouraging UI with streaks and badges; competitive public leaderboards hidden/de-emphasized; Text-to-Speech question support; Parent-managed child accounts & tight parent oversight. |
| **`LowerSecondary` & `UpperSecondary`** | Grades 6–12 | Exam-prep focus (15-min, 45-min, semester, entrance/graduation exams); step-by-step explanations; Mistake Notebook; topic + cognitive-level mastery breakdown; parent invite-code linking. |
| **`HigherEd` & `Professional`** | University / Certification | Parent flows disabled; focus on course question banks, randomized exam simulation, peer/class sharing, and spaced-repetition mistake review. |

---

## 7. Phased implementation roadmap and definition of done

### Phase 1 — Core foundation (Breaking changes)
- Update [Glossary](../glossary.md) and create greenfield V2 EF Core baseline on the V2 branch.
- Implement `curriculum` (`EducationStage`, `Curriculum`, `Grade`, `Subject`, `Topic` + seed data for `VN-MOET`, `US-K12`, `General`).
- Upgrade `account` (multi-persona, `StudentProfile`, `TeacherProfile`, `ParentStudentLink`, Managed Child Accounts).
- Upgrade `quizzes` and `results` (6 `QuestionType`s, `TopicId` & `CognitiveLevel` on `Question`, LaTeX/Audio fields, updated grading engine) and add `question-bank` (copy-on-use + exam-matrix generation).

### Phase 2 — Classroom and assignment
- Implement `classrooms` (`Classroom`, `ClassroomMember`, `ClassroomGroup`, `JoinCode`, gradebook).
- Implement `assignments` (`Assignment` pinning `PublishedCopy`, `Practice` vs `Exam`, targeting groups/students, deadlines, `AssignmentSubmission`).
- Connect `quiz-sessions` to optional `ClassroomId`.
- Upgrade `IQuizAiService` to accept `Curriculum`/`Grade`/`Subject`/`Topic` context and output `CognitiveLevel` + detailed explanations.

### Phase 3 — Analytics and study companion
- Implement `analytics` (`StudentTopicMastery`, `MistakeEntry`, Hangfire aggregation pipeline from `Result` and `QuizSession`).
- Ship Teacher Class Knowledge Heatmap + 1-click remedial assignment for weak groups.
- Ship Student Skill Map, Mistake Notebook, and Smart Practice generator.
- Ship Parent Dashboard + recurring Weekly Digest job (In-app + Email).

### Implementation progress (branch `v2`)

- **Phase 1:** done (slices 1A–1D, results grading, greenfield `InitialV2` migration).
- **Phase 2:** done (slice 2A classrooms, slice 2B assignments + classroom sessions). `IQuizAiService` curriculum upgrade not started. `Exam` mode hides answers from students until due date or teacher close and refuses attempts once they are revealed.
- **Phase 3:** backend code written; app projects build and `InitialV2` is regenerated with the analytics tables. `analytics` entities, repositories and Hangfire jobs; `api/analytics` (skill map, mistake notebook, smart practice, parent child dashboard, weekly digests) and `api/classrooms/{id}/heatmap` + `remedial-assignments`. Integration tests (`AnalyticsTests`) and `kb/` area docs added; the whole suite passes. Open: email delivery of the Weekly Digest.

Open bugs and unimplemented plan items are tracked in [V2 known issues](v2-known-issues.md).

### Definition of Done (per phase)
1. All `QuizMate.ArchitectureTests` pass without relaxed rules.
2. Integration tests (`QuizMate.IntegrationTests`) cover happy, failure, and validation cases for every new/modified endpoint against Testcontainers PostgreSQL and Redis.
3. `kb/` area docs, `kb/index/kb-index.json`, and `glossary.md` are updated and `python3 tools/kb.py check` passes with zero errors.
