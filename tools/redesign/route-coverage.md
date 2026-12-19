# Route coverage

> **History.** Route IDs describe the redesign capture set. Check the [router](../../frontend/src/app/router.tsx) for current coverage.

| Route ID | Route | Verified status | Baseline tests | Redesign tests |
|---|---|---|---|---|
| R00 | `(global shell)` | Verified | BT-04, BT-23, BT-29, BT-34 | RT-R00 |
| R01 | `/` | Verified | BT-03 | RT-R01, RT-F03 |
| R02 | `/join/:joinCode` | Verified | BT-26 | RT-R02, RT-F03 |
| R03 | `/quizzes/participate/:sessionId` | Partially verified | BT-33 | RT-R03, RT-F03 |
| R04 | `/account/complete-upgrade` | Partially verified | — | RT-R04 |
| R05 | `/login` | Verified | BT-01 | RT-R05, RT-F05 |
| R06 | `/subjects/:slug` | Verified | — | RT-R06 |
| R07 | `/subjects` | Verified | — | RT-R07 |
| R08 | `/home` | Verified | BT-20, BT-29 | RT-R08, RT-F01 |
| R09 | `/register` | Verified | BT-02 | RT-R09 |
| R10 | `/quizzes` | Verified | — | RT-R10 |
| R11 | `/quizzes/all` | Verified | — | RT-R11 |
| R12 | `/quizzes/:quizId` | Verified | BT-11, BT-24 | RT-R12, RT-F01, RT-F02 |
| R13 | `/quizzes/by-slug/:slug` | Discovered but unverified | BT-32 | RT-R13 |
| R14 | `/quizzes/:quizId/reviews/:reviewId` | Partially verified | BT-12 | RT-R14 |
| R15 | `/family` | Verified | BT-29 | RT-R15 |
| R16 | `/learning` | Partially verified | BT-25 | RT-R16 |
| R17 | `/classrooms/:classroomId/heatmap` | Verified | — | RT-R17 |
| R18 | `/assignments` | Verified | — | RT-R18 |
| R19 | `/assignments/:assignmentId` | Partially verified | — | RT-R19, RT-F06 |
| R20 | `/assignments/:assignmentId/take` | Discovered but unverified | BT-30 | RT-R20 |
| R21 | `/classrooms/:classroomId/assignments` | Verified | — | RT-R21, RT-F06 |
| R22 | `/classrooms` | Verified | — | RT-R22 |
| R23 | `/classrooms/:classroomId` | Verified | — | RT-R23, RT-F06 |
| R24 | `/question-bank` | Verified | BT-16, BT-29 | RT-R24 |
| R25 | `/library` | Verified | BT-05, BT-21 | RT-R25 |
| R26 | `/settings` | Verified | — | RT-R26 |
| R27 | `/quizzes/create` | Verified | BT-15 | RT-R27, RT-F04 |
| R28 | `/quizzes/:id/edit` | Verified | BT-27 | RT-R28 |
| R29 | `/quizzes/:quizId/take` | Verified | BT-06, BT-07, BT-08, BT-09, BT-10, BT-24 | RT-R29, RT-F01 |
| R30 | `/quizzes/:quizId/host` | Discovered but unverified | BT-31 | RT-R30, RT-F02 |
| R31 | `/quizzes/:quizId/results/:resultId` | Verified | BT-24 | RT-R31, RT-F01 |
| R32 | `/quiz-sessions/:sessionId/host` | Partially verified | BT-17 | RT-R32, RT-F02 |
| R33 | `/admin/quizzes` | Verified | — | RT-R33 |
| R34 | `/admin/results` | Verified | — | RT-R34 |
| R35 | `/admin/results/:resultId` | Verified | BT-19 | RT-R35 |
| R36 | `/admin/curriculum` | Verified | BT-22 | RT-R36 |
| R37 | `/quiz-sessions/:sessionId/report` | Verified | BT-18 | RT-R37, RT-F02 |
| R38 | `/forbidden` | Verified | BT-14 | RT-R38 |
| R39 | `/404, *` | Verified | BT-13 | RT-R39 |
| R40 | `/__ui` | Inaccessible | — | — |
| R41 | `/arcade` | Verified | — | RT-R41 |
| R42 | `/arcade/topics/:topicId` | Verified | — | RT-R42 |
| R43 | `/arcade/sessions/:sessionId`, Recall feedback after a wrong answer | Verified | — | RT-R43 |
| R44 | `/arcade/sessions/:sessionId`, Odd one out | Verified | — | RT-R44 |
| R45 | `/arcade/sessions/:sessionId`, Build it | Verified | — | RT-R45 |
| R46 | `/arcade/sessions/:sessionId`, Find the mistake | Verified | — | RT-R46 |
| R47 | `/arcade/sessions/:sessionId/summary` | Verified | — | RT-R47 |
| R48 | `/arcade/history` | Verified | — | RT-R48 |
