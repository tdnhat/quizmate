# Solo Arcade pilot

> **History.** The Solo integration and its build flag were removed. These notes preserve pilot proposals and evidence. See [current Arcade](../README.md).

**Release decision on 2026-12-14 — hold.** The frontend integration is available for evaluation. No participant results, grading comparison or Android measurements have been recorded. Keep public deployments on Classic. The [prototype review](#solo-arcade-lab) and [engineering gates](#testing-and-metrics) remain open.

## Entry and rollback

Use `VITE_ARCADE_PILOT=true` only in an isolated deployment for volunteers. The flag applies to everyone using that deployment. It does not assign cohorts. Omit it or set it to false for normal deployments.

Open a published Solo quiz without a quiz or question timer. Classic is selected first. Selecting a game shows sample moves before the attempt clock starts. The selector is absent on incompatible quizzes, pinned Smart Practice, Retry, assignments, Exam and Live.

For a local rollback rehearsal, set `localStorage.setItem('quizmate.arcade.disabled', 'true')` in a second tab on the same origin. The active tab observes storage changes and rechecks on focus. Verify the current draft and elapsed time in Classic, then finish normally. Remove the key for subsequent runs. For deployment rollback, disable the Vite flag and redeploy. Already loaded clients do not receive deployment changes automatically. Use the local override or the Use Classic button before finishing those runs. Reloading loses local progress.

## Acceptance record

| Item | Implemented behavior | Verification still required |
| --- | --- | --- |
| ARC-01 | Classic-first selector, sample instructions and per-mode counts | Check first use, narrow layout and timer start |
| ARC-02 | One ordered plan per mode, lazy boards and Classic fallback | Run eligibility and isolation cases |
| ARC-03 | Connect supports drag, selection, reassignment and unlinking | Compare pointer and keyboard payloads and screen reader announcements |
| ARC-04 | Timeline supports dragging, move buttons, focus restoration and confirmation | Check unchanged order and edits after confirmation |
| ARC-05 | Provisional Canvas crossing with taps, swipe, arrow keys and reduced motion | Compare Android renderers, verify touch and callback cleanup |
| ARC-06 | Drafts and confirmations survive navigation. Review points to missing responses | Exercise six-type Mixed Play, resize and renderer failure |
| ARC-07 | Existing Solo submission, review and Classic Retry. Ambiguous failures warn before resubmission | Compare grading, visibility and result counts after lost responses |
| ARC-08 | [Manual scenarios](../../../frontend/VERIFICATION.md) and automated cases added | Run engineering checks, moderated sessions and rollback rehearsal before release |

The existing Solo endpoint has no client request identifier for deduplication. The submit guard blocks concurrent clicks. A lost response followed by a manual retry can still create a second result. Check the saved result before retrying and keep the pilot on hold until recovery is verified.

Source review covered keyboard ownership, focus after reorder, stacked matching columns, touch targets and disabled states. The repository UI detector was absent. No build, project tests or browser checks were run for this integration. See the quiz feature's `arcade.utility.test.ts` and `take-quiz.container.test.tsx` for the new regression cases.

## Pilot acceptance criteria

| ID | User action | Observable outcome |
| --- | --- | --- |
| R1 | Open a published, untimed, unassigned Solo practice quiz with the pilot enabled. | Classic stays first. Show Arcade only when at least one question qualifies. Exclude Exam, Live and Retry entry points. |
| R2 | Select a specific game or Mixed Play. | Show game coverage and Classic count before starting. Mixed Play appears only for two or more eligible games. |
| R3 | Start a run. | Keep every question in the supplied order. A specific mode uses Classic for all other questions. Mixed Play applies the matching game per question. |
| R4 | Change a choice, revisit a question or switch to Classic. | Preserve the latest answer by question ID. Switching presentation never creates another result or resets elapsed time. |
| R5 | Confirm a move. | Show the recorded action and local progress only. Reveal correctness and explanations only through permitted result review. |
| R6 | Finish or leave. | Require a complete response to every question for Arcade submission. Focus the first incomplete response. Leaving early discards local progress after confirmation and sends no partial result. |
| R7 | Review a graded result. | Use normal visibility rules. Offer existing Classic Retry only when eligible. Keep game rewards out of grading and leaderboards. |
| R8 | Return with the feature disabled. | Existing Classic routes and controls remain usable without loading a game renderer. |

## Interaction rules

- For Connect, use two labeled columns and draw lines behind focusable buttons. On narrow screens allow selecting a source then a target in stacked lists. Announce both labels.
- For Timeline, stack numbered slots vertically on phones. Keep keyboard focus on the moved card. Provide visible move buttons as an alternative to dragging.
- For Runner, mirror the lanes with accessible buttons. Swiping changes one lane at a time. Keep visible selection text and require explicit confirmation.
- Keep touch targets at least 44 CSS pixels wide and tall. Test at 320 CSS pixels and 200% zoom. When a board cannot fit, retain the same response in Classic.
- Sound starts muted. Use a short optional confirmation sound. Reduced motion removes scrolling scenery and gate animation. Avoid flashing, color-only feedback and automatic advancement.
- Disable conflicting Classic shortcuts while a board owns focus. Restore them on return to Classic. Backgrounding stops animation and audio without changing quiz time.

## Testing and metrics

These are planned checks. No pilot results have been collected.

### Engineering gates

| Scenario | Pass condition |
| --- | --- |
| Eligibility and coverage | Test all six types, mixed sets, no compatible questions, duplicate labels and oversized boards. Every source ID appears exactly once. |
| Connect and Timeline | Reassign, unlink, reorder, undo and revisit. Reject incomplete pairs and unconfirmed order. Verify the original strings and IDs in the payload. |
| Runner | Test two and three lanes, swipe, keys, taps and reduced motion. No choice is recorded by timeout. Confirming twice produces one response. |
| Parity | Submit identical right, wrong and mixed answers in Classic and Arcade with local fixtures. Compare scores, publication IDs, visibility, completion and leaderboard behavior. |
| Recovery | Simulate a renderer exception, lost response, rapid double submit and an early exit. Preserve drafts on fallback. Avoid duplicate results and partial submissions. |
| Isolation | Verify Exam, Assignment, Retry, Live and flag-off flows. No game assets load on Classic. No answer key appears before release. |
| Accessibility | Complete all games keyboard-only, with a screen reader, at 320 CSS pixels and 200% zoom. Check focus, labels, muted sound and reduced motion. |
| Performance | Compare both Runner prototypes on the same mid-range Android phone and desktop for 60 seconds each. Require at least 30 frames per second in 95% of one-second windows and no active animation callbacks after exit. |

### Prototype test

Recruit at least five volunteer learners for formative testing. Alternate Classic-first and Arcade-first sessions using equivalent question sets. Ask each learner to connect a pair, move a card and select a gate without coaching. Measure time from first display to first intentional valid action for each board. Record accidental actions, corrections and requests for help. Revise any board where fewer than four of five learners succeed unaided within 15 seconds.

### Pilot measurement

Establish Classic baseline first. Randomly assign consenting learners to Classic or Arcade invitation for the same publication. Keep assignment stable for seven days and analyze by assigned group, including learners who decline Arcade. Use a separate matched Classic assessment at 24 hours for both groups. Record follow-up participation by group to expose attrition.

| Metric | Definition | Proposed target vs Classic |
| --- | --- | --- |
| Completion | First starts with a confirmed full result within 24 hours / first starts | +10% relative |
| Replay | Starters beginning a second full run of the same quiz within seven days / starters | +20% relative |
| Day-seven return | Starters beginning any quiz on day seven / starters | +10% relative |
| Early exit | First starts explicitly abandoned before submission / first starts | −15% relative |
| Recall | Mean learner percentage correct on the next-day assessment | At least Classic |
| Learnability | Median time to first intentional valid action per board | Under 15 seconds |

Use a consented pilot log with pseudonymous participant and run codes, assigned group, chosen mode, board, event time, completion state and aggregate assessment score. Record starts, exits, retries, confirmed results and return visits separately. Exclude Retry from full-run replay. Do not log answer text or personal identifiers. Use manual observation for the prototype and pilot if no approved analytics channel exists.

Report group sizes, raw counts, absolute rates and uncertainty alongside relative changes. For zero baselines report percentage-point changes only. Set sample size from the measured baseline before enrollment. Treat underpowered results as exploratory. Expand only after engineering gates pass, completion meets target and recall is at least Classic. If evidence is inconclusive, extend the pilot. If recall declines, revise the affected game before expanding.

## Game design

Read the prompt, manipulate the answer, confirm, then advance. Award one local progress marker per distinct completed question. Changing an answer never adds another marker. Wrong answers enter normal review when released. No pre-submit correctness cues, speed bonuses or lost lives in the pilot.

### Compatibility

A means eligible subject to the rules below. F means a future design requiring additional content or validation. A dash routes the question to Classic. Only the first three rows ship in the pilot.

| Game | SingleChoice | MultipleChoice | TrueFalse | FillInTheBlank | Matching | Ordering |
| --- | --- | --- | --- | --- | --- | --- |
| Connect | — | — | — | — | A | — |
| Timeline | — | — | — | — | — | A |
| Knowledge Runner | A | — | A | — | — | — |
| Word Forge | — | — | — | F | — | — |
| Sort Rush | — | — | F | — | F | — |
| Memory Garden | — | — | — | — | F | — |
| Team Relay | F | F | F | F | F | F |
| Knowledge Rescue | — | — | — | — | F | — |
| Treasure Maze | F | — | F | — | — | — |
| Island Builders | F | F | F | F | F | F |
| Escape Room | F | F | F | F | F | F |

### Pilot rounds

| Game and board | Controls and example | Difficulty and finish |
| --- | --- | --- |
| Connect · [Vietnam] ── [Hanoi] | Drag a line or select a country then a capital. Select a connection to remove it. Reusing an occupied target unlinks its old source and announces the change. | 2–6 pairs with unique labels on each side and equal column lengths. Confirm when every source has a distinct target. |
| Timeline · [Request] → [Process] → [Response] | Drag a card into a slot or move it with Up and Down controls. Announce its new position. | 2–8 distinct cards. Start in supplied order. Explicitly confirm even if unchanged. Any edit clears confirmation. |
| Knowledge Runner · [9] [7] [6] / avatar ↑ | Read “Which number is prime?” then steer toward 7 by swiping, using arrows or selecting a lane. Confirm to run through the gate. | 2–3 distinct, text-only lanes. Start with no selection. Increase lane count only when supplied. The crossing ends the round. No automatic lock or collision penalty. |

Reject boards with blank labels, missing IDs or clipped content. Never truncate or discard choices to fit. Use Classic for unsupported presentation. If the source question itself is invalid, show the existing quiz error instead of inventing an option.

### Future concepts

Each row is a design hypothesis. Use sample content until the stated dependency is available. The reward is local to the game. In collaborative play, show team feedback only when release rules permit it.

| Game and board | Input and example | Difficulty, reward and end | Error handling and prerequisite |
| --- | --- | --- | --- |
| Word Forge · S C _ _ _ L | Tap tiles H, O, O to form SCHOOL. Tap a slot to undo. | Add decoys as difficulty rises. Earn a word stamp on confirmation. End when all slots are filled and confirmed. | Review spelling later. Require an approved letter bank and accepted spelling policy. Otherwise use text input. |
| Sort Rush · statement → [True] [False] | Swipe “9 is prime” into False or tap a bin. | Increase category count for grouped content. Fill a tray per classified batch. Finish when all cards are placed. | Review misclassified cards later. Use Matching only with explicit category metadata. Otherwise show original input. |
| Memory Garden · [leaf] [leaf] | Flip paired term and definition tiles such as CPU and central processing unit. | Increase grid size. Grow one plant per verified pair until the bed is full. | Flip misses back. Require practice-only pair validation and opaque tile IDs. Otherwise use Connect. |
| Team Relay · A → B → C | Active member answers one prompt, such as ordering three events, then passes the baton. | Extend the route per round. One checkpoint per turn. End after the final prompt. | Review misses after release. Requires server turn ownership and reassignment on disconnect. Use standard Live without teams. |
| Knowledge Rescue · [term] ↔ [clue] | One partner reads “evaporation”, another chooses the matching process from clues. Rotate roles. | Increase clue count. Earn one bridge segment per confirmed pair. End at the far bank. | Review mismatches together. Requires private clue delivery. Reassign an absent partner or return to standard matching. |
| Treasure Maze · fork → [7] [9] | Steer to a numbered door for a prime-number prompt. | Add a third path. Collect one map fragment per decision. End at the exit after all prompts. | Routes rejoin so mistakes never block progress. Require equivalent path lengths. Otherwise use Runner. |
| Island Builders · [wood] → [bridge] | Answer a water-cycle question, then vote where to spend a shared token. | Larger goals require more turns. Each completed turn funds one token. End after the final build vote. | Review errors privately. Requires shared inventory and vote deadlines. Without a group use Classic. |
| Escape Room · desk → lock → exit | Arrange HTTP steps at the desk, then use a discovered clue at the lock. | Add linked puzzles. Award a key per solved station. End once all locks open. | Provide a clue after a failed lock. Requires authored dependencies and permitted immediate checking. Otherwise use Mixed Play where eligible. |

## Solo Arcade lab

Open [the lab](../../../dev/arcade/index.html) in a browser. No account, API or local server is required. The first three tabs cover Sprint 0. The remaining tabs cover [expanded learning](#expanded-learning) and [team games](#team-games). Each tab opens one fixture and discards the previous board. Reset repeats a round. Confirm reveals the sample solution and changes to Next. Nothing is saved.

### Scope and integration findings

| Fixture | Expected interaction | Future answer mapping |
| --- | --- | --- |
| Connect | Link Vietnam to Hanoi, Japan to Tokyo, France to Paris and Egypt to Cairo. Replace a link by choosing an occupied city. | Convert source indices to original answer IDs and city indices to supplied match option strings. |
| Timeline | Move Egg first, then Caterpillar, Chrysalis and Butterfly. Confirm the final order. | Emit the ordered original IDs. Keep the board permutation separate from the confirmed answer. |
| Runner | Select 7 and confirm. Moving between gates must leave the answer editable before confirmation. | Emit one original ID regardless of lane position. |

Sample solutions live in the lab only. Production must replace local checking with the normal result review. The Solo submit path converts answers with toAnswerFields and omits missing fields. Enforce completeness before passing Arcade answers to that path. Retain its publication ID, elapsed time and submission recovery.

The Retry utility checks ownership, release, Solo source, assignment exclusion and publication availability. It rebuilds missed questions and shuffles matching options. Never reuse lab indices across runs. Keep Retry in Classic.

### Renderer comparison

Open Runner performance. Select Canvas or Phaser and press Measure 60 s. Stay on the same visible tab without changing modes. Phaser loads version 3.90.0 from jsDelivr on demand. A failed load returns to Canvas. Record the renderer printed in the result.

Both renderers draw the same 600 × 300 pixel scene with the same movement clock and controls. The counter measures frame callbacks per second, not physical display refresh or touch latency. The target is at least 57 of 60 one-second intervals with 30 or more callbacks. Repeat on desktop and a mid-range Android device, then check that leaving Runner stops rendering. Use the same viewport and motion settings for each pair of runs.

### Desktop observations

| Desktop browser, 375 CSS pixels | Seconds at 30+ frame callbacks per second |
| --- | --- |
| Canvas 2D | 60/60 |
| Phaser 3.90.0 using Canvas | 60/60 |

Both met the desktop threshold in one recorded run each. Keep Canvas as the provisional default because it works offline without loading another library. Repeat both measurements on Android before making the production choice.

In a desktop browser at 375 CSS pixels, all three boards accepted the intended solution. At 320 CSS pixels, each board fit without horizontal scrolling. Mouse drags linked Vietnam to Hanoi and moved Egg to first place. Arrow navigation followed by confirmation selected 7. At 1280 CSS pixels, leaving Runner removed its canvas.

The UI review caught a redundant uppercase label style and a selected-tab click that reset progress. The label now uses sentence case and clicking the active tab preserves the board. The static UI scan returned no remaining candidates. Physical touch, screen reader behavior, high zoom, GPU use and callback cleanup still need independent verification.

### Moderated session

Give learners the three tasks without showing this answer sheet. Alternate the order of Classic and Arcade across learners. Use the same content for each comparison. Start timing at first board display. Record time to first intentional action, accidental selections, corrections, help requests and completion for each board. Ask which action felt unclear and whether the learner could explain their answer.

Use anonymous session numbers only. Recruit at least five volunteers. Apply the [pilot thresholds](#testing-and-metrics) before selecting a production renderer or starting integration.

### Expanded learning

The three new tabs use fixed sample data. No API, login, saved result or pilot flag is involved. Confirm finishes a round and Next cycles through all eight boards. Reset or switching games discards that round.

| Board | Try this | Expected behavior |
| --- | --- | --- |
| Sort Rush | Place Whale under Other, then move it to Mammal. Sort Bat and Otter as mammals and the rest as Other. | Changing a category keeps the remaining count stable. Confirm becomes available after all six placements. Review lists corrections. |
| Word Forge | Place T, remove it, then build EARTH. | A used tile becomes unavailable until removed. Confirm requires all five tiles. Review shows the sample word. |
| Memory Garden | Reveal cards 1 and 2. Then match 1 with 5, 2 with 4 and 3 with 6. | A mismatch remains visible until the next pick. Solved cards stay visible and locked. All three pairs unlock Confirm. |

Repeat using keyboard activation and at a narrow viewport. Check that Reset clears the board, selecting the current tab preserves it, and leaving Runner stops its renderer. Browser verification is pending.

#### Decisions before Solo integration

- **Sort Rush** needs authored categories and a defined mapping from placements to existing answers. An unselected choice can only mean Other when the author explicitly defines a binary grouping.
- **Word Forge** needs an approved tile bank, rules for repeated letters, accents, grapheme boundaries and alternate spellings. The current learner payload hides accepted answers. Keep the sample solution inside this lab.
- **Memory Garden** needs opaque card IDs and a practice-only pair check that permits immediate feedback. Keep published answer keys out of the client.

Keep all three boards outside the Solo registry while these decisions and Phase 1 pilot acceptance remain open.

### Team games

Both games simulate handoffs on one device. No accounts, network sessions or persisted scores are involved. Anyone with access to the page can inspect the fixtures. Hiding a term only clears it from the visible board.

#### Team Relay

Players A, B and C take one astronomy question each. Select Ready, choose an answer and confirm. A checkpoint means the turn was completed. Use Skip absent player to pass the same question without the previous selection. The next scheduled turn keeps its original owner. Review appears after three confirmations.

#### Knowledge Rescue

Player A reads the term and describes it aloud without naming it. Hide the term and pass the device to B. B chooses the process and confirms. The reader alternates each round. The bridge gains one segment per completed pair, with two, three and four choices respectively. Either player can switch the current pair to solo matching. The final review compares all choices with the sample solutions.

#### Pending checks

- [ ] Change a choice before confirming. Verify one checkpoint per confirmation and no early correctness feedback.
- [ ] Skip a player with a draft. Verify the replacement sees the same prompt with no selected answer.
- [ ] Hide the clue. Check that neither the previous heading nor status reveals it during the handoff.
- [ ] Switch tabs or reset mid-turn. Verify the next board starts clean and Next cycles back to Connect after Rescue.
- [ ] Before Live integration, agree on team membership, reassignment and release rules. Verify server-enforced turn ownership, duplicate confirmations, reconnect and private clue delivery with separate clients.

These are proposed rules. The Phase 1 pilot and multiplayer release gates remain open.

## Research and design decisions

Desk research reviewed on 2026-12-13. The product guides establish available interactions. They supply no comparative evidence of learning gains for QuizMate.

| Source and observed behavior | Design decision | What could go wrong |
| --- | --- | --- |
| [Wordwall](https://discover.wordwall.net/differentiate-an-activity/) lets authors switch activity templates using the same content. | Derive eligible modes from each published question. | A converted activity can change the skill being tested. Keep the original response semantics. |
| [Kahoot!](https://support.kahoot.com/hc/en-us/articles/43381734820627-Kahoot-question-types-videos) offers puzzles, sliders and image pins. | Start with sequence manipulation using Ordering. | Image pins would require new authoring and grading data. Defer them. |
| [Blooket](https://help.blooket.com/hc/en-us/articles/16183965989399-How-to-Play-a-Solo-Game-in-Blooket) lets a learner select a set before a Solo game mode. | Show eligible games on the selected quiz with coverage counts. | A learner may mistake partial coverage for a full quiz. Keep all questions in the run. |
| [Gimkit](https://help.gimkit.com/en/article/one-way-out-1r1wkq3/) links answering to energy for movement in a shared world. | Test movement as the answer itself in Runner. | Motor demands can dominate recall. Allow stationary selection and untimed reading. |
| [Quizlet Live](https://help.quizlet.com/hc/en-us/articles/360030985431-Starting-a-game-of-Classic-Quizlet-Live-in-teams-mode) asks teams to match terms and definitions. | Prototype complementary clues in Knowledge Rescue. | One learner may dominate. Rotate who holds each clue and who confirms. |

### Learning evidence

[Sailer and Homner, The Gamification of Learning (2020)](https://link.springer.com/article/10.1007/s10648-019-09498-w) reported positive aggregate effects across cognitive, motivational and behavioral outcomes. Motivational and behavioral findings were less stable in higher-rigor subsets. The analysis covers varied interventions and cannot predict the effect of a particular game here.

Test three hypotheses separately. Connect may reduce the effort of navigating dropdowns. Timeline may make sequence errors easier to spot before submission. Runner may increase voluntary replay while introducing accidental selections. Compare corrections, unintentional inputs and next-day recall against Classic in the [pilot](#testing-and-metrics).

### Why these three first?

Connect and Timeline reuse existing answer structures with little rendering complexity. Runner tests whether movement adds enough value to justify a game renderer. Word Forge needs a safe letter bank, Memory needs a way to check a pair, and team games need shared state. Keep these outside the first release.
