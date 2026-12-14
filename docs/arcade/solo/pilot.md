# Solo Arcade pilot

**Release decision on 2026-12-14 — hold.** The frontend integration is available for evaluation. No participant results, grading comparison or Android measurements have been recorded. Keep public deployments on Classic. The [prototype review](lab.md) and [engineering gates](testing.md) remain open.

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
