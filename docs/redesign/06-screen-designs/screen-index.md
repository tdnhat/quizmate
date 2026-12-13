# Screen index

41 spec (R00–R40, R40 ngoài phạm vi). Template dùng chung được mô tả trong mỗi spec; mockup high-fidelity nằm trên canvas Claude Design và [mockups/](mockups/README.md).

| Screen ID | Route | Screen | Template | Role | Spec | Mockup |
|---|---|---|---|---|---|---|
| R00 | `(global shell)` | App shell: header, rail, drawer | Application shell (T-SHELL) | Signed-in / guest | [S-R00](specifications/R00.md) | ../../04-brand/moodboards/direction-a.html |
| R01 | `/` | Landing | Public marketing page (T-MARKETING) | Guest | [S-R01](specifications/R01.md) | ../../04-brand/moodboards/direction-a.html |
| R02 | `/join/:joinCode` | Join session | Play / live room (T-PLAY) | Guest / Signed-in | [S-R02](specifications/R02.md) | ../mockups/README.md#play |
| R03 | `/quizzes/participate/:sessionId` | Participate (live) | Play / live room (T-PLAY) | Guest / Signed-in participant | [S-R03](specifications/R03.md) | ../mockups/README.md#play |
| R04 | `/account/complete-upgrade` | Complete account upgrade | Auth card (T-AUTH) | Managed child | [S-R04](specifications/R04.md) | ../mockups/README.md#auth |
| R05 | `/login` | Sign in | Auth card (T-AUTH) | Guest (RequireGuest) | [S-R05](specifications/R05.md) | ../mockups/README.md#auth |
| R06 | `/subjects/:slug` | Subject detail | Browse / list page (T-LIST) | All | [S-R06](specifications/R06.md) | ../../04-brand/moodboards/direction-a.html |
| R07 | `/subjects` | Subjects | Browse / list page (T-LIST) | All | [S-R07](specifications/R07.md) | ../../04-brand/moodboards/direction-a.html |
| R08 | `/home` | Home (discover) | Personal home (T-DASH) | Signed-in | [S-R08](specifications/R08.md) | ../../04-brand/moodboards/direction-a.html |
| R09 | `/register` | Create account | Auth card (T-AUTH) | Guest (RequireGuest) | [S-R09](specifications/R09.md) | ../mockups/README.md#auth |
| R10 | `/quizzes` | Quizzes overview | Browse / list page (T-LIST) | All | [S-R10](specifications/R10.md) | ../../04-brand/moodboards/direction-a.html |
| R11 | `/quizzes/all` | All quizzes | Browse / list page (T-LIST) | All | [S-R11](specifications/R11.md) | ../../04-brand/moodboards/direction-a.html |
| R12 | `/quizzes/:quizId` | Quiz detail | Entity detail (T-DETAIL) | All (owner thấy Edit) | [S-R12](specifications/R12.md) | ../../04-brand/moodboards/direction-a.html |
| R13 | `/quizzes/by-slug/:slug` | Quiz detail (by slug) | Entity detail (T-DETAIL) | All | [S-R13](specifications/R13.md) | ../../04-brand/moodboards/direction-a.html |
| R14 | `/quizzes/:quizId/reviews/:reviewId` | Review detail | Entity detail (T-DETAIL) | All | [S-R14](specifications/R14.md) | ../../04-brand/moodboards/direction-a.html |
| R15 | `/family` | Family | Management workspace (T-MANAGE) | Parent / Student / Admin | [S-R15](specifications/R15.md) | ../../04-brand/moodboards/direction-a.html |
| R16 | `/learning` | My learning | Analytics view (T-ANALYTICS) | Signed-in | [S-R16](specifications/R16.md) | ../../04-brand/moodboards/direction-a.html |
| R17 | `/classrooms/:classroomId/heatmap` | Topic mastery (heatmap) | Analytics view (T-ANALYTICS) | Teacher (owner) | [S-R17](specifications/R17.md) | ../../04-brand/moodboards/direction-a.html |
| R18 | `/assignments` | My assignments | Browse / list page (T-LIST) | Student | [S-R18](specifications/R18.md) | ../../04-brand/moodboards/direction-a.html |
| R19 | `/assignments/:assignmentId` | Assignment detail | Entity detail (T-DETAIL) | Teacher / Student | [S-R19](specifications/R19.md) | ../../04-brand/moodboards/direction-a.html |
| R20 | `/assignments/:assignmentId/take` | Take assignment | Focus learning layout (T-FOCUS) | Student | [S-R20](specifications/R20.md) | ../../04-brand/moodboards/direction-a.html |
| R21 | `/classrooms/:classroomId/assignments` | Class assignments | Browse / list page (T-LIST) | Teacher | [S-R21](specifications/R21.md) | ../../04-brand/moodboards/direction-a.html |
| R22 | `/classrooms` | Classrooms | Browse / list page (T-LIST) | Teacher / Student | [S-R22](specifications/R22.md) | ../../04-brand/moodboards/direction-a.html |
| R23 | `/classrooms/:classroomId` | Classroom detail | Entity detail (T-DETAIL) | Teacher / Student | [S-R23](specifications/R23.md) | ../../04-brand/moodboards/direction-a.html |
| R24 | `/question-bank` | Question bank | Management workspace (T-MANAGE) | Teacher / Admin | [S-R24](specifications/R24.md) | ../../04-brand/moodboards/direction-a.html |
| R25 | `/library` | Library | Browse / list page (T-LIST) | Signed-in | [S-R25](specifications/R25.md) | ../../04-brand/moodboards/direction-a.html |
| R26 | `/settings` | Account settings | Settings form (T-FORM) | Signed-in | [S-R26](specifications/R26.md) | ../mockups/README.md#settings |
| R27 | `/quizzes/create` | Quiz studio — create | Quiz studio editor (T-EDITOR) | Signed-in | [S-R27](specifications/R27.md) | ../../04-brand/moodboards/direction-a.html |
| R28 | `/quizzes/:id/edit` | Quiz studio — edit | Quiz studio editor (T-EDITOR) | Owner | [S-R28](specifications/R28.md) | ../../04-brand/moodboards/direction-a.html |
| R29 | `/quizzes/:quizId/take` | Take quiz (solo) | Focus learning layout (T-FOCUS) | Signed-in | [S-R29](specifications/R29.md) | ../../04-brand/moodboards/direction-a.html |
| R30 | `/quizzes/:quizId/host` | Start hosting (transient) | Play / live room (T-PLAY) | Owner / Teacher | [S-R30](specifications/R30.md) | ../mockups/README.md#play |
| R31 | `/quizzes/:quizId/results/:resultId` | Quiz results | Result & report (T-RESULT) | Taker | [S-R31](specifications/R31.md) | ../../04-brand/moodboards/direction-a.html |
| R32 | `/quiz-sessions/:sessionId/host` | Host live session | Play / live room (T-PLAY) | Host | [S-R32](specifications/R32.md) | ../mockups/README.md#play |
| R33 | `/admin/quizzes` | Manage quizzes | Admin data table (T-TABLE) | Admin | [S-R33](specifications/R33.md) | ../mockups/README.md#admin |
| R34 | `/admin/results` | All results | Admin data table (T-TABLE) | Admin | [S-R34](specifications/R34.md) | ../mockups/README.md#admin |
| R35 | `/admin/results/:resultId` | Admin result detail | Result & report (T-RESULT) | Admin | [S-R35](specifications/R35.md) | ../../04-brand/moodboards/direction-a.html |
| R36 | `/admin/curriculum` | Curriculum management | Admin data table (T-TABLE) | Admin | [S-R36](specifications/R36.md) | ../mockups/README.md#admin |
| R37 | `/quiz-sessions/:sessionId/report` | Session report | Result & report (T-RESULT) | Host | [S-R37](specifications/R37.md) | ../../04-brand/moodboards/direction-a.html |
| R38 | `/forbidden` | Access denied | System page (T-ERROR) | Any | [S-R38](specifications/R38.md) | ../mockups/README.md#error |
| R39 | `/404, *` | Page not found | System page (T-ERROR) | Any | [S-R39](specifications/R39.md) | ../mockups/README.md#error |
| R40 | `/__ui` | UI gallery (dev only) | Developer gallery (T-DEV) | Developer | [S-R40](specifications/R40.md) | — |
