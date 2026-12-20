# Frontend verification history

> Snapshot through `33709c04`. Pending rows and results belong to the recorded revisions. Use the [current checklist](../../verification.md) for new work.

## Aqua Pop P10–P12

Acceptance used agent-browser, Vite on port 3000 and the local API on port 5118. No response overrides or synthetic gameplay events. DEV entry screens were inspected separately and do not count as real sessions.

- P10 · R41–44. Checked admin search, sorting, page size 50, last page, mixed selection, full-page selection, clearing, triggering export for two QA results, drawer and Back with the filter intact. The quiz table has no bulk selection. The results action exports locally with no destructive bulk confirmation or partial API response. The downloaded CSV contained only the two selected rows, #122 at 10/10 and #121 at 0/10, with one header. Created and removed a QA curriculum and grade, created and edited a subject, added a topic, reproduced a duplicate and verified the localized error, focus and retained value. Deactivated the QA subject. Direct access probes for Student, Teacher and Parent reached forbidden. Signing out in another tab removed the Admin table and navigated to login. Signing back in as Student and going Back exposed no Admin records. Student GET /api/results returned HTTP 403 and zero response bytes. An offline Admin search recovered to the expected empty state after reconnect. No supported Admin role removal action was found for live revocation testing.
- P11 · R04–05, R33–36, R46–47. The published prime-number topic included odd-one-out and ordering. Session 2 showed seven correct first attempts out of eight and one corrected retry in history. Checked search, no matches, cleared review queue, selection fallback, undo, exit and resume. Checked Treasure settings, fullscreen, hints, pause on tab switch, map, landscape, save and exit, cancel new game, resume and return. Local topic 5 supplied eight published recall and repair challenges. Session 4 showed 8/8 in both summary and history. Opened Classic through the DEV link. Prototype content was excluded from session acceptance. Before the fix DEV Treasure read the completed campaign. After the fix a DEV run saved on island one, survived reload, and left the campaign at five completed islands and server version 44.
- Treasure Island · Played the first island through a wrong answer, recovery, chest, replay, a perfect run and all three coins. The old reward sentence listed unearned goals. The updated panel showed 1/3, 2/3 and 3/3 across runs. Reload resumed the cloud checkpoint at stage 3. After the last chest the API returned mask 7, three coins and no active run. The dark 400px reward rows measured 5.89 and 10.56 to one for the two foreground colors. Tab reached Next with a 3px outline. Two browser sessions produced distinct local and remote checkpoints. Back preserved both choices and selecting remote opened the server progress. Web Audio created 9, 0, 9 and 0 oscillators over equal play, pause, resume and pause intervals. Completed islands 2–5 through the map, stone switches, deliveries, bridge lanes and ordered sequences. Hazards returned the player to a checkpoint with solved stages retained. The campaign has no terminal loss screen. Tab and Enter opened the final chest. The ending and a subsequent map revisit showed 11/15 stars and 3/15 coins. The API returned masks [7,5,5,5,5], no active run and ended=true. Speaker output was not verified. The first island permits retries after mistakes.
- P12 · Matrix keys R01–50 were sampled at 400×850 and 1280×850 in light and dark. R06 created room 15 once. Its four measurements revisit the resulting host page, so they do not establish four launches. R03 used exhausted attempts, R08 a closed room, R09 a finished room, R10 no token and R18 the unsupported-slug path. All 200 matrix rows matched their recorded destination, viewport and body theme with no horizontal document overflow. The local gallery contains 427 captures including the matrix. This does not establish interaction coverage. Additional samples used 320, 375, 768, 1024, 1440, 850×400 and 640×425. System theme followed browser media changes. A rejected local login returned HTTP 401 with one visible alert. Forced colors and reduced motion were sampled together on the subject and Treasure settings forms. In a dedicated Chrome profile, set Page zoom to 200% and confirmed devicePixelRatio 2 with visualViewport.scale 1. Login, home, results, curriculum, subject dialog, Studio, library and UI Gallery had no horizontal document overflow at 631×284 CSS pixels. Keyboard navigation reached the dialog submit action, validation focused the empty name and discarding returned focus to the opener. Restored zoom to 100%. Switching system theme while Treasure settings stayed open changed the card from white to rgb(18,47,64) and retained focus.
- P10/P12 · At 1262px, searched PR6-Pin, selected Mới cập nhật by keyboard, opened private quiz 48 and returned without edits. Back restored the search, sort and link focus. The four sort options used pointer cursors. With the third option hovered, minimum measured text contrast was 6.75:1 dark and 9.15:1 light. Escape restored trigger focus. Signing out redirected to login with the filtered return URL.
- P11/P12 · Two agent-browser profiles loaded campaign v44. Starting island 1 saved v45. The second profile started island 2 and showed the unsynced warning while the server stayed at v45. After reload, choosing the local replay and continuing saved v46. Both choices originally showed identical reward totals. At 360×640 the revised labels identified island 2 on the server and island 1 locally, each with 0/3 solved. Checked both themes, hover, pointer, a 3px focus outline, Shift+Tab and Enter. Neither button overflowed. Continuing the server choice and reloading resumed island 2 at v47 with the same 11 stars, 3 coins and completed campaign.
- Follow-up fixes (2026-12-20) ·
  - P06: Localized assignment and released-exam conflict/bad-request messages in `shared/api/problem-details.ts` and `useAssignmentAttempt` (with `canStart` / `availability` gating), and normalized offset-form `StartAt`/`DueAt` values to UTC in `Assignment.Partial.cs` (covered by `AssignmentTests.CreateAndUpdate_OffsetDateTimes_PersistsAsUtc`).
  - P09: Guarded Host duplicate `QuizSessionQuestionStarted` pushes by `questionId` in `use-host-session.ts` so `answeredCount` is not reset on repeated events, and added duplicate-event Vitest tests for both Host and Participant.
  - P11/P12: Approved both Arcade visual exceptions (`treasure-cover.css`, `treasure.css`) in [Aqua Pop](../../design-system/aqua-pop.md) on 2026-12-20.
- Remaining hardware/environment-only limits · Physical speakers, real screen reader speech, physical touch/drag, native mobile soft keyboard/autofill, physical QR camera scan, natural seven-day JWT expiry, and local `ConsoleEmailSender` email body omission (upgrade link flows are covered by backend `FamilyTests`). Out-of-scope features not present in the codebase: Studio cover upload, R25 attempt selector, and live Admin role removal. Revert affected consumers first, then shared controls and finally tokens if implicated.

## Aqua Pop P07–P09

Local acceptance used agent-browser with Vite on port 3000 and the API on port 5118. The route sweep covered light and dark at 390 and 1280 px. None of 305 captured states exceeded the viewport at document level. This measurement does not rule out clipping inside scroll containers.

- P07 · Quiz 114 retained answer IDs across six editors, preview and reload. Keyboard and pointer reordering kept focus on the moved handle. Two competing tabs preserved the server winner. The student saw the publication without the newer draft. Restored private visibility. Checked blank validation, type change, deletion, bank search and selection, drawer reload, discard and overlapping matrix rules. Draft 119 retained both generated questions and both imported bank questions after reload. Reproduced a false stale alert after resolving a conflict and republishing. After the fix, two runs kept the real conflict guard and allowed the next save after publication (IDs 122 and 124). Blocking requests to draft 119 in Chromium preserved unsaved edits. Manual retry after unblocking advanced the server version from 199900 to 200016. Checked library duplication and restored item order after touch drag in iPhone 14 emulation. Studio settings had no cover upload control.
- P08 · Classroom 4 covered edit, group, copy, invalid and duplicate join, leave and denied access. Assignment 13 covered no submission, 0/10, 10/10, close and reopen. Checked family linking, managed child creation, child switching and read state. Checked heatmap hover, focus and emulated touch. Missing and zero values also have a component test. Verified the scheduled state across teacher and student at local midnight, late submission display and restoration of the original schedule. With a touched deadline, moving the opening time across it updated the inline error, aria-invalid and save button together for equal, earlier and later values. Submission details exposed aggregate scores without an attempt selector. Upgrade completion, expired invites and timed exam release remain unverified.
- P09 · Room 13 included a signed-in player and two same-name guests. Checked copy actions, re-entry, answer locking, scoring, ties, reconnect and report. The signed-in result remained 42 after reload. In room 14 a guest went offline across a question change. All three screens showed question 2, two participants and 41–42 seconds across sequential captures. Early stop produced matching standings. Physical QR scanning and deterministic duplicate-event delivery remain unverified. No synthetic events or response overrides were used.

## Aqua Pop P04–P06

Used agent-browser against Vite on localhost port 3000 and the local API on port 5118. No mocked API responses in browser acceptance. The initial 202 captures included light and dark at 400 and 1280 px. Follow-up sessions used real local accounts, a throttled static image, a browser limited to local domains for avatar failure, and offline mode for connectivity checks.

### P04

- Checked Landing answer changes, invalid room code, registration, duplicate email, invalid credentials, email and password changes, protected Library return, logout, 403, 404, a long unknown path with heading focus, mobile More, rail, language, theme and development switches. A blocked avatar left a named account button with an initial.
- Reproduced a stale Library after logout in another tab. After the fix the second tab opened login with its Library return URL, then loaded the teacher navigation after the other tab signed in as a teacher.
- Offline navigation to Question Bank previously leaked a stack trace and overflowed by 127 px. Retested the localized error view and its reload action after reconnecting.
- Missing and invalid upgrade tokens, password validation and URL cleanup were exercised. Valid, reused and expired upgrade links remain unverified in a browser. The development email sender logs only metadata. Natural seven-day session expiry, in-place role revocation and native autofill remain open.

### P05

- Checked anonymous, user, student, teacher, parent and admin access to Library, public quiz 8, private quiz 65 and report 2. Only the session host saw the report. Tested onboarding, filters, sorting and Back, failed review links, keyboard stars, review creation, edits and deletion. Library pagination showed item 21 of 21 and results 21–40 of 84. Created 21 temporary public quizzes through the API. Both Browse and the subject page showed items 13–22 on page two. Removed the temporary set and verified cleanup.
- Verified save and unsave across Home, Browse, Detail and Library, including reload, hover and focus. A failed save during local API restart preserved the original action and a retry succeeded.
- Checked public and private badges, draft 67, published quiz 65 with pending edits, archive, disabled host action, reactivation and canceled deletion. A missing cover returned 404 with the SVG still present. A slow WebP kept its 64 px slot until loaded.

### P06

- Quiz 59 covered five types, drag cancellation, keyboard movement, matching clear and reselect, flags and navigation. Double submission produced one HTTP 201. Quiz 8 covered single choice, blank, wrong, pass and retry. Result 107 showed two partially correct answers. Untimed practice 17 restored its flag and choice after saving and reloading Home.
- Quiz 65 warned at 19 seconds remaining and auto-submitted at one minute. Result 118 showed completion without a threshold. Dismissing a timed reload kept the answer. Confirming started a fresh attempt as only untimed practice supports resume.
- Exam 11 produced restricted result 117 with no score, answer, verdict icon or mascot. Practice 12 recovered after an offline submission and recorded one result. A second attempt was blocked. Released exam 2 denied another attempt. Its API error still appears in English in the Vietnamese UI.
- Exercised long text, valid and malformed math, a large image and a missing image with retry. An emulated iPhone tap selected the radio. Physical touch and drag remain unverified.

### Checks

Frontend build, ESLint and Tailwind passed. All 510 tests in 109 files passed with a 15 second timeout after an earlier Studio timeout. The backend built with no warnings. Run the integration suite on .NET 8. A forced .NET 9 roll-forward failed on TestServer PipeWriter compatibility. The .NET 8 rerun passed all 762 tests.

During local setup the assignment API returned 500 for an offset-form due date. A UTC timestamp with a Z suffix worked. This is a separate assignment API issue.

## Aqua Pop · Shared foundation

Baseline frontend 1afc785b, Docker API image 1b955f179b02, localhost ports 3000 and 5118. Browser acceptance used agent-browser with real local accounts and no response interception. Gallery contains built-in examples and is used only for visual checks. See the [phase plan](https://github.com/tdnhat/quizmate/blob/33709c043148203b118ec2e89ebee0dd4d4dbca0/docs/aqua-pop-rollout.md) and [route matrix](aqua-pop-coverage.md).

| Phase | Observed | Remaining coverage |
| --- | --- | --- |
| P00 | Guest, Student, Teacher, Admin, Parent and a new three-persona account. Local Arcade topic 3, session 1, eight challenges completed and visible in history. Managed child created and upgrade request accepted (204). | The local console sender omits the email body. Valid, consumed and expired upgrade links still need a delivery environment. |
| P01 | All 28 combinations of seven tabs, light/dark and 400/1280px matched primary, brand-default and focus (#007595 / #21D4EB). System theme switched with Create class open, retaining focus and updating its 2px outline. No document overflow on login at 320, 375, 768, 1024 and 1440px. | Route-specific checks continue with their owning phases. |
| P02 | Login button edge changed from 3px to 1px and moved 2px. Reduced motion removed travel. Pointer on enabled controls, text on identifier, not-allowed on disabled action and locked registration role label. Required-field and HTTP 401 feedback appeared. Bookmark tooltip appeared on hover and keyboard focus in both themes. Registration double-click sent one POST. Pending saves were checked across a network pause on cards and detail. | Native autofill and a mobile soft keyboard require device checks. Pausing the network exercises a queued operation, not a delayed in-flight HTTP response. |
| P03 | Create class focus moved from name to description and returned to trigger. Two Escapes in Studio returned to grade then settings trigger. Fourteen visible admin popups fit within the right viewport edge. Offline pagination resumed at rows 21–40 of 109. Skills, reviews and Live report bars measured 12px. Verified two simultaneous polite notifications and real HTTP 409 recovery. | Actual screen-reader speech remains unverified. The accessibility tree and axe results only cover markup. |

### Regression procedures on local data

- On a saved quiz card, pause connectivity with agent-browser, double-click the bookmark, confirm it is disabled, then restore connectivity in a finally block. Count only POSTs to the toggle endpoint. Before the fix the browser sent two (200, 409). After the fix it sent one (200), and reload preserved the result. Repeat from the detail page, then click once after settlement to verify that the control unlocks. Restore the original saved state.
- Perform save then unsave after the first action settles. Both notifications should coexist without overlapping, newest at the bottom, each with role status and aria-live polite. Both should disappear. The managed-child menu and upgrade dialog had zero axe violations. The menu had one incomplete check.
- In two tabs open the same private QA draft. Save title A in the first tab and B in the second. The API returned 200 then 409. The second tab displayed one conflict banner. Reloading the draft restored A. No quiz was published.
- For Arcade use the approved eight-item batch from the repository against a local Grade 6 mathematics topic. Check the summary and history agree. Avoid importing the same revision twice.

Frontend build, lint and Tailwind guardrails passed. Vitest passed 506 tests in 108 files with two workers on rerun. The preceding run missed one host answer-count event. These repository tests include test doubles and are separate from browser acceptance. Real Live session 12 advanced from 0/2 to 1/2 to 2/2 and finished with scores 15 and 0. The student header still showed one participant while the host, guest and final ranking showed two. Track this separately under P09.

> **Current checklist and historical evidence.** Each result applies to its recorded build, environment, data and viewport. Treat unverified rows as pending. See [verification guidance](../../../frontend/README.md#verification).

## Authoring and navigation follow-up

Vitest covers repeated invalid saves, group description, focus, Space selection, suppressed writes, the single Library create action and empty skill map. Vite emitted the two-column Library rules below 30rem. Browser transport was unavailable for post-change visual verification. Recheck 400 and 1280 px, actual scroll position and screen reader announcements.

## Aqua Pop · 2026-12-19

Verified `/__ui?tab=aqua` in the browser at 400 × 850 and 1280 × 900 CSS px in light and dark themes. At 400 px the original layout already stacked, but the tab strip required 848 px. The replacement menu supports Enter, arrows and Escape. The previous 768 px split reduced the question to 392 px. It now stays stacked at that size (689 px with the scrollbar). At 1280 px the two columns measure 648 and 288 px.

Checked Tab, Space, Enter, correct and wrong feedback, retry focus, sample switching and menu focus return. Sampled result text contrast reached at least 5.03:1 in light and 6.64:1 in dark. Rechecked the teal palette, hints and keyboard navigation. Verified Feedback at both widths and themes. Badge and alert title contrast was 12.18:1 light and 10.56:1 dark. Error copy measured 5.40:1 and 6.64:1. Tab and Enter activated inline retry, and the network error heading received focus. The expanded targeted run passed 158 tests in 33 files.

Checked localized password visibility controls without submitting. On the local quiz detail page, the leaderboard heading fit on one line at 1280 and 400 px. Checked keyboard focus between review actions. Empty owned quizzes, bookmarks and question bank hid pagination. The new question dialog had no selected choice and was cancelled. A session rerender test reproduced stale setup with duplicate keys and passed with distinct keys. No live profile or question writes were exercised.

Remaining checks follow.

- Gallery · save, check Vietnamese diacritics at 200% zoom and reduced motion.
- Browse · verify cards with and without thumbnails, keyboard focus, save actions and navigation in the header and mobile menu.
- Solo and live · verify long answers, multiple selections, locked inputs, partial credit, delayed answers and time bonuses. Verify the results page hides scores until release.
- Arcade · verify feedback focus and retry. Check toast placement above mobile navigation.

## Arcade · Visual regression

2026-12-14 · [Reproduction steps](../../../tools/redesign/README.md)

- Compared the 40 existing screens at three sizes against `main`. With `VITE_ARCADE_PRACTICE` off, all 120 screenshots matched. With it on, 33 tablet and desktop screenshots changed only inside the navigation, where the Arcade item is added.
- Added Arcade rows `R41`–`R48`: home, topic, a Recall turn reopened on its feedback, Odd one out, Build it, Find the mistake, summary and history. All 24 captures passed with no overflow, axe findings, missing fixtures or page errors. The 40 existing routes still matched after the fixture change, and `flows.cjs` passed.
- Fixed: the summary showed a Recall statement with its raw `___`. It now draws a line that screen readers read as "blank". Only `R47` changed on recapture.
- Mobile layout: the session page now has a sticky header and a sticky bottom action bar. Rechecked `R41`–`R48` at 390, 768 and 1440 and in an extra 320px pass: no overflow, axe findings or page errors. A review word squeezed a half-width answer tile at 320px; it now wraps below the answer.
- Bottom navigation: labels stay on one line instead of breaking mid-word. At 390px all five fit, and at 320px Assignments and My learning end in an ellipsis. Recapturing all 48 routes changed only the phone-size bottom bar.

## Redesign M9 · Visual regression and frontend acceptance

2026-12-13 · [Reproduction steps](../../../tools/redesign/README.md)

- Checked 40 screens at three sizes using synthetic API responses. No horizontal page overflow, reported axe violations or uncaught exceptions. Independent captures matched 119 JPEGs exactly. The tablet review error screen passed the documented pixel tolerance.
- Fixed heading order and card link names. Verified the stretched link activates at the card edge and its parent displays a keyboard outline of at least 2 px. This resolves the focus removal warning from the UI review. Added assignment title and deadline to the attempt header. Replaced SignalR negotiation details with user-facing copy and removed the duplicate host polling notification.
- Checked all 54 contrast pairs after removing transitional CSS variables. Vitest passed 208 tests in 51 files, Tailwind passed 303 files, ESLint reported six Fast Refresh warnings and no errors. Build passed with a large chunk warning. KB checks passed.
- 34 acceptance cases passed, 16 remain partial and 6 are blocked. Manual keyboard coverage, live sessions, persisted publishing and assignment delivery remain open. The legacy quiz slug endpoint returns HTTP 410.

## Redesign M8 · Responsive layout and accessibility

2026-12-13 · M8-01 and M8-02 · Local automated checks

- Ran Chrome via Playwright against Vite on 127.0.0.1 with reduced motion and axe-core WCAG A/AA tags through 2.2 plus best practices. Used 390×844, 768×960 and 1440×960. The matrix covered all 40 entries in `kb/frontend/routes.json`, including an unknown path for the wildcard. Used numeric IDs, join code 123456, guest auth pages and a simulated multi-role account. Requests outside the local frontend were intercepted. Most data requests returned simulated 404 responses, so many checks exercised recovery screens.
- After allowing for the query retry and rerunning the quiz after fixing its accessible name, all 120 route and viewport pairs kept their expected path with zero document overflow, uncaught page errors or axe violations. The first pass caught missing main landmarks and headings. The brand link overlapped the temporary focused skip link during an initial scan. Activating the skip link with Enter moved focus to main in all 48 observed cases. Scanned the settled page after that transition.
- On a sample quiz with a long title, pressing 1 selected an answer. Enter on the focused question map trigger opened the dialog. Escape restored focus and the count showed 1 / 1. The open dialog passed axe at each width.
- Additional classroom fixtures included a long student name and 14 columns, with missing and zero mastery represented separately. ArrowRight moved both focused table regions by 40 px at all widths. No page overflow or axe violations in those six checks.
- Checked 54 token combinations on default, page and muted surfaces in light and dark mode. Minimum text contrast was 4.59 to 1 in light mode and 4.78 to 1 in dark mode. Focus and control borders reached at least 3.03 to 1.
- Vitest passed 208 tests across 51 files with 1–3 workers. ESLint passed with six Fast Refresh warnings. Tailwind guardrails passed for 303 files. Production build passed with a large chunk warning. The unslop review of 382 files retained the default avatar check, personalized greeting, radio and swatch indicators, and motion-safe indeterminate progress.
- Remaining acceptance covers populated routes with representative roles and live sessions, manual keyboard traversal, visual checks in both themes and performance profiling. Automated samples alone do not establish WCAG conformance.

## Redesign M4 · Public pages and authentication

2026-12-13 · M4-01 and M4-02 · Source review

- The landing page uses interactive examples and catalog search in place of screenshots from earlier versions. Only the landing ticket automatically submits a pasted six-character code. Other join forms retain manual submission.
- Added coverage for the Studio return URL, grouped and invalid join codes, sample question feedback, catalog search, password visibility, autocomplete and persona descriptions. Project tests, lint, type checking and builds have not run.
- The unslop source scan covered 22 files with no findings. Vite served the 18 changed application files over localhost during implementation. The browser access host was unavailable. Layout, interaction and performance remain unverified.
- RT-R01 — At 390 × 844, verify that the full ticket is visible before scrolling. Check focus order, paste, invalid input and both signed-in and guest creation links. Check 768px and 1440px in both themes.
- RT-R04, RT-R05, RT-R09 and RT-F05 — Check expired upgrade links and navigation to Family, sign-in return URLs, password autofill, error recovery, multiple personas and default role changes. Verify the full form remains scrollable with the on-screen keyboard open.

## Redesign M7 · Teaching, learning, family and administration

2026-12-13 · M7-01 through M7-05 and BE-02 · Source and contract review

- Traced Result.GetAllResults and Result.GetResultById through quizzes.api.ts and the query hooks. Admin results use the projected display name. Personal results and the retry flow use the same detail read without rendering an admin label. The new property is optional, with a numbered fallback for older API responses. No database change is required for BE-02.
- Regenerated the KB, including earlier retry metadata. All 150 frontend HTTP calls matched. The unslop source scan reported no findings across 39 files. Vite returned HTTP 200 for 34 changed application files. Browser rendering, interaction, performance, lint, type checking, builds and project tests remain unverified.
- Added cases for admin and regular-user responses, missing names, tablet metadata and links, deadline groups, learning feedback, score zero versus missing data, unanswered questions and the exact 35% boundary.
- RT-F05, RT-F06 and R15–R23 — Check teacher and student classroom links and breadcrumbs, archived classes, assignment deadlines across pages, optional subject selection, processing, heatmap contrast and family actions. Check the settings unload warning and per-section saves on R26.
- R33–R37 — Verify responsive rows at 390px and 768px and tables at desktop width. Check every question type in personal and admin reviews, withheld answers, and report links. Include unanswered responses in the denominator. Only flag rates strictly below 35% and leave missing rates unflagged.

## Redesign M6 · Creation

2026-12-13 · M6-01 through M6-03 · Source review

- Reviewed Studio, Question bank, Library and the compact application shell. The unslop review covered 20 source files. Vite served all 17 changed application modules over localhost with HTTP 200.
- Added cases for keyboard reordering, an edit arriving during autosave, matrix preview filters, session grouping and pagination. Project tests, lint, type checking and builds await an explicit request. Browser interaction and visual checks remain open.
- RT-F04, RT-R27 and RT-R28 — Check an existing quiz and a new draft. Pause for two seconds, edit during a slow save, navigate to another question, reorder via keyboard and drag, and follow validation links. Exercise conflicts, AI generation, bank import and publishing. Verify the save bar leaves focused fields visible.
- RT-R24 — Restore and clear the subject, change scope and criteria, and compare per-rule counts with bank results. Overlapping rules can match the same question. Confirm the drawer scrolls once and warns before discarding edits.
- RT-R25 — Check the tab strip at 390px, multiple rooms for the same quiz, report links and pagination across more than ten quizzes. Check all affected screens in both themes at phone, tablet and desktop widths.

## Redesign M5 · Learning and live sessions

2026-12-13 · BE-01 and M5-07 · Source and contract review

- Reviewed Result.SubmitQuiz, Result.GetResultById, Result.GetMyResults and Result.GetAllResults with the KB. Deploy the migration and API before enabling the frontend.
- Added coverage for the original publication, wrong answers only, a skipped retry question, foreign results, invalid versions, repeat chains, score totals, learning processing and ranking. The frontend cases check eligibility and removal of grading fields. These tests have not been run.
- Static backend convention checks passed. The migration designer and model snapshot have matching model bodies. UI review reported no findings across ten retry files. Eleven local Vite requests returned HTTP 200. No migration was applied.
- Pending RT-F01 and RT-R31 checks include review after republishing, Library links, My learning after processing, and unchanged completion counts and ranking. Verify deployment with a local PostgreSQL database before release.

2026-12-13 · Source review for M5-01 through M5-06

- R20 and R29 share a full-height attempt with a persistent action bar. Check timer expiry, offline submission recovery, flagging, review, Escape and the leave guard. A–F and 1–6 select choices. F flags a question unless it selects option six, in which case Shift+F flags it. Inputs and dialogs keep their own keyboard behavior. Shortcuts can be disabled in the question map.
- R31 and R35 retain the original question numbers when showing incorrect answers first. Check hidden exam totals, partial credit, the passing marker and student labels for all answer formats in Admin.
- R02, R03 and R32 share a play header. Leaving the page keeps the session open. Check projected code, copy feedback, zero and one participant, Start, answering, reconnect and host controls with two clients. No SignalR contract changed.
- R08 uses the existing assignment pages, recent results and hosted sessions. Check deadlines across pages, timezone display, multi-role ordering, hidden empty blocks and grade selection. R06, R07, R10 and R12 cover role-specific actions, grade groups and unique quizzes. R11 already synchronizes filters with the URL and provides Clear filters.
- Added regression cases for choice shortcuts, text input, review and assignment priority. No project build, lint or test run was requested. Browser access was unavailable. Verify rendering at 390, 768 and 1440px before acceptance.
- The UI detector scanned 35 files. Retained the personalized greeting flagged by the detector because R08 explicitly requests it. Vite returned HTTP 200 for 35 local requests including the entry page, CSS and changed application modules. These checks do not verify rendering or runtime behavior.

## Redesign M3 · Shell and navigation

2026-12-13 · Source and asset review · M3-02 through M3-05

- The shell withholds guest links and route content during initial session resolution, including a paused request with a token and no user. The guard still uses its original loading flag. Check a slow reload, offline recovery, an expired token and a background refetch with a cached user.
- The 56px header has a compact join form. Check joining with the keyboard and returning from guest login with the query string intact. Revisit R15–R19, R21–R23 and R33–R34 after switching tabs. Verify fresh data, retained filters and error retries. The two Admin pages retain manual refresh in the actions menu.
- Check RT-R00 at 390, 768 and 1440px. Verify four destinations plus More for each persona, including a multi-role account with a saved default. Check focus containment, Escape and focus restoration. Confirm that opening the tablet drawer leaves desktop preferences intact. On small screens guests, Studio, attempts and host screens use a header menu to keep fixed actions clear.
- Inspected the 16px and 32px favicons and the 512px app icon. Calculated contrast using the theme tokens on the surface and page backgrounds. The glyph ranges from 5.13 to 5.28 in light mode and 8.81 to 9.78 in dark mode. The wordmark ranges from 15.25 to 15.69 and 13.56 to 15.05 respectively. Designer approval and RT-X02 remain open.
- Added regression cases for session resolution, persona selection, drawer interaction and tablet preferences. Updated the classroom approval case to simulate tab visibility. No project tests, lint or build were run.
- The UI detector reported zero findings across 36 changed source and test files after the reduced-motion fix. The local Vite server returned HTTP 200 for 41 requests covering the entry page, assets, CSS and changed application modules. Confirmed the generated mask rule references the SVG. Browser access was unavailable, so rendering and interaction checks remain pending.

2026-12-13 · Source review · M3-01

- Applied the approved Q4 sitemap to the rail and drawer. Student-only accounts find Classrooms and Family in Learn. Teacher, Parent and Admin accounts have a Teach group with authorized destinations. Desktop Settings and Log out remain in the user menu.
- Used R00 sizing where the component guide differs. Check 232px expanded at 1440px and 64px collapsed at 768px and 1024px. Tablet toggling must leave the saved desktop preference unchanged.
- Added regression cases for guest and multi-role visibility, unique icons, route boundaries, current links and accessible names after collapse. No builds or project tests were run.
- Verified the installed Lucide exports. Removed four layout transitions flagged by the detector. The remaining finding in seven files is the existing Sparkles export in `src/shared/icons/index.ts` used by Quiz Studio outside this scope.
- Vite served `/subjects`, `/quizzes` and the changed modules with HTTP 200. Browser access was unavailable. Pending RT-R00 in both themes at 390/768/1440px, including drawer targets, Skip to content, focus and tooltips, keyboard collapse and a single current link on `/quizzes/create` and nested pages.

## Redesign M2 · Shared controls

2026-12-13 · Source review · M2-07

- Reviewed assignment, classroom, library and curriculum menus and confirmations. Destructive items appear last. Classroom deletion requires the displayed name. Failed requests retain the dialog and show the error alongside the original warning.
- Added or updated regression cases for permissions, cancellation, classroom name matching, focus return, rejection and retry, archiving and pending deletion. No project tests or builds were run.
- The detector reported no candidates across 55 changed frontend files for M2-05 through M2-07. Vite served `/__ui?tab=actions` with HTTP 200. Browser access was unavailable. The Geometry example in the gallery simulates deletion locally.
- Pending at 390px, 768px and 1440px in both themes. Check keyboard navigation and Escape, focus return, long names, disabled actions and touch targets. On RT-R19 check learner and manager views. On RT-R23 check active and archived classes, group deletion and name entry. On RT-R25 check quiz archive and delete separately. On RT-R36 check curriculum, grade, subject and nested topic menus. Use disposable local fixtures for successful deletions.

2026-12-13 · Source review · M2-06

- Quiz and review details now handle missing content, denied access and connection failures separately. Suppressed the global error toast for queries with local feedback. Reviewed empty assignment, family, report and admin lists.
- Added regression cases for a single quiz 404 request without a toast, review retry and recovery, forbidden reviews, system heading focus and navigation. No project tests or builds were run.
- The detector reported no candidates in 36 changed frontend files across M2-05 and M2-06. Vite served `/__ui?tab=feedback`, `/forbidden` and `/404` with HTTP 200. Browser rendering was unavailable.
- Pending at 390px, 768px and 1440px in both themes. For RT-R12 and RT-R14, check the 404 exit link, 403 Home link and offline retry without a second notification. For RT-R38 and RT-R39, verify initial H1 focus, Home and Back. In Family reports, check that Include read reports resets page and unread status while retaining the selected child.

2026-12-13 · Source review · M2-05

- Reviewed Library results and hosted sessions, admin quizzes and attempts, and curriculum subjects. A phone row keeps its title, status, labelled metadata and either one primary link or independent controls. The table uses scoped headers and wrapping cells at 768px and above.
- Added regression cases for link focus, table headers, metadata, loading and empty states. The UI detector reported no candidates across 11 files. No project tests or builds were run.
- Browser verification pending. At `/__ui?tab=data` check long titles, menu focus and pagination at 390px, 768px and desktop. Confirm the list switches to a table at 768px. Check both themes and 200% zoom.
- At 390px verify no horizontal scrolling on RT-R25 (View result, View report, Resume session), RT-R33 (edit quiz), RT-R34 (hidden grades and return to the current page) and RT-R36 (reorder and row menu). At 768px check that Topics, Status and Actions remain visible together.

2026-12-13 · Chrome · M2-04

- Inspected two compact subject cards and a long Vietnamese quiz row at `/__ui?tab=lists` in dark mode. Tab moved through each subject link, the quiz link and Save. Space toggled Saved without opening the quiz.
- In light mode at 500% zoom the title wrapped to two lines with actions below. Removed bottom padding from clamped text after seeing part of the next line.
- Reviewed the shared cards, rows and consumers. The detector found no candidates in 15 files. Extended the link and keyboard regression case for both layouts with and without thumbnails.
- Authenticated routes and exact device widths remain unverified. No project tests or builds were run.

2026-12-13 · Chrome · M2-03

- Opened `/__ui?tab=feedback&source=home`. Home selected Form controls, Right selected Quiz results and End returned to Feedback. Each panel matched the URL and retained `source=home`.
- At 500% browser zoom the final tab scrolled into view within the strip. Moved the gallery focus outline inside the scroll area after observing clipped edges.
- Reviewed the Teaching permission check, manager-only heatmap link and the existing differences in query handling between Library, Classrooms and Curriculum. The detector found no candidates in 14 files.
- Added a Library deep link and keyboard regression case. Authenticated flows and exact device viewports remain unverified. No project tests or builds were run.

2026-12-13 · Chrome · M2-02

- Verified the shared heading and theme controls on `/__ui`. The dark busy button retained a full-contrast label and spinner.
- On `/quizzes`, Chrome exposed a Breadcrumb navigation landmark and Explore Quizzes heading. The heading and description fit at 100% and 400% zoom. The local API was unreachable. Only the error state rendered. Repeated error panels and the connection toast remain for M2-06.
- Source review covered AppLayout content headers, the 960 px reading width and the 1280 px data width. Loading-only redirects and error-only branches retain their state components. The detector flagged the existing labeled AI generation icon in Studio, which is unrelated to heading layout.
- Still pending authenticated routes, data-loaded states, exact phone and tablet viewports, project lint, builds and tests.

2026-12-13 · Chrome · local `/__ui` · M2-01

- In dark mode, tabbed to Curriculum, saw “Choose curriculum”, then selected World History with Enter, End, Enter. Entering “Tiếng Việt” cleared the title error.
- Preview save disabled both buttons and retained the label and button width in light mode. Turning the switch off enabled Reset, which restored the placeholder and required message. Increased busy label contrast after review.
- The review detector flagged the selected radio indicator and TagInput's inner outline. The indicator communicates selection and the enclosing field draws the focus outline.
- Added regression cases for empty options and busy buttons. Project tests, lint and build were not run. Check the actual Studio, matching question and administration forms with data before release.

## Redesign M1 · Foundations

2026-12-13 · Chrome · local development gallery (`/__ui`). The gallery activates
the new aliases on the document root so portalled dialogs share the theme.
Other routes retain the previous defaults. Keep Inter as fallback until font QA.

| Scope | Observed | Still open |
|---|---|---|
| M1-01 · RT-X02 | Switched between Light and System (dark). Primary buttons, form controls and sample results changed together. Calculated light/dark contrast from the JSON palette was 5.28/8.36 for primary button text and 3.32/3.76 for control borders on the page background. | Check computed contrast across component states and surfaces. |
| M1-02 · RT-X03/04 | Vietnamese caption, question and answer had visible accents. The header and score reflowed at 200% zoom. At 400% the theme selector fit below the introduction. | Measure CLS below 0.05, check 12–48 px and long titles at exact target viewports. Browser zoom does not replace device QA. |
| M1-03 · RT-X01 | In dark mode, Tab focused Open FormDialog, Enter opened it with visible focus on Name, and Escape closed it. | Check reduced motion with the OS preference enabled and focus across routes. |
| M1-04 | The 16 px notebook grid was confined to the sample result band in both themes. | Review actual route placements as screens migrate. Follow CR-09 in the design system consistency rules. |

The review detector found no remaining candidates in the gallery and two stylesheets.
Project lint, tests and build were not run. Cross-route RT cases remain open.

## Shared controls with ui-sdk

2026-12-13 · Codex · local working tree based on `b06d699` · Chrome. The registration checks used the public page without submitting it. The dialog checks used an isolated preview of the shared components.

| Action | Desktop, 1280 × 812, light | Phone, 375 × 812, dark |
|---|---|---|
| On Register, add Teacher, open Default role, press End and Enter, then remove Teacher and add Parent. | Teacher selected, then Student restored. No horizontal overflow. | Teacher selected, then Student restored. No horizontal overflow. |
| Open a dirty FormDialog, press Escape, then choose Discard. | Centered 512 px dialog. Focus moved from Name to Cancel, then back to Edit. | Full-screen dialog. Focus moved from Name to Cancel, then back to Edit. |

## P0 integration baseline

Application revision `69c541e`, inventory recorded 2026-12-13. Fixture: [V2Baseline](../../../backend/QuizMate.IntegrationTests/Infrastructure/V2Baseline.cs). Use separate browser profiles for host and guest. Use synthetic data and redact tokens and personal details. Each result cell should include date, tester, tested revision, observed behavior and evidence. Record failures before applying P1 changes. HTTP paths below use the `/api` prefix.

| ID | Actor and action | Request or event | Expected | Desktop actual | Phone actual (375 × 812) |
|---|---|---|---|---|---|
| P0-1 | Owner signs in by email and reloads | POST auth/login, GET auth/me | Same account and return route after reload | Not run | Not run |
| P0-2 | Owner saves a six-type draft, edits and reopens it | POST quizzes/drafts, PUT and GET quizzes/{id}/draft | Same draft ID, six types and grading settings preserved | Not run | Not run |
| P0-3 | Owner validates and publishes the draft | GET quizzes/{id}/publish-validation, POST quizzes/{id}/publish, tracking or push | Finished publication, published ID available | Not run | Not run |
| P0-4 | Signed-in user takes the published quiz solo with one partial answer | GET quizzes/{id}, POST results, GET results/{resultId} | Correct published ID, no assignment, fractional score survives reload | Not run | Not run |
| P0-5 | Host opens live session, guest joins by code and answers | POST quiz-sessions, then POST guest-tokens, join and answers under that session | Host sees one participant and their answer is accepted | Not run | Not run |
| P0-6 | Host and guest interrupt and restore network separately | SignalR reconnect, POST host-subscription or join under the session | Same participant, next question arrives, no duplicate response | Not run | Not run |
| P0-7 | Host ends session and reopens report from history, unrelated user tries same URL | GET quiz-sessions/mine and quiz-sessions/{id}/report | Counts match opened questions, unrelated user receives no report data | Not run | Not run |

## P1 accounts and personas

Use a different browser profile for each actor. Record date, revision and observed results separately on desktop and phone.

| ID | Actor and action | Expected | Desktop | Phone |
|---|---|---|---|---|
| P1-1 | Existing account signs in with email, then username from a protected URL | Both send identifier, preserve returnUrl and show the same account | Not run | Not run |
| P1-2 | Register Student + Teacher, select Teacher as default, remove Teacher, add Parent | Default returns to Student. Register sends personas [0,2] and defaultPersona 0. No Admin option | Not run | Not run |
| P1-3 | Student activates Teacher in Settings, makes it default and signs in again | Activation renews token. Both profiles remain available. Menu shows Teacher. Admin-only route stays blocked | Not run | Not run |
| P1-4 | Student changes curriculum and education stage, selects a grade, saves a goal and reloads | Dependent grade clears on parent change. Saved selection and goal survive reload. Retry works on lookup failure | Not run | Not run |
| P1-5 | Teacher edits organization, specialization and bio, saves and reloads | Updated fields persist. Failed save retains edits and shows error | Not run | Not run |
| P1-6 | Managed child signs in by username and edits display name without email | Email stays null. No role activation or teacher profile controls | Not run | Not run |
| P1-7 | Log out and sign in as a different account in the same browser | Previous private data and role controls are absent | Not run | Not run |

## P2 curriculum, grades and topics

Use synthetic records. Capture the revision, actor, date, actual result and evidence for each viewport.

| ID | Actor and action | Expected | Desktop | Phone |
|---|---|---|---|---|
| P2-1 | Admin creates a curriculum, grade, subject and topic, then edits the curriculum code and grade stage | Detail loads before editing. Reload preserves each change. The subject belongs to the selected grade | Not run | Not run |
| P2-2 | Admin deactivates a grade and curriculum, reloads each management tab and reactivates both | Inactive records remain manageable. Public and non-admin reads exclude them even with includeInactive=true | Not run | Not run |
| P2-3 | Admin attempts to delete a curriculum with dependent grades, then deletes an unused one | Confirmation precedes DELETE. Dependency error keeps dialog open. Successful delete refreshes lists | Not run | Not run |
| P2-4 | Teacher opens My topics on a subject, creates and edits a personal topic, then checks Studio | Official topics are read-only here. Own topics are distinguished and usable. Another teacher cannot edit them | Not run | Not run |
| P2-5 | Teacher nests a topic, tries a cycle, moves a leaf to another subject and deletes it | Descendants are excluded as parents. Moving a parent is blocked. Leaf move resets parent and refreshes both lists | Not run | Not run |
| P2-6 | Student changes curriculum in Settings. Teacher changes subject in Studio with tagged questions | Old grade and all dependent topic IDs clear. Saved unavailable values remain identifiable and cannot be picked anew | Not run | Not run |
| P2-7 | Admin or teacher encounters a failed detail request, retries, then submits a duplicate name | No blank edit overwrites a record. Retry reloads detail and conflict preserves inputs | Not run | Not run |

## P3 classrooms and live hosting

Use the owning teacher, another teacher and two students in isolated sessions. Record revision, date, tester and observed behavior for each viewport. Redact codes and personal information from captures.

| ID | Actor and action | Expected | Desktop | Phone |
|---|---|---|---|---|
| P3-1 | Teacher creates a classroom with approval and a subject, edits its name, searches and reloads | Teaching list and detail show saved data. Changing subject resets dependent IDs. Students cannot open management actions | Not run | Not run |
| P3-2 | Student joins by code, reloads Enrolled, withdraws and rejoins | Pending survives reload. No active-only detail link. Withdrawal removes the entry. Rejoining needs approval | Not run | Not run |
| P3-3 | Owner approves the student and replaces the code. Second student tries both codes | Refresh opens approved class. Old code fails, new code works. Members see active roster only | Not run | Not run |
| P3-4 | Owner creates two groups, renames one, updates membership, then removes a student | Only active students are selectable. Both the roster and group lists refresh. Removed student loses access | Not run | Not run |
| P3-5 | Owner deletes an unused group and then one targeted by an assignment fixture | First deletion succeeds. A 409 keeps the second group and confirmation dialog intact with corrective guidance | Not run | Not run |
| P3-6 | Teacher archives a classroom, filters archived records, restores and deletes a disposable class | Archived join fails. Restore returns controls. Cancel preserves the record. Confirm removes it | Not run | Not run |
| P3-7 | Owner hosts a published quiz from class, reloads host page and reconnects a participant. Another teacher attempts to host against the same class | One session linked to the classroom, same host and participant after reconnect. Other teacher refused. Library hosting omits classroomId | Not run | Not run |
| P3-8 | Student leaves, then another account signs in. Open the former class directly | No stale group or roster data. A non-member receives no classroom details | Not run | Not run |

## P4 Assignments and gradebook

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Create for a class, a group and selected students. Verify local times and edit without changing the quiz. Deny outsiders and revoked members. | Not run | Not run |
| Publish B after assigning A. Verify six question types, server ordering, pinned scoring, scheduled, late, closed and exhausted attempts. | Not run | Not run |
| Double submit, drop the response and retry with the original count. Verify one result and refresh both lists. | Not run | Not run |
| Inspect Exam payloads, cache, history, solo and reload before release. Check close and reopen after release. | Not run | Not run |
| Compare fractional scores and counts in submissions and gradebook, including NotAssigned and NotStarted. Delete the assignment. | Not run | Not run |

## P5 Question bank and matrix

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Deny students. Compare teacher and admin scopes. Filter and page. Create, edit and delete across all six types. Check stale version, tags, media and partial grading. | Not run | Not run |
| Save and import into new and existing drafts. Check subject restrictions, inactive topics, retained selections, dropped responses and copied content after editing the source. | Not run | Not run |
| Generate with overlapping rules and insufficient supply. Verify 1–100 bounds, counts, unique IDs and draft editing before publish. | Not run | Not run |
| Check long Markdown, LaTeX, raw HTML, broken audio and plaintext in preview, solo, live and results. Inspect learner payloads for answers and verify fractional scoring. | Not run | Not run |

## P6 Learning and remedial assignments

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Compare no attempts, pending jobs, results without topics, empty filters and errors. Verify refresh after solo, assignment and live jobs, then retry each job and check counts. | Not run | Not run |
| Filter by subject and topic. Page through mistakes and include resolved entries. Verify unreleased exam mistakes stay out of responses and practice. | Not run | Not run |
| Generate 1 and 30 questions with both priorities. Check shortages, source counts, mismatched publication and result refresh. | Not run | Not run |
| Verify manager access, archived rooms, keyboard scrolling, empty cells and actual zeroes. Compare unrounded threshold eligibility, including nobody below threshold. | Not run | Not run |
| Review and edit both modes, local deadline and question count before confirmation. Verify target students, new detail and refreshed list. | Not run | Not run |

## P7 Family and weekly reports

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Check parent, student, both personas and admin. Accept an invitation once. Try expired, invalid, reused and duplicate invitations. Cancel and confirm unlinking. | Not run | Not run |
| Create a managed child and reset the password. Check both sides cannot unlink. Request an upgrade and verify management remains until confirmation. | Not run | Not run |
| Open both email link formats as a guest and while signed in. Verify URL cleanup, password mismatch, expiration, resend and replay. Never record secrets or child details. | Not run | Not run |
| Verify new login, rejection of the previous password and session, updated link type, removal of parent reset rights and ordinary unlinking. | Not run | Not run |
| Switch between siblings with requests in flight. Filter weekly reports, page and mark read. Revoke on a second device, check cached views close and direct dashboard and digest requests lose access. | Not run | Not run |

## P8 Admin and review links

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Admin searches titles and descriptions across owners. Compare private, draft, published and archived rows with My quizzes. Page through results, reload filters and open the correct draft. | Not run | Not run |
| Open both lists and a direct admin result URL as guest and regular user. Check redirects, absent menu entries and API denials. | Not run | Not run |
| Compare two students and a withheld exam. Check numeric IDs, fractional scores and the answersRevealed flag in each response. Verify list cache excludes answer payloads. Return to the original page. | Not run | Not run |
| Open a review link anonymously, reload and try a deleted review, wrong quiz ID and invalid ID. Follow a retired quiz slug to search. | Not run | Not run |
| Publish after editing a draft. Confirm the saved version is used, no legacy create or update runs and a failed save prevents publish. | Not run | Not run |

## P9b and P9c — Weekly email and account updates

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Run weekly generation twice with a test mailbox. Verify one message per child, no child details or scores, sign-in return to the exact report and access denied for a different account. | Not run | Not run |
| Retry a temporary provider error, exhaust retries and inspect the final audit. Revoke the link before delivery. Confirm no send and no loss of in-app records. | Not run | Not run |
| Connect two students and the teacher. Assign to one group, change members, submit, close and delete. Check recipients, restricted answers, no details in the event and REST after revocation. | Not run | Not run |
| Deliver duplicate digest hints, disconnect, change data, reconnect and sign out. Verify list contents, REST fallback, cache cleanup and no events for guests. | Not run | Not run |

## P9a — Curriculum-aware AI drafts

| Scenario | Desktop | Phone |
| --- | --- | --- |
| Open AI generation with a preselected subject and topic. Change grades and confirm the old topic clears. Check the signed AI request against the final selection. | Not run | Not run |
| Generate with explanations on and off, save, then reopen. Check curriculum, grade, stage, subject, primary and question topics, cognitive levels and explanations. | Not run | Not run |
| Simulate an unknown level, missing requested explanations and timeout. Check the error, unchanged editor and retry. Repeat generation with a legacy subject-only client. | Not run | Not run |

## P10 Cross-flow release checks

Recorded 2026-12-13 by Claude Code on the local Docker stack. Desktop flows ran against `8a0a0b2`, which the `web` container served from its start. Commit `df063f7` (UI refinement) landed during the run, and the container did not reload it. Phone layout sweeps ran after a `web` restart on `df063f7` plus the classroom tab fix in `2c60490`. Desktop flows have not been repeated on `df063f7`. Seed accounts come from `dev/seed-test-accounts.sql`. A script added one student, one managed child and the P10 grade, subject, topics, bank items, classroom and groups. Synthetic data only. Desktop runs used the in-app browser. API steps called `http://127.0.0.1:5118` with the same accounts. A Node SignalR client played the live guest and the class player.

| Check | Result |
| --- | --- |
| `python -B tools/kb.py check` | Passed: 0 errors, 0 warnings, 150 operations, 0 unresolved |
| `python -B tools/kb.py fe-api` | 150 call sites, 150 matched, 0 unmatched, 147 operations called |
| `python -B tools/kb.py fe-api --uncalled` | 3 left: `Quiz.CreateQuiz`, `Quiz.UpdateQuiz`, `Quiz.GetQuizBySlug`, each exempted in the plan appendix |
| `npm run check` (frontend) | Passed after the tab fix: lint, 36 test files / 136 tests, Tailwind guardrails, build |
| `dotnet test QuizMate.ArchitectureTests` | 27 passed. The machine has no .NET 8 runtime, so the run used `DOTNET_ROLL_FORWARD=Major` on .NET 9 |
| `dotnet test QuizMate.IntegrationTests` | 702 passed in the `mcr.microsoft.com/dotnet/sdk:8.0` container, as the README describes. A roll-forward run on .NET 9 fails 651 tests in TestHost with `PipeWriter.UnflushedBytes`. That is a runtime mismatch, not a code failure |

| ID | Flow | Pass condition | Desktop | Phone (375 × 812) |
| --- | --- | --- | --- | --- |
| E1 | Admin grade, subject and topics (API). Teacher builds quiz 3 from a 3+1+1 matrix (API), then assigns it to Group A with 2 attempts (UI). Student submits in the UI | Passed. Matrix rows produced 3 Fractions single-choice, 1 Fractions multiple-choice and 1 Geometry question. Score 9/10 with partial credit on the multiple-choice question. Gradebook: A has 1 attempt, 9/10, Submitted. B shows `NotAssigned`. B gets 404 on detail and take and has an empty `mine` list | Layout checked on gradebook, assignments, take and result. Tab bar fixed, see notes |
| E2 | Group exam due in 75 s with reveal after due. Teacher republishes the quiz as version 5. Student takes and submits (API) | Passed. Take and result stay on pinned version 4. Before due, the result shows `answersRevealed` false and score 0. No correct flags in the history item and no exam question in the mistake notebook. After due, the result shows 9/10 and the UI result page shows the correct answers | Not run in the UI before reveal |
| E3 | Teacher starts live from the class (UI). Student joins over SignalR, drops after 15 s and reconnects. Host ends, then remedial from the heatmap (UI) | Passed. Session 2 stores `classroom_id` 1. The student keeps participant 2 and score 3 after reconnect. Analytics ran once: topic 1 has 12 attempts (4 practice, 4 exam, 4 live) and topic 2 has 3. The remedial for threshold 70 targets only `student` at 61.55%. The student with no attempts is excluded | Layout checked on heatmap and session report |
| E4 | Parent creates a managed child. Child signs in by username and submits solo. Parent reads the dashboard. Upgrade request. Invited link with `student`, then revoke (API, parent UI) | Partly passed. Child has no email and gets 403 on Teacher activation. Another account gets 403 on the dashboard. Revoking the managed link before upgrade returns 409 and the UI explains why. After revoking the invited link, the dashboard returns 404 and the student leaves the list. **Blocked:** completing the upgrade, because the local `ConsoleEmailSender` logs metadata only (no link or token, confirmed in API logs) | `/family` layout checked |
| E5 | Teacher signs in by email, AI draft (US-K12, Grade 1, Mathematics), save, publish. Student signs in by username through `returnUrl`, submits solo, posts a review and appears on the leaderboard. Teacher-hosted live session with a guest who drops and reconnects | Passed. Reopened draft keeps curriculum 2, grade 13, stage Primary, five cognitive levels and explanations. Review persists after reload. Guest keeps participant 1 through reconnect and answers all 5. Report shows 1 participant and 5/5 opened | Layout checked on home, quiz detail, Studio, take and report |

Notes:

- Phone checks were layout sweeps in the in-app browser at 375 × 812. Each check looked for controls past the right edge outside scroll containers, and screenshots confirmed the result. Full flows were not repeated on the phone.
- Found and fixed: the classroom tab bars in `classroom-detail.container.tsx` and `classrooms.container.tsx` cut off **Topic mastery** at 375 px. They now wrap.
- The Docker `web` container did not hot-reload edits from the Windows host. Restart it after a source change.
- E2 republish went through `POST /quizzes/{id}/publish` after a script `PUT /draft` with the GET payload returned 400. The new version 5 shows that pinning works. The 400 came from reusing the GET shape and was not investigated further.

## Existing acceptance checks

One row per acceptance criterion and role. Run the rows a change touches before handing it off, on a desktop viewport and a phone viewport (375 × 812). Record the date and who ran each row. A row that fails stays in the table with the observed text in **Notes** until it passes.

Roles: **Guest** (not signed in), **User** (signed in, not the owner), **Owner** (signed in, owns the quiz or hosts the session), **Admin**. Expected text is copied from the feature's `configurations/messages.const.ts`. Change the row when that text changes.

Rule: a feature that changes a user flow adds or updates its rows here, one row per criterion and per role, with the text actually seen. Unit and component tests cover logic; this table covers what a person sees.

| # | Flow | Role | Steps | Expected | Last check | Notes |
|---|---|---|---|---|---|---|
| A1 | Sign in | Guest | `/login` → valid credentials → Sign in | Lands on `/home` (or `returnUrl`); heading "Home" | | |
| A2 | Sign in | Guest | `/login` → wrong password | Form error under the fields; stays on `/login` | | |
| A3 | Register | Guest | `/register` → new account → Create account | Signed in and on `/home` | | |
| A4 | Protected route | Guest | Open `/library` directly | Redirect to `/login?returnUrl=%2Flibrary`; after sign-in, back on `/library` | | |
| A5 | Admin route | User | Open `/admin/curriculum` | "Access denied" page; no subject data requested | | |
| A6 | Settings | User | `/settings` → change display name → save | Success toast; new name in the header menu | | |
| A7 | Logo | User | Signed in, click the QuizMate logo | Lands on `/home` | | |
| B1 | Browse | User | `/home` | "Explore Subjects" and "Recommended Quizzes" sections, or their empty states | | |
| B2 | Browse | User | `/quizzes/all` → search with no match | "No quizzes found" / "Try adjusting your search or filter criteria." | | |
| B3 | Subject | User | `/subjects/<unknown-slug>` | "Subject not found"; `/subjects` lists active subjects and filters by curriculum and grade | | |
| C1-Arcade | Solo Arcade pilot | Signed-in volunteer | Enable the isolated pilot, open an untimed publication, compare coverage, play Mixed Play with all six types, edit and revisit each board, review and submit | Every question retains its ID and position. Only confirmed rounds count. An incomplete attempt returns to the first gap. Compare the result, release rules and Classic Retry with C1 | Not run | Not run |
| C1-Rollback | Arcade recovery | Signed-in volunteer | Switch to Classic during a round, disable the pilot from another tab, simulate renderer and submission failures in separate runs | Drafts and clock survive. No automatic resubmission. Confirm before leaving. Timed, pinned, assigned, Exam, Live, Retry and flag-off play stay in Classic | Not run | Not run |
| C1 | Take quiz | User | Quiz detail → Start Quiz → answer one question of each type (single, multiple, true/false, fill in the blank, matching, ordering) → submit | Result page `/quizzes/:quizId/results/:id` with score (decimals shown as e.g. 7.5) and pass/fail; each question shows the answer given, and a "Partial credit" tag where points were partly earned | | |
| C7 | Timed solo quiz | User | Start a quiz with a time limit; answer one question → click Library in the rail → Keep answering; answer the rest; on the last question Submit Quiz | Clock counts down ("9:56 left"), red under a minute; at 0 the answers are submitted with a toast. Progress bar and "x / N answered" follow answered questions. Leaving asks "Leave this quiz?". Only one Submit Quiz on the last question; with every question answered and none flagged it submits without asking; with gaps or flags it asks first | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass except the time-up submit, covered only by reading the code |
| C8 | Plays and leaderboard counts | User | Quiz detail of a quiz with results | Meta shows "N plays" (every solo play); the leaderboard shows "N players · best result each" | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass ("1 play", "1 player · best result each") |
| C6 | Results | Student | Compare an 8/10 result in My Results, result detail and leaderboard. Open My Results before and after exam release | All three show 80%. Unreleased exams show Not released yet without score or verdict until release | | |
| C2 | Leaderboard | User | Quiz detail while another user finishes the quiz | Leaderboard updates without reload; no "Not live" badge | | |
| C3 | Leaderboard | User | Quiz detail with the realtime hub unreachable | Badge "Not live: reload for new scores"; list still loads | | |
| C4 | Reviews | User | Quiz detail → Write a review → submit | Review appears in "Reviews"; summary updates | | |
| C5 | Reviews | Owner of a review | Delete review → confirm | Confirm dialog "Delete review"; review removed | | |
| D1 | Studio draft | User | `/quizzes/create` → title, curriculum → grade → subject (topic optional), one question → Save Draft | URL becomes `/quizzes/:id/edit`; status "Draft · not published yet" in the header and persistent action bar; after reload the same curriculum, grade, subject and topic are selected | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass for the URL and badge; reload not re-checked |
| D2 | Studio publish checks | Owner | Edit draft: clear one answer's text on a Single Choice question, add a Matching question with one pair missing its match → Publish | Checklist under "Question 1" ("An answer must have text.") and the matching question ("A matching question must have at least 2 pairs." or "Every matching pair must have both left text and match text."); no publish request sent | | |
| D3 | Studio publish checks | Owner | Click a checklist item | Page scrolls to that question; focus in the named answer field (the match field for matching errors) | | |
| D4 | Studio publish | Owner | Complete draft with one question of each of the six types → Publish | Dry run passes; "Publishing quiz..." then "Published quiz successfully"; badge "Unpublished changes" gone | | |
| D8 | Studio publish, no answer | Owner | Block `POST /api/quizzes/:id/publish` (network off or request blocked), scroll to the bottom → Publish in the persistent action bar; restore the network → Try again | Page scrolls to the banner "The quiz was not published" with "Try again"; the quiz stays Draft. Try again publishes: "Published quiz successfully", banner gone. A request that timed out after the server published shows success instead of the banner | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless (request aborted with `network route --abort`), Admin | Pass for the blocked request and Try again. The timed-out-but-published case was not reproduced |
| D9 | Draft quiz detail | Owner | Open `/quizzes/:id` of a quiz that was never published | "Draft" badge before the subject; no Start Quiz or Host Live Session; "Publish this quiz to play it or host a live session." After publishing both buttons return and the badge is gone | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass on a duplicated quiz before and after publishing |
| D10 | Publish checklist wording and spare blank rows | Owner | New quiz with a Fill in the Blank question: one accepted answer filled, a second left empty; plus a Single Choice question with one empty answer → Publish | Checklist lists only "An answer must have text." under Question 2, with no raw field key; the empty Fill in the Blank row is not reported and is left out when the draft saves; clicking the item focuses the empty answer | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass for the checklist (stopped before saving). Leaving out the empty row on save is covered by a mapper unit test, not by a save in the browser |
| D11 | Studio publish state | Owner | Publish the D1 draft; then change the title → Save Draft; open a published quiz without edits | After publishing: green "Published" badge and a "View quiz" link to `/quizzes/:id`; after the saved edit: "Unpublished changes"; the untouched published quiz shows "Published" and "View quiz" | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass (test quiz deleted afterwards) |
| D5 | Studio publish (inactive subject) | Owner + Admin | Admin deactivates the draft's subject or topic; owner → Publish | Checklist says the quiz points at a subject, grade or topic that is no longer active, with an "Inactive reference" tag; nothing published. Picking an active subject and publishing again succeeds (with the hub blocked, within 120 s through polling) | | |
| D6 | Studio question types | Owner | Switch a question through every type | True / False keeps exactly two rows; Fill in the Blank shows accepted answers and "Case-sensitive"; Matching shows item and match fields; Ordering shows numbered rows with Move up / Move down; Multiple Choice, Matching and Ordering show "Allow partial credit" | | |
| D7 | AI draft | Owner | Generate with AI → pick subject (topic optional), 1–20 questions → submit | Form filled with generated questions and the chosen subject; nothing saved until Save Draft. Stale-draft (two tabs, save the older) still shows "Reload draft" | | |
| E1 | Library | Owner | `/library` → each tab | Quizzes, saved, results and hosted sessions tabs load or show their empty state | | |
| E2 | Library actions | Owner | Row actions → archive, reactivate, duplicate | Each action shows a toast and updates the row | | |
| F1 | Host | Owner | Published quiz → Host Live Session | URL becomes `/quiz-sessions/:sessionId/host`; join code and QR code shown | 2026-12-13, Claude, local dev against the deployed API (without the host subscription), agent-browser headless, Admin | Pass: `/quizzes/3/host` → `/quiz-sessions/5/host`, one session created |
| F2 | Join | User | `/join/:code` → Join Room | `/quizzes/participate/:id`; "Waiting for the host to start..." | | |
| F3 | Join | Guest | Phone viewport, `/join/:code` → name → Join as Guest | Same as F2 | | |
| F4 | Join with a wrong or closed code | Guest | Phone viewport, `/join/<unknown-code>`; enter another code in the box; then `/join/<code of an ended session>` | Unknown: "Session not found" naming the code, a join code box and "Go to the home page", no toast; the box opens `/join/<new code>`. Ended: "This session is closed" with the API's reason | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Guest | Pass |
| F5 | Participate | Guest | Host starts and advances through questions of each type; answer → Submit Answer | "Answer submitted! Waiting for results..." then "Correct! +N pts", "Partly correct. +N pts" (partial credit) or the incorrect message; ordering needs "Use this order" or a move before submitting | | |
| F6 | Participate reconnect | User | Drop the network for 10 s mid-question, restore | Screen resumes; if the re-join fails, an error toast appears | | |
| F7 | End session | Owner | End session → open report | "Session Ended" / "Final Standings" for players; `/quiz-sessions/:id/report` shows stats | | |
| F10 | Host lobby and reload | Owner + Guest | Host page open; a guest joins; reload the host page | The guest appears under "Participants (1)" without a reload. After the reload the URL and join code are unchanged and the guest is still listed. During a question the host sees "Question N of M" and the question text | 2026-12-13, Claude, local dev against the deployed API (without the host subscription), agent-browser headless, Admin + Guest 375 × 812 | Fallback only: the page shows "Live updates are unavailable. The page refreshes every 5 seconds." and lists the guest within 5 s; same code after reload; "Question 3 of 3" without the text. Realtime path (question text, instant list) not run: needs an API with `POST /api/quiz-sessions/{id}/host-subscription` |
| F11 | Host finish | Owner | On the last question the main button reads "Finish and Show Results" → click | Host shows "Session Completed" with "View Session Report"; players see "Session Ended". End Session on a session that already finished shows the same state, no error | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin + Guest | Finish passes. End on an already finished session not run |
| F12 | Resume hosted session | Owner | Library → Hosted Sessions → Resume on a Waiting or Active session | Opens `/quiz-sessions/:id/host` with that session's join code; Completed rows keep "View report" | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass: Resume on `e514c9` (Waiting) opened `/quiz-sessions/3/host`; Start → End Session then showed "Session Completed" |
| F8 | Join from Home | User | Phone viewport, `/home` → type the join code in the bar under the title → Join | Same as F2 | | |
| F9 | Join from mobile menu | User | Phone viewport, open the menu → enter the join code → Join | Same as F2, and the menu closes | | |
| F13 | Join from landing | Guest | Phone and desktop, `/` → "Joining a live quiz?" box → type a code in lower case → Join | Opens `/join/<code>` as typed; the session is found whatever the case of the code | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Guest | Pass for the box and navigation. Case-insensitive lookup needs the API from this change (the deployed API still matches lower case only, which is what codes are today) |
| F14 | Guest browsing | Guest | Signed out: `/subjects`, a subject, `/quizzes`, `/quizzes/all`, a quiz detail; then `/library`; phone menu | Pages load in the app shell with only Subjects and Quizzes in the rail and menu, Log in and Register in the header, no leaderboard or save button; Start Quiz and `/library` go to sign-in and come back after it | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Guest, desktop and phone | Pass; return after sign-in not re-checked |
| F15 | Live countdown and points | Host, Guest | Host a quiz; a guest on a phone joins; Start → Next Question; guest answers one question fast, lets the next run out | Guest sees "Ns left" with a bar counting down; a fast correct answer shows "+13 pts" and "10 for the answer + 3 speed bonus"; at zero the answer locks and "Time's up. Waiting for the host…" shows once; "1 participant" in the singular | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, host desktop and guest phone | Pass. The deployed API has no `remainingSeconds` yet, so the countdown started from the full limit |
| F16 | Host answered count | Host, Guest | As F15 with the host page live (API with the host subscription) | Host question card shows the countdown and "0 of N answered", rising as participants answer; it resets on the next question | Not run | Needs the API from this branch: the deployed API has no host subscription, so the host page polls and shows neither |
| F17 | Host lobby and start | Host, Guest | Host a quiz; wait in the lobby with nobody joined; a guest opens the text link shown under the code; Start Session | With nobody joined Start is disabled and "Start opens once someone joins." shows; the lobby shows the join link as text with Copy code and Copy link; after the guest joins Start is enabled; one click on Start shows Question 1 to the guest | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, host desktop and guest phone | Pass. Join codes show in upper case only for sessions created by the API from this branch |
| F18 | Live text answer with Enter | Guest | Live session on a Fill in the Blank question: type an answer, press Enter | The answer is submitted (no click needed); a wrong answer shows "Incorrect answer." and "The right answer shows when time is up." | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, guest phone | Pass |
| F19 | Right answer at time up | Guest | As F18 with a wrong answer, or no answer; let the countdown reach zero | "Correct answer:" with the accepted answers (and the explanation, if any) appears under the feedback; a correct answer shows nothing extra | Not run against an API with the endpoint | The deployed API answers 404, which the page ignores (checked). Needs the API from this branch |
| F20 | Session report | Host | Open `/quiz-sessions/:id/report` of a finished session that had a choice question, a true/false and a Fill in the Blank | Subtitle shows the quiz and "Held <date, time>"; "Final standings" lists every participant by rank with score and a Guest badge; choice bars are green for the correct answer and grey for the others; a Fill in the Blank shows "Accepted answers: …" instead of 0% bars; the second tile reads "Answered every question" | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass on a session with one guest |
| G1 | Admin curriculum | Admin | `/admin/curriculum` → New Subject → curriculum, grade, name → save; Manage topics → add a topic | Subject in the table with toast "Created subject <name>"; dialog "Topics of <name>" lists the topic with toast "Added topic <name>" | | |
| G2 | Admin curriculum | Admin | Create a subject with a name already used in that grade | Field error "A subject with this name already exists in this grade."; deleting a subject that has topics shows the backend's refusal and keeps it | | |
| G3 | Admin curriculum | Admin | Toggle active / featured; filter by one grade → reorder; filter Inactive | Row badges update; order persists after reload; an inactive subject leaves the browse pages and the studio subject picker. Without a grade filter the ↑ ↓ buttons are gone and "Display order is set per grade. Filter by one grade to reorder subjects." shows above the table | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Partial: no grade filter → no ↑ ↓ and the hint shows; Vietnam MOET + Grade 1 → ↑ ↓ show. Not run: toggle active/featured, Inactive filter, persist after reload (they change data). First row ↑ and last row ↓ were enabled on the deploy; after the fix both are `aria-disabled` (local dev) |
| H1 | Theme switch | User | User menu → Dark, then reload; Settings → Appearance → System | Page turns dark at once and stays dark after reload with no light flash; "System" follows the OS setting again; the same choice shows in the user menu and in Settings | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | User menu → Light: page turns light at once and stays light after reload; menu shows Light / Dark / System radios. Not run: Settings → Appearance, visual check for a flash |
| H2 | Page headers | User | Dark mode, visit `/home`, `/subjects`, `/quizzes`, `/library`, `/settings`, `/quizzes/create` | Page titles in the primary text color (not cyan); breadcrumb above the title where the page has one; `/subjects` sections read "Featured" and "Browse all" | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Titles in primary text colour in light and dark (`/home` dark h1 = near-white). Breadcrumb on `/subjects`, `/quizzes`, `/settings`, `/quizzes/:id`; none on `/library`, `/quizzes/create`, `/admin/curriculum`. `/subjects` shows only "Browse all" (no "Featured" section on this data). `/quizzes/create` and `/admin/curriculum` titles sat 16 px further left on the deploy; after the fix every title starts at x = 288 (local dev). Top-level pages keep no breadcrumb, as `/home` does |
| H3 | Create entry point | User | Desktop `/library`; phone `/library` | Desktop: only the header's "Create quiz" button, none in the page header. Phone: "Create quiz" in the page header and in the menu | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Pass. Desktop: only the header button. Phone: both read "Create quiz" after the fix (the page-header button read "Create Quiz" on the deploy) |
| H4 | Navigation groups | Admin, User | Desktop rail expanded and collapsed; phone menu | Core links first; "Admin" group with "Manage Curriculum" for Admin only; "Account" group with Settings and "Log out" at the bottom above Collapse; collapsed rail keeps the groups apart with dividers | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Expanded rail and phone menu pass. Collapsed rail not checked. Phone menu items were buttons on the deploy; links after the fix (H5) |
| H5 | Phone menu | User | Phone viewport, `/home` → menu button | Menu opens below the header; join code field and "Create quiz" fully visible above the nav links | 2026-12-13, Claude, local dev against the deployed API, agent-browser headless, Admin | Pass after the fix: panel is `fixed` at `top-16` (top 64 px), join code and "Create quiz" fully visible; backdrop click, Escape and a link close it; items are links with `aria-current`. Failed on the deploy before the fix: the panel sat under the header, join code hidden, "Create quiz" cut in half |
| I1 | Subject cards | User | `/home`, `/subjects` | Title shows the subject alone (e.g. "Mathematics"); grade, curriculum code and "N topics" on the line below; a colour bar per subject instead of the same cap icon | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Pass on `/home` and `/subjects` |
| I2 | Quiz cards | User | `/quizzes/all` with quizzes that have and lack a cover | Counts read "1 question" / "2 questions"; cards without a cover use a short banner | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | "1 question" and short banner pass on `/home` and `/library`. No quiz with a cover on this deploy |
| I3 | Studio more options | Owner | `/quizzes/create` → add a question → More options | Topic, Cognitive level, Time limit and Audio URL hidden until opened; collapsed toggle shows "N set" once any is filled; a time limit of 2 opens the section with its error on Save Draft | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Fields hidden until opened, then Topic, Cognitive level, Time limit (seconds), Audio URL show. "N set" and the time-limit error not checked |
| I4 | Studio correct answer | Owner | Single Choice and True / False questions; Multiple Choice | Single Choice and True / False use radio buttons (one correct); Multiple Choice keeps checkboxes | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Single Choice uses radios ("Correct 1", "Correct 2"). True / False and Multiple Choice not checked |
| I5 | Studio action bar | Owner | Quiz with 10+ questions, scroll down | Floating bar with "Save Draft" and "Publish" at the bottom centre once the header scrolls away; it shows "Unsaved changes" after an edit; gone again at the top | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Bar shows at the bottom centre once the header scrolls away. "Unsaved changes" not checked. At the end of the page the bar sits below the last card (the `pb-24` gap); mid-page it floats over content by design |
| I6 | Quiz detail | User | Open a quiz from `/quizzes` (no reload) | "1 question" / "1 play" (was "1 completion" until C8); leaderboard has no "Not live" badge while the hub is reachable | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Pass on `/quizzes/1`: "1 question", "1 completion", no "Not live" badge |
| I7 | Reviews empty | User, Owner, Guest | Quiz with no reviews | No rating summary block. User: "Finish the quiz, then leave the first review." with a Write a review button. Owner: "Players who finish this quiz can review it. You cannot review your own quiz." and no button | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Owner text passes, no summary block, no button. User role not checked |
| I8 | Admin curriculum phone | Admin | Phone viewport, `/admin/curriculum` | Each subject is a card: name with colour swatch and row menu on top, then Grade, Topics, Status; no sideways scrolling | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Pass, dark mode |
| I9 | Phone filters | User | Phone viewport, `/quizzes/all`, `/subjects/:slug`, `/library` | Filter selects take the full width; Library tabs sit on one scrolling row | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | `/library` passes: full-width status select, tabs on one scrolling row (no fade at the cut edge). `/quizzes/all` and `/subjects/:slug` not checked |
| I10 | Remove avatar | User | `/settings` with the default avatar, then after uploading a photo | "Remove" hidden with the default avatar; shown after upload | 2026-12-13, Claude, Azure SWA deploy, agent-browser headless, Admin, 1280 × 800 + 375 × 812 | Default avatar: "Remove" hidden. Upload not run |
| J1 | Not found | Guest | `/does-not-exist`, light and dark | "Page not found" and "There's no page at this address. The link may be mistyped, or the page has moved."; Go back / Go to Home; no "Oops" or support line | 2026-12-13, Claude, local dev (desktop, dark + forced light) | |
| J2 | Saved theme before paint | Guest | OS in dark mode, set `localStorage['quizmate-theme']='light'`, reload | `<html data-theme="light">`, light page with no dark flash; removing the key follows the OS again | 2026-12-13, Claude, local dev | Only the pre-paint path checked; the user-menu and Settings switch (H1) need a signed-in session |
| J3 | Sign-in failure | Guest | Phone viewport, `/login` with the API unreachable → Sign in | One message, inline above the fields: "Can't reach QuizMate. Check your connection."; no repeated toast | 2026-12-13, Claude, local dev, 375 × 812 | Before the fix the same text also showed as a toast |
| J4 | Reduced motion | User | OS "reduce motion" on; open the user menu, a select, the mobile menu; collapse the sidebar | Menus and sheets appear without sliding; sidebar snaps; spinners still turn | | |
| J5 | Page crash | User | Force a render error (dev tools) | "This page stopped working" with "Reload page" | | |

## UI refinement acceptance (not a replacement for flow checks above)

- Check light and dark at 1280 × 800 and 375 × 812, with public fixture data. No horizontal overflow; search and filters remain reachable.
- Browse tiles with and without thumbnails expose one named link per quiz. Keyboard focus is visible; any separate save/menu control remains independently focusable. Long titles wrap.
- Detail preserves start, host, save and edit permissions. The question list retains the whole prompt and point value; empty reviews do not introduce a nested panel.
- Studio shows one Save Draft and one Publish control both before and after scrolling. Check pending and error states, including the mobile safe area and keyboard.
- Solo and live choice selection shows a check in addition to color; keyboard activation and answer/submit behavior are unchanged. The solo navigator names answered and flagged states.

### UI refinement observations (2026-12-13, local Vite preview)

| Scope | Observed | Remaining checks |
| --- | --- | --- |
| Landing and UI Gallery | At 320, 375, 768, 1280 and 1920 px in light and dark, neither page scrolled horizontally. Both guest create links led to registration. All three status examples rendered through Astryx Badge. | Search and filters in the authenticated browse flow |
| Gallery buttons, cards and form | At 375 × 812 and 1280 × 800, Tab and Enter opened the sample form and focused its input. Escape returned focus directly to Open FormDialog. Reopening, typing, pressing Escape and choosing Discard also returned focus to the opener. | Cancel and Save covered by component tests only |
| Quiz cards and answer input | At both sizes, local component fixtures with long titles, with and without thumbnails, linked the title to each card's accessible name. Tab reached Save separately. Enter on phone and Space on desktop exposed the pressed state and check mark. | Full solo and live submissions and navigator state |
| Studio action bar | A standalone dirty draft fixture showed one Save Draft and one Publish. The bar stayed 16 px above the viewport bottom after scrolling at both sizes. | Full editor, pending and error states, phone keyboard and safe area |

These observations cover the local components only. Quiz detail permissions, Markdown, audio and authenticated flows were not rechecked in this pass.

## Classrooms and assignments, round 6 (pending runtime verification)

- [ ] Open Home with 201 assignments. Check one upcoming request and the nearest eligible deadline, then the undated fallback.
- [ ] Compare submissions and gradebook for repeated attempts, ties, late work, no attempts and students outside the target group.
- [ ] Verify join, approve, remove and group edits. Change access during an attempt and verify denied content disappears while valid edits survive revalidation.
- [ ] Recover an ambiguous submission and verify that the latest result opens without submitting twice.

## Question bank, round 7 (pending runtime verification)

- [ ] Compare Mine, Public and All as two teachers and an admin. Verify the list defaults to Mine and matrix generation to All.
- [ ] Generate overlapping rules, verify unique questions in rule order and check the shortage message.
- [ ] Save and delete from the drawer. Confirm only the current account's lists and affected detail change, and Back preserves filters.
- [ ] Import into Studio and verify answer order, subject checks and draft version handling.

## Arcade, round 8 (pending runtime verification)

- [ ] Open the dev prototype and confirm practice and history use fixtures without Arcade API requests.
- [ ] Start a student session, check an answer and reload. Confirm feedback persists and Check does not refetch the topic title.
- [ ] Retry mistakes and finish. Verify the topic, summary and both history lists refresh while unrelated sessions stay cached.
- [ ] Switch students and verify review counts and unfinished sessions belong to the signed-in student.

## Refactor round 9 · 2026-12-15

Discover and curriculum management query specs passed in the full Vitest run. Browser verification remains pending. Check subject fallback, Library tab navigation with browser history, one toast per failed review mutation, and save/discard behavior on student and teacher settings.

## Refactor round 10 · 2026-12-15

Tailwind guardrails passed for landing and sidebar (14 files, zero baseline violations). Browser checks pending.

- [ ] Verify desktop collapse via button and Ctrl/Cmd+B, reload persistence, tablet and mobile navigation, and keyboard focus in a browser.
- [ ] Verify landing in both themes, guest and signed-in actions, join by code, quiz search and the interactive preview in a browser.

### Automated verification · 2026-12-15

- Production build passed. Vite reported chunks above 500 kB after minification.
- Vitest passed all 290 tests across 77 files, including the navigation rail and landing container. Account update tests now distinguish per-user records from active attempts on access changes.
- ESLint reported zero errors and five Fast Refresh warnings in router, badge, button and form. The Tailwind check passed for all 419 files with no baseline exceptions.

## Interface language (2026-12-16)

| Flow | Result |
| --- | --- |
| Landing at 1366 px, select Vietnamese and confirm | Vietnamese heading, lang=vi and no horizontal overflow. |
| Landing and login at 375 px, cancel switching, then confirm English | Cancellation preserved Vietnamese. Confirmation reloaded /login in English. No horizontal overflow observed. |
| Registration and public quiz navigation at 320 px | Vietnamese role labels present. The compact brand keeps the menu within the viewport. |
| Public quiz navigation at 768 px | Join, language, login and register controls fit. |
| Teacher via agent-browser on local Docker API | Opened settings, classrooms, library and an existing draft. Navigated both preview questions. Question-bank type labels and levels were translated. Selecting single choice sent questionType=0 and clearing removed the filter. |
| Student via agent-browser | Opened an assignment and its latest result. Switching to English preserved the result URL and score. Checked the skill map and Vietnamese mobile menu. At 375 px, switching both ways preserved the session and mode=Practice. Clearing restored the unfiltered list. |
| Parent and admin via agent-browser | Checked linked children, quiz management, curriculum and results. Confirmed source=Assignment and translated sources. Quiz titles appeared after rebuilding the local API. |
| Still pending in the browser | Timed play, submitting answers, publishing edits, blocked storage and physical devices. |

### Mobile navigation and login follow-up · 2026-12-16

- Local Vite with the local API, agent-browser. At 320 px, the student, teacher and admin navigation labels fit, and the teacher sign-in toast cleared the bottom navigation. At 375 px the landing navigation stayed in one row in both languages. At 768 and 1366 px the teacher header fit.
- A failed local login in Vietnamese displayed translated guidance. For a prebuilt Docker preview, verify the compiled API origin before using local test accounts.
- Physical devices remain unchecked.

### Language flags

- Agent-browser at 320 px and 1280 px. Confirmed both SVGs loaded, selected state followed the locale, the landing header stayed on one row and the login popup fit the screen. Verified arrow keys, Enter, cancellation and language switching. The updated component and login regression tests passed as part of the full frontend suite (329 tests in 88 files). The production build passed with the local API origin.

## Vietnam interface

Pending browser QA on a fresh profile and an existing English preference. Check grade filtering, clearing a stale subject on grade change, saved foreign subjects in Studio, and the account language control. No local build, lint or project tests run.

## Illustrated quiz cards

Checked the rendered grid with temporary fixture data in agent-browser at 1320px dark and 390px light. Keyboard focus was visible, a broken thumbnail exposed the SVG fallback, six math variants rendered, and the mobile document width matched the viewport. The preview used a placeholder bookmark. Live persistence, cross-tab updates, compact and row layouts, and reduced motion remain unverified. No local build, project tests or lint run.

## Discovery and grade navigation

Checked the real routes against a temporary local API fixture with agent-browser. Selecting grade 5 then Mathematics opened the filtered list. Back retained the grade. On a 390px viewport, changing the grade to 3 and submitting a Vietnamese search retained both URL parameters. Grade 12 showed an empty state. Subject cards under the selected grade omitted repeated labels. Live API, authenticated grade defaults and production demo content remain unverified.

## Learning setup and practice resume

Local agent-browser QA using a mock student and temporary API fixture covered grade selection, favorite ranking, profile edits, mobile dismissal across refresh, expired or mismatched resume links, and restoring position plus a selected answer. No real credentials or shared database were used. Verify real API persistence, submission cleanup, teacher and parent home screens and the migration on fresh and upgraded PostgreSQL before release. No local project tests, build or lint run.

### Submission recovery
- Agent-browser with mocked API responses and real components. After timeout, NotFound and a 403 resend, the original key and answers remain available. Committed with a null result clears recovery on status lookup and abort. Verified in isolation. Authenticated reload and PostgreSQL races remain unverified.

### Arcade and Studio browser review
- Agent-browser, local components with fixtures. OddBoard rendered the correct instructions for three arithmetic prompts and three mixed prompts. Selecting the first answer and checking returned its ID.
- Studio with delayed draft responses preserved Draft ABC while Draft AB was saving and sent version 2 on the next save. With grades loading, the settings shortcut focused difficulty and stayed there after grades arrived.

### Studio grade focus follow-up
- Agent-browser on desktop and at 390px with delayed grade fixtures. The shortcut focused the settings title while waiting, then the grade trigger. On desktop Tab to difficulty preserved focus after the response. Native select coverage added to the spec, suite not run.
- Subjects replayed public API responses in the browser. Page 99 returned to page 1 with 12 groups of two subjects. Direct browser API access and authenticated E2E remain unverified.

### Local API verification with Docker
- Agent-browser against the local .NET 8 API, PostgreSQL and Redis confirmed registration, login, grade persistence after reload, grade shortcut focus, draft autosave, publication, public visibility and quiz submission.
- With a reconstructed pending entry using the real submission ID, the take route opened the committed result. After deleting that isolated test result, the same entry cleared and the localized deletion message appeared. A direct reload while holding the response timed out in browser automation, so that transition remains unverified.
- Frontend build, ESLint, Tailwind guardrails and 505 tests passed. Backend build and 762 integration tests passed, including PostgreSQL submit and abort races.
