# QuizMate V2 — Phase 1 specification (Core foundation)

Status: **Implemented on branch `v2`** (slices 1A–1E). Last updated: 2026-12-11.

Related: [V2 architecture plan](v2-architecture-plan.md) · [Glossary](../glossary.md) · [Backend digest](../kb/digest.md)

---

## Implementation slices

| Slice | Area(s) | Scope |
|---|---|---|
| **Slice 1A** | `curriculum` | `EducationStage`, `Curriculum`, `Grade`, `Subject`, `Topic` (Official + Teacher Custom) across Domain, Contracts, Infrastructure, Application, Api |
| **Slice 1B** | `account` | `PersonaType`, `AppUser` extensions, `StudentProfile`, `TeacherProfile`, `ParentStudentLink`, Managed Child Accounts |
| **Slice 1C** | `quizzes` | Replace `CategoryId` with curriculum FKs; `Question` `TopicId` & `CognitiveLevel`; 6 `QuestionType`s; LaTeX/Audio; remove `categories` |
| **Slice 1D** | `question-bank` | `QuestionBankItem`, `QuestionBankAnswer`, copy-on-use import into drafts, exam-matrix generation |
| **Slice 1E** | `results` + EF baseline | `ResultSource`, `numeric(8,2)` scores, `result_answers.submitted_payload` JSONB, `IQuestionGrader` strategy, greenfield V2 EF migration |

---

## 1. Area `curriculum` (Replaces `categories`)

### Enums (`QuizMate.Domain/Enums/CurriculumEnums.cs`)
- `EducationStage`: `Primary`, `LowerSecondary`, `UpperSecondary`, `HigherEd`, `Professional`

### Database schema

1. **`curriculums`**
   - `id` (`int`, `pk_curriculums`)
   - `code` (`varchar(32)`, `ux_curriculums_code`, e.g. `VN-MOET`, `US-K12`, `UK`, `IB`, `GENERAL`)
   - `name` (`varchar(120)`), `country_code` (`varchar(2)?`), `description` (`varchar(500)?`), `display_order` (`int`), `is_active` (`bool`), `created_at`, `updated_at` (`timestamptz`)
2. **`grades`**
   - `id` (`int`, `pk_grades`)
   - `curriculum_id` (`int`, `fk_grades_curriculums_curriculum_id` Restrict)
   - `education_stage` (`varchar(32)`, `ck_grades_education_stage`)
   - `code` (`varchar(32)`, `ux_grades_curriculum_id_code`), `name` (`varchar(120)`), `slug` (`varchar(120)`, `ux_grades_curriculum_id_slug`)
   - `display_order` (`int`, `ix_grades_curriculum_id_display_order`), `is_active` (`bool`), `created_at`, `updated_at`
3. **`subjects`**
   - `id` (`int`, `pk_subjects`)
   - `grade_id` (`int`, `fk_subjects_grades_grade_id` Restrict)
   - `name` (`varchar(120)`), `slug` (`varchar(120)`, `ux_subjects_grade_id_slug`), `description` (`varchar(500)?`)
   - `icon` (`varchar(64)?`), `color_preset` (`varchar(32)`), `display_order` (`int`, `ix_subjects_grade_id_display_order`), `is_featured` (`bool`), `is_active` (`bool`), `created_at`, `updated_at`
4. **`topics`**
   - `id` (`int`, `pk_topics`)
   - `subject_id` (`int`, `fk_topics_subjects_subject_id` Restrict)
   - `parent_topic_id` (`int?`, `fk_topics_topics_parent_topic_id` Restrict)
   - `name` (`varchar(150)`), `slug` (`varchar(150)`), `description` (`varchar(500)?`)
   - `is_official` (`bool`), `owner_id` (`int?`, `fk_topics_asp_net_users_owner_id` Restrict)
   - `display_order` (`int`, `ix_topics_subject_parent_order`), `is_active` (`bool`), `created_at`, `updated_at`
   - Constraints: `ck_topics_ownership`, filtered unique `ux_topics_official_subject_slug`, filtered unique `ux_topics_custom_owner_subject_slug`

### API endpoints
- `GET /api/curriculums`, `GET /api/curriculums/{id:int}`, `GET /api/curriculums/{curriculumId:int}/grades` (`[AllowAnonymous]`)
- `POST/PUT/DELETE /api/curriculums`, `POST /api/curriculums/{id:int}/toggle-active` (`[Admin]`)
- `GET /api/grades/{id:int}`, `GET /api/grades/{gradeId:int}/subjects` (`[AllowAnonymous]`)
- `POST/PUT/DELETE /api/grades`, `POST /api/grades/{id:int}/toggle-active` (`[Admin]`)
- `GET /api/subjects`, `GET /api/subjects/{id:int}`, `GET /api/subjects/by-slug/{slug}`, `GET /api/subjects/{subjectId:int}/topics` (`[AllowAnonymous]`)
- `POST/PUT/DELETE /api/subjects`, `POST /api/subjects/{id:int}/toggle-featured`, `POST /api/subjects/{id:int}/toggle-active`, `PATCH /api/subjects/display-order` (`[Admin]`)
- `GET /api/topics/{id:int}` (`[AllowAnonymous]` for official; owner/Admin for custom)
- `POST/PUT/DELETE /api/topics`, `POST /api/topics/{id:int}/toggle-active` (`[Admin]` for official topics)
- `POST /api/topics/custom`, `PUT /api/topics/custom/{id:int}`, `DELETE /api/topics/custom/{id:int}` (`[Teacher,Admin]`)

---

## 2. Area `account` (Multi-Persona & Family)

### Enums (`QuizMate.Domain/Enums/AccountEnums.cs`)
- `PersonaType`: `Student`, `Teacher`, `Parent`, `Admin`
- `ParentStudentLinkType`: `Invited`, `ManagedChild`
- `ParentStudentLinkStatus`: `Pending`, `Active`, `Revoked`

### Database schema
- `AspNetUsers` additions: `default_persona` (`varchar(32)`), `is_managed_child` (`bool`), `preferred_locale` (`varchar(16)`), filtered unique `ux_asp_net_users_normalized_email` (`WHERE "NormalizedEmail" IS NOT NULL`).
- `student_profiles`: `id`, `user_id` (`ux_student_profiles_user_id`), `education_stage`, `curriculum_id?`, `grade_id?`, `learning_goal?`, `created_at`, `updated_at`.
- `teacher_profiles`: `id`, `user_id` (`ux_teacher_profiles_user_id`), `bio?`, `specialization?`, `organization_name?`, `created_at`, `updated_at`.
- `parent_student_links`: `id`, `parent_id`, `student_id?`, `link_type`, `status`, `invite_code` (filtered unique when `Pending`), `invite_expires_at?`, `linked_at?`, `ck_parent_student_links_not_self`, `ux_parent_student_links_active_pair`.

### API endpoints
- `POST /api/auth/register`, `POST /api/auth/login` (`identifier` = email or username)
- `GET /api/auth/me`, `POST /api/auth/me/personas`, `PATCH /api/auth/me/default-persona`, `PUT /api/auth/me/student-profile`, `PUT /api/auth/me/teacher-profile`
- `POST /api/family/invite-codes`, `POST /api/family/links/accept`, `POST /api/family/children`, `GET /api/family/children`, `GET /api/family/parents`, `POST /api/family/children/{studentId:int}/reset-password`, `POST /api/family/children/{studentId:int}/upgrade`, `DELETE /api/family/links/{linkId:int}`

---

## 3. Area `quizzes` (6 QuestionTypes + CognitiveLevel + LaTeX/Audio)

### Enums
- `QuestionType`: `SingleChoice`, `MultipleChoice`, `TrueFalse`, `FillInTheBlank`, `Matching`, `Ordering`
- `CognitiveLevel`: `Remember`, `Understand`, `Apply`, `Analyze`
- `ContentFormat`: `PlainText`, `MarkdownLatex`

### Schema changes
- `quizzes`: remove `category_id`; add `education_stage`, `curriculum_id?`, `grade_id?`, `subject_id`, `primary_topic_id?`.
- `questions`: add `topic_id?`, `cognitive_level`, `content_format`, `audio_url?`, `grading_config` (`jsonb?`).
- `answers`: add `match_text?`, `order_index?`.
- `GET /api/quizzes/{id:int}/take`: preserves ADR 0003 player-facing contract (hides `isCorrect`, `explanation`, `orderIndex`; shuffles `Matching` right items and `Ordering` items).

---

## 4. Area `question-bank` (Copy-on-use & Exam Matrix)

### Schema
- `question_bank_items`: `id`, `owner_id`, `is_public`, `subject_id`, `topic_id?`, `cognitive_level`, `question_type`, `content_format`, `text`, `points`, `time_limit_seconds?`, `image_url?`, `audio_url?`, `explanation?`, `grading_config` (`jsonb?`), `tags` (`text[]` GIN), `version` (`xmin`), `created_at`, `updated_at`.
- `question_bank_answers`: `id`, `question_bank_item_id`, `text`, `match_text?`, `order_index?`, `is_correct`, `index`.

### API endpoints
- `GET/POST /api/question-bank`, `GET/PUT/DELETE /api/question-bank/{id:int}`
- `POST /api/quizzes/{quizId:int}/questions/import-from-bank`
- `POST /api/quizzes/generate-from-matrix`

---

## 5. Area `results` (6 QuestionType grading)

### Enums
- `ResultSource`: `Solo`, `Assignment`, `SmartPractice`

### Schema changes
- `results`: add `source` (`ResultSource`), `assignment_id?`; use `numeric(8,2)` for `score` and `max_score`.
- `result_answers`: make `answer_id` nullable (`NoAction` FK); add `submitted_payload` (`jsonb`); use `numeric(8,2)` for `points_earned`.
- Domain `IQuestionGrader` strategy handles deterministic grading per `QuestionType`.
