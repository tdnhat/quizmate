# Implementation roadmap

Estimates assume one full-stack developer, fixture artwork and no new grading API. Re-estimate after prototype review. The 24–35 working days below cover engineering through pilot readiness. Recruitment and observation time are additional.

| Phase / sprint | Work and dependency | Exit criterion | Days |
| --- | --- | --- | --- |
| 0 / 0 | Trace Solo and Retry, prepare fixtures and prototype all three boards. Compare Runner renderers. | Usability checks pass and renderer decision is recorded. | 3–5 |
| 1 / 1 | ARC-01 selector and ARC-02 registry after prototype review. Build registry first. | Coverage preview equals the actual play sequence. Disabled flag restores Classic. | 4–6 |
| 1 / 2 | ARC-03 Connect and ARC-04 Timeline depend on ARC-02. | Pointer and keyboard produce identical payloads for each board. | 5–7 |
| 1 / 3 | ARC-05 Runner depends on ARC-02 and renderer decision. | Each gate maps to its original ID. Motion and stationary controls pass. | 7–10 |
| 1 / 4 | ARC-06 Mixed Play combines ARC-03–05. ARC-07 integrates review and Retry. ARC-08 validates accessibility, performance and measurements. | All pilot gates pass, including submission recovery and rollback rehearsal. | 5–7 |

## Delivery checklist

- ARC-01 · Add opt-in entry, coverage counts, instructions and default-off pilot flag.
- ARC-02 · Register games, implement eligibility, maintain original order and test fallback.
- ARC-03 · Implement connection editing, unique targets and accessible announcements.
- ARC-04 · Implement reordering, focus restoration and explicit confirmation.
- ARC-05 · Implement lane selection, input cleanup and reduced motion.
- ARC-06 · Preserve drafts across game transitions and handle incomplete answers.
- ARC-07 · Reuse Solo submit, exercise failure recovery and verify review visibility.
- ARC-08 · Run the [validation plan](07-testing-and-metrics.md) when authorized, collect pilot observations and record a release decision.

Each epic requires a documented acceptance result, relevant regression coverage and no unintended changes to Classic. Apply the repository UI review workflow to implemented screens before handoff.

## After the pilot

| Phase | Sequence | Gate |
| --- | --- | --- |
| 2 · Expanded learning | Sort Rush, Word Forge, Memory Garden | Confirm category metadata, tile generation and pair validation separately. |
| 3 · Multiplayer | Team Relay, Knowledge Rescue | Approve team rules and verify reconnect and private clue handling with multiple clients. |
| 4 · Advanced games | Treasure Maze, Island Builders, Escape Room | Prototype one game at a time. Approve content requirements and production costs before expansion. |

Enable only for a volunteer pilot cohort. Stop new Arcade starts on grading mismatches, unexpected result exposure or duplicate results. Disable the entry flag and retain Classic and existing results. Let active runs finish in Classic with their current drafts when the flag change is observed.
