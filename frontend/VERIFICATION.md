# Frontend verification

One row per acceptance criterion and role. Run the rows a change touches before handing it off, on a desktop viewport and a phone viewport (375 × 812). Record the date and who ran each row. A row that fails stays in the table with the observed text in **Notes** until it passes.

Roles: **Guest** (not signed in), **User** (signed in, not the owner), **Owner** (signed in, owns the quiz or hosts the session), **Admin**. Expected text is copied from the feature's `configurations/messages.const.ts`. Change the row when that text changes.

Rules: [§12 rule 19 of the V2 plan](../docs/frontend-v2-plan.md). Unit and component tests cover logic; this table covers what a person sees.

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
| C1 | Take quiz | User | Quiz detail → Start Quiz → answer one question of each type (single, multiple, true/false, fill in the blank, matching, ordering) → submit | Result page `/quizzes/:quizId/results/:id` with score (decimals shown as e.g. 7.5) and pass/fail; each question shows the answer given, and a "Partial credit" tag where points were partly earned | | |
| C6 | Results | Student | Compare an 8/10 result in My Results, result detail and leaderboard. Open My Results before and after exam release | All three show 80%. Unreleased exams show Not released yet without score or verdict until release | | |
| C2 | Leaderboard | User | Quiz detail while another user finishes the quiz | Leaderboard updates without reload; no "Not live" badge | | |
| C3 | Leaderboard | User | Quiz detail with the realtime hub unreachable | Badge "Not live: reload for new scores"; list still loads | | |
| C4 | Reviews | User | Quiz detail → Write a review → submit | Review appears in "Reviews"; summary updates | | |
| C5 | Reviews | Owner of a review | Delete review → confirm | Confirm dialog "Delete review"; review removed | | |
| D1 | Studio draft | User | `/quizzes/create` → title, curriculum → grade → subject (topic optional), one question → Save Draft | URL becomes `/quizzes/:id/edit`; badge "Unpublished changes" shown; after reload the same curriculum, grade, subject and topic are selected | | |
| D2 | Studio publish checks | Owner | Edit draft: clear one answer's text on a Single Choice question, add a Matching question with one pair missing its match → Publish | Checklist under "Question 1" ("An answer must have text.") and the matching question ("A matching question must have at least 2 pairs." or "Every matching pair must have both left text and match text."); no publish request sent | | |
| D3 | Studio publish checks | Owner | Click a checklist item | Page scrolls to that question; focus in the named answer field (the match field for matching errors) | | |
| D4 | Studio publish | Owner | Complete draft with one question of each of the six types → Publish | Dry run passes; "Publishing quiz..." then "Published quiz successfully"; badge "Unpublished changes" gone | | |
| D5 | Studio publish (inactive subject) | Owner + Admin | Admin deactivates the draft's subject or topic; owner → Publish | Checklist says the quiz points at a subject, grade or topic that is no longer active, with an "Inactive reference" tag; nothing published. Picking an active subject and publishing again succeeds (with the hub blocked, within 120 s through polling) | | |
| D6 | Studio question types | Owner | Switch a question through every type | True / False keeps exactly two rows; Fill in the Blank shows accepted answers and "Case-sensitive"; Matching shows item and match fields; Ordering shows numbered rows with Move up / Move down; Multiple Choice, Matching and Ordering show "Allow partial credit" | | |
| D7 | AI draft | Owner | Generate with AI → pick subject (topic optional), 1–20 questions → submit | Form filled with generated questions and the chosen subject; nothing saved until Save Draft. Stale-draft (two tabs, save the older) still shows "Reload draft" | | |
| E1 | Library | Owner | `/library` → each tab | Quizzes, saved, results and hosted sessions tabs load or show their empty state | | |
| E2 | Library actions | Owner | Row actions → archive, reactivate, duplicate | Each action shows a toast and updates the row | | |
| F1 | Host | Owner | Published quiz → Host Live Session | Join code and QR code on `/quizzes/:quizId/host` | | |
| F2 | Join | User | `/join/:code` → Join Room | `/quizzes/participate/:id`; "Waiting for the host to start..." | | |
| F3 | Join | Guest | Phone viewport, `/join/:code` → name → Join as Guest | Same as F2 | | |
| F4 | Join | Guest | `/join/<unknown-code>` | "Session not found" | | |
| F5 | Participate | Guest | Host starts and advances through questions of each type; answer → Submit Answer | "Answer submitted! Waiting for results..." then "Correct! +N pts", "Partly correct. +N pts" (partial credit) or the incorrect message; ordering needs "Use this order" or a move before submitting | | |
| F6 | Participate reconnect | User | Drop the network for 10 s mid-question, restore | Screen resumes; if the re-join fails, an error toast appears | | |
| F7 | End session | Owner | End session → open report | "Session Ended" / "Final Standings" for players; `/quiz-sessions/:id/report` shows stats | | |
| F8 | Join from Home | User | Phone viewport, `/home` → type the join code in the bar under the title → Join | Same as F2 | | |
| F9 | Join from mobile menu | User | Phone viewport, open the menu → enter the join code → Join | Same as F2, and the menu closes | | |
| G1 | Admin curriculum | Admin | `/admin/curriculum` → New Subject → curriculum, grade, name → save; Manage topics → add a topic | Subject in the table with toast "Created subject <name>"; dialog "Topics of <name>" lists the topic with toast "Added topic <name>" | | |
| G2 | Admin curriculum | Admin | Create a subject with a name already used in that grade | Field error "A subject with this name already exists in this grade."; deleting a subject that has topics shows the backend's refusal and keeps it | | |
| G3 | Admin curriculum | Admin | Toggle active / featured; filter by one grade → reorder; filter Inactive | Row badges update; order persists after reload; an inactive subject leaves the browse pages and the studio subject picker. Without a grade filter the ↑ ↓ buttons are gone and "Display order is set per grade. Filter by one grade to reorder subjects." shows above the table | | |
| H1 | Theme switch | User | User menu → Dark, then reload; Settings → Appearance → System | Page turns dark at once and stays dark after reload with no light flash; "System" follows the OS setting again; the same choice shows in the user menu and in Settings | | |
| H2 | Page headers | User | Dark mode, visit `/home`, `/subjects`, `/quizzes`, `/library`, `/settings`, `/quizzes/create` | Page titles in the primary text color (not cyan); breadcrumb above the title where the page has one; `/subjects` sections read "Featured" and "Browse all" | | |
| H3 | Create entry point | User | Desktop `/library`; phone `/library` | Desktop: only the header's "Create quiz" button, none in the page header. Phone: "Create Quiz" in the page header and in the menu | | |
| H4 | Navigation groups | Admin, User | Desktop rail expanded and collapsed; phone menu | Core links first; "Admin" group with "Manage Curriculum" for Admin only; "Account" group with Settings and "Log out" at the bottom above Collapse; collapsed rail keeps the groups apart with dividers | | |
| I1 | Subject cards | User | `/home`, `/subjects` | Title shows the subject alone (e.g. "Mathematics"); grade, curriculum code and "N topics" on the line below; a colour bar per subject instead of the same cap icon | | |
| I2 | Quiz cards | User | `/quizzes/all` with quizzes that have and lack a cover | Counts read "1 question" / "2 questions"; cards without a cover use a short banner | | |
| I3 | Studio more options | Owner | `/quizzes/create` → add a question → More options | Topic, Cognitive level, Time limit and Audio URL hidden until opened; collapsed toggle shows "N set" once any is filled; a time limit of 2 opens the section with its error on Save Draft | | |
| I4 | Studio correct answer | Owner | Single Choice and True / False questions; Multiple Choice | Single Choice and True / False use radio buttons (one correct); Multiple Choice keeps checkboxes | | |
| I5 | Studio action bar | Owner | Quiz with 10+ questions, scroll down | Floating bar with "Save Draft" and "Publish" at the bottom centre once the header scrolls away; it shows "Unsaved changes" after an edit; gone again at the top | | |
| I6 | Quiz detail | User | Open a quiz from `/quizzes` (no reload) | "1 question" / "1 completion"; leaderboard has no "Not live" badge while the hub is reachable | | |
| I7 | Reviews empty | User, Owner, Guest | Quiz with no reviews | No rating summary block. User: "Finish the quiz, then leave the first review." with a Write a review button. Owner: "Players who finish this quiz can review it. You cannot review your own quiz." and no button | | |
| I8 | Admin curriculum phone | Admin | Phone viewport, `/admin/curriculum` | Each subject is a card: name with colour swatch and row menu on top, then Grade, Topics, Status; no sideways scrolling | | |
| I9 | Phone filters | User | Phone viewport, `/quizzes/all`, `/subjects/:slug`, `/library` | Filter selects take the full width; Library tabs sit on one scrolling row | | |
| I10 | Remove avatar | User | `/settings` with the default avatar, then after uploading a photo | "Remove" hidden with the default avatar; shown after upload | | |
| J1 | Not found | Guest | `/does-not-exist`, light and dark | "Page not found" and "There's no page at this address. The link may be mistyped, or the page has moved."; Go back / Go to Home; no "Oops" or support line | 2026-12-13, Claude, local dev (desktop, dark + forced light) | |
| J2 | Saved theme before paint | Guest | OS in dark mode, set `localStorage['quizmate-theme']='light'`, reload | `<html data-theme="light">`, light page with no dark flash; removing the key follows the OS again | 2026-12-13, Claude, local dev | Only the pre-paint path checked; the user-menu and Settings switch (H1) need a signed-in session |
| J3 | Sign-in failure | Guest | Phone viewport, `/login` with the API unreachable → Sign in | One message, inline above the fields: "Can't reach QuizMate. Check your connection."; no repeated toast | 2026-12-13, Claude, local dev, 375 × 812 | Before the fix the same text also showed as a toast |
| J4 | Reduced motion | User | OS "reduce motion" on; open the user menu, a select, the mobile menu; collapse the sidebar | Menus and sheets appear without sliding; sidebar snaps; spinners still turn | | |
| J5 | Page crash | User | Force a render error (dev tools) | "This page stopped working" with "Reload page" | | |
