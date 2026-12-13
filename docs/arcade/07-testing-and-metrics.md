# Testing and metrics

These are planned checks. No pilot results have been collected.

## Engineering gates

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

## Prototype test

Recruit at least five volunteer learners for formative testing. Alternate Classic-first and Arcade-first sessions using equivalent question sets. Ask each learner to connect a pair, move a card and select a gate without coaching. Measure time from first display to first intentional valid action for each board. Record accidental actions, corrections and requests for help. Revise any board where fewer than four of five learners succeed unaided within 15 seconds.

## Pilot measurement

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
