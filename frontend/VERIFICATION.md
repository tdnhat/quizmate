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
| A5 | Admin route | User | Open `/admin/categories` | "Access denied" page; no category data requested | | |
| A6 | Settings | User | `/settings` → change display name → save | Success toast; new name in the header menu | | |
| B1 | Browse | User | `/home` | "Explore Categories" and "Recommended Quizzes" sections, or their empty states | | |
| B2 | Browse | User | `/quizzes/all` → search with no match | "No quizzes found" / "Try adjusting your search or filter criteria." | | |
| B3 | Category | User | `/categories/<unknown-slug>` | "Category not found" | | |
| C1 | Take quiz | User | Quiz detail → Start Quiz → answer all → submit | Result page `/quizzes/:slug/results/:id` with score and pass/fail | | |
| C2 | Leaderboard | User | Quiz detail while another user finishes the quiz | Leaderboard updates without reload; no "Not live" badge | | |
| C3 | Leaderboard | User | Quiz detail with the realtime hub unreachable | Badge "Not live: reload for new scores"; list still loads | | |
| C4 | Reviews | User | Quiz detail → Write a review → submit | Review appears in "Reviews"; summary updates | | |
| C5 | Reviews | Owner of a review | Delete review → confirm | Confirm dialog "Delete review"; review removed | | |
| D1 | Studio draft | User | `/quizzes/create` → title, category, one question → Save Draft | URL becomes `/quizzes/:id/edit`; badge "Unpublished changes" shown | | |
| D2 | Studio publish checks | Owner | Edit draft, clear one answer's text and untick every correct answer → Publish | Checklist "2 issues must be fixed before publishing:" under "Question 1"; no request sent | | |
| D3 | Studio publish checks | Owner | Click a checklist item | Page scrolls to that question; focus in the named field | | |
| D4 | Studio publish | Owner | Complete draft → Publish | "Publishing quiz..." then "Published quiz successfully"; badge "Unpublished changes" gone | | |
| D5 | Studio publish (no realtime) | Owner | As D4 with the hub blocked | Same result within 120 s through polling; never stuck on "Publishing..." | | |
| D6 | Studio stale draft | Owner | Save in two tabs, then save the older tab | Stale-draft banner with "Reload draft" | | |
| D7 | AI draft | Owner | Generate with AI → submit | Form filled with generated questions; nothing saved until Save Draft | | |
| E1 | Library | Owner | `/library` → each tab | Quizzes, saved, results and hosted sessions tabs load or show their empty state | | |
| E2 | Library actions | Owner | Row actions → archive, reactivate, duplicate | Each action shows a toast and updates the row | | |
| F1 | Host | Owner | Published quiz → Host Live Session | Join code and QR code on `/quizzes/:slug/host` | | |
| F2 | Join | User | `/join/:code` → Join Room | `/quizzes/participate/:id`; "Waiting for the host to start..." | | |
| F3 | Join | Guest | Phone viewport, `/join/:code` → name → Join as Guest | Same as F2 | | |
| F4 | Join | Guest | `/join/<unknown-code>` | "Session not found" | | |
| F5 | Participate | Guest | Host starts and advances; answer → Submit Answer | "Answer submitted! Waiting for results..." then score feedback | | |
| F6 | Participate reconnect | User | Drop the network for 10 s mid-question, restore | Screen resumes; if the re-join fails, an error toast appears | | |
| F7 | End session | Owner | End session → open report | "Session Ended" / "Final Standings" for players; `/quiz-sessions/:id/report` shows stats | | |
| G1 | Admin categories | Admin | `/admin/categories` → New Category → save | Category in the table; toast | | |
| G2 | Admin categories | Admin | Create a category with an existing name | Field error "Category already exists." | | |
| G3 | Admin categories | Admin | Toggle active / featured; reorder | Row badges update; order persists after reload | | |
