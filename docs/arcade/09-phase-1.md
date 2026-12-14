# Phase 1 · Solo Arcade

**Release decision on 2026-12-14 — hold.** The frontend integration is available for evaluation. No participant results, grading comparison or Android measurements have been recorded. Keep public deployments on Classic. The [prototype review](08-sprint-0.md) and [engineering gates](07-testing-and-metrics.md) remain open.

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
| ARC-08 | [Manual scenarios](../../frontend/VERIFICATION.md) and automated cases added | Run engineering checks, moderated sessions and rollback rehearsal before release |

The existing Solo endpoint has no client request identifier for deduplication. The submit guard blocks concurrent clicks. A lost response followed by a manual retry can still create a second result. Check the saved result before retrying and keep the pilot on hold until recovery is verified.

Source review covered keyboard ownership, focus after reorder, stacked matching columns, touch targets and disabled states. The repository UI detector was absent. No build, project tests or browser checks were run for this integration. See the quiz feature's `arcade.utility.test.ts` and `take-quiz.container.test.tsx` for the new regression cases.
