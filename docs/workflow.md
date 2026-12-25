# Delivering a QuizMate change

**Current guidance** · [Team QM](https://linear.app/quizmate/team/QM/all) · [Agent permissions](../AGENTS.md) · [Verification](verification.md)

Keep one live spec in the issue description. A shared Linear document can hold decisions spanning several issues. Link it from each issue and keep local acceptance criteria there. Use comments for review decisions and evidence. Avoid per-task Markdown files and duplicate status tables.

## Linear identifiers

Use the child ID returned by [team QM](https://linear.app/quizmate/team/QM/all) for commits, PRs, delivery records and reports. For example, work on `QM-120` under epic `QM-112` uses `QM-120` in the commit subject. Follow the [Git naming examples](../AGENTS.md#git-naming) for new branches.

When an older branch, commit or ticket uses a previous team prefix, look up the same issue number under QM. Confirm the team, title and scope before linking it. Preserve historical Git references and use the current Linear URL for new links. Reuse the same issue across the rename.

## Implementation tracking

Apply this rule to features, small fixes, refactors, tests, configuration, tooling and documentation. Planning, investigation and review alone stay read-only unless the user requests a Linear update. When switching to implementation, follow these steps before editing.

1. Verify workspace and team. Find the epic and matching child by ID, outcome, affected module and prior decisions. Include closed work in the search to catch replacements. Continue the same child across sessions, skills and commits. After an uncertain write, read back before retrying.
2. Confirm the child ID, parent and scope before editing. Set In Progress when work starts. Without a confirmed ID continue read-only discovery. If access fails later, record pending updates and reconcile when access returns.
3. Update the same issue at decisions, blockers and delivery. Self-review at handoff and reconcile the parent immediately.

## Epics and issues

Use a Linear parent issue titled `[Epic] <outcome>` for a coherent outcome with a finish condition. Use the Epic / Kết quả template. Describe who benefits, success, scope, exclusions, dependencies and closure criteria. Reuse an existing umbrella issue where appropriate. Attach even small fixes via the actual Parent field. Keep project, labels and dependencies intact.

Create a child only for an independently deliverable result. Keep steps, review, tests and retries for that result together. Keep speculative ideas in the epic until selected. Use the appropriate team template, module prefix and applicable Type, Area and Stack labels. Replace prompts with concrete content in the issue language.

| Description section | Include |
| --- | --- |
| Context | Actor, current behavior, impact and source or reproduction |
| Outcome | Desired change, boundaries, exclusions and relevant variants |
| Decisions | Relevant constraints, dependencies, risks and links to approved designs or contracts |
| Acceptance | Stable AC IDs with observable results and how to check them |
| Continuation | For paused work, last confirmed outcome, exact gap and next action or trigger |

Keep short fixes concise. Preserve original decisions, AC IDs and evidence when refining existing cards. Link the delivery comment or PR. Do not duplicate status tables.

## Self-review and cleanup

| Linear state | Use |
| --- | --- |
| Backlog | Valid work deferred until a named trigger or decision. |
| Todo | Agreed work ready to start or resume, including outstanding checks. |
| In Progress | Actively implementing or correcting a failed check. |
| In Review | Temporary while the agent checks the diff and evidence. No routine human approval queue. |
| Done | Agent has recorded approval against every required AC and checked KB impact. |

Use [qm-verify](../.agents/skills/qm-verify/SKILL.md) to compare the actual revision, scope, affected consumers, regressions and [evidence](verification.md). Record the decision, revision or local diff, limitations and merge/release status. Move straight to Done when all required variants pass or have explicit owner waivers. Local delivery suffices when that is the agreed outcome. Require merge, deployment or live proof when part of the AC. A commit or green suite alone is insufficient. Self-review grants no waiver, protected PR approval, push, test, migration or deployment permission.

Resolve routine choices within approved scope, including design alignment. Escalate material scope changes and reserved decisions only. For incomplete work, state the missing evidence and next action. Return paused work to Todo or Backlog. Reopen the same card when its outcome fails.

At handoff scan related siblings for overlap. Mark a true duplicate with a link to the canonical issue. Cancel only confirmed abandoned or superseded scope with a reason and successor when applicable. Preserve unresolved obligations on a named surviving issue. Age or inactivity alone is insufficient. Preserve history and avoid deletion. For a workspace cleanup, paginate all issues, inspect descriptions and evidence, preserve archived records and verify parent links and final states after writes.

Close an epic after all children are terminal and the overall outcome is evidenced. Cancel a superseded epic with its replacement linked. Reopen the parent when work resumes.

## Acceptance criteria

Keep stable IDs (`AC-01`, `AC-02`) in the issue. Each describes a precondition, action and observable outcome. Split independently failing behaviors. List relevant variants explicitly, e.g. three question types × enabled and disabled. Keep IDs when revising scope and record who approved a change. Link the [delivery record](verification.md#delivery-record).

## Feature / Improvement

Use [qm-spec](../.agents/skills/qm-spec/SKILL.md) for the requested stages. Keep drafts in chat until a Linear update is authorized.

1. **Brainstorm** when exploring ideas or resolving a product choice. Check existing behavior, challenge assumptions and compare viable options. Ask dependent questions only after their prerequisites are settled.
2. **Spec.** Name the actor, outcome, exclusions and business rules. Cover a failure or permission boundary and relevant UI states.
3. **Plan.** Trace the caller, operation, persisted effect and read-back. Order independently verifiable outcomes by dependency. Map each to AC, affected files, reuse, contract changes, risks and checks. Skip unaffected layers.
4. **Review.** Before handoff, check coverage, dependencies, recovery and whether another engineer could execute the plan. Flag blocked work. Confirm material scope changes and risks with the decision owner. Existing explicit approval covers unchanged scope. Split independently deliverable outcomes into linked issues when necessary.

## UI design and comparison

1. For a new screen or changed interaction, use [qm-design](../.agents/skills/qm-design/SKILL.md) after defining the user outcome and before planning dependent implementation. Match each affected route, role and state to the confirmed Stitch frame or approved export. Use the [design system](design-system/README.md) for shared controls and variants.
2. Reuse existing approvals. For new screens or material changes to layout or interaction, self-review the proposed design against the agreed requirements and record the decision before coding that part. Refer material scope changes or explicitly reserved choices to the owner. Record the reference, decision and agreed differences on the tracked issue. If a frame is missing, prepare a prompt or document a compatible fallback within the agreed scope. Continue independent work. Planning alone leaves Linear and Stitch unchanged unless explicitly requested.
3. For a local correction restoring an approved frame or component rule, use the short bug path and cite the existing reference. No new frame or approval is needed for unchanged decisions.
4. Apply [qm-implement](../.agents/skills/qm-implement/SKILL.md) and the [guardrails](design-system/ui-ux-guardrails.md). Compare the running UI with [qm-visual-qa](../.agents/skills/qm-visual-qa/SKILL.md) before handoff. Include pending comparisons in the same AC record as functional verification.

## Release

Use [qm-release](../.agents/skills/qm-release/SKILL.md) for readiness, recovery planning and live verification. Check automatic triggers before a change reaches main. Track rollout evidence separately from issue completion. A release request must cover the target and any associated migration before triggering the combined workflow.

## Bug Report

For a local bug with an agreed rule and no contract, data, permission or concurrency risk, keep four items in one issue: problem, reproduction with expected and actual results, cause and fix, regression AC with evidence. Reuse approval. Skip a separate plan.

For wider changes:

1. Record environment, role and minimal steps. Mark unconfirmed reports explicitly. Separate a suspected cause from a demonstrated one.
2. [Isolate](../.agents/skills/qm-debug/SKILL.md) the failing boundary, smallest fix and adjacent behavior to preserve. Define a regression case that fails before the fix and passes afterwards. For a local fix this is the plan.
3. Review the expected behavior against the existing rule. If the rule itself must change, use the feature path. Add a technical plan for risky data or contract changes.

Use [Refactor / Tech Debt](../.agents/skills/qm-refactor/SKILL.md) for unchanged behavior with explicit invariants. Use **QA / Rollout Phase** for dependencies, routes and environment-specific sign-off. Neither requires a second feature spec.

## Implementation and knowledge

Use [targeted KB retrieval](../kb/README.md#targeted-retrieval). Use [qm-implement](../.agents/skills/qm-implement/SKILL.md) for defined changes. Apply [qm-pattern](../.agents/skills/qm-pattern/SKILL.md) before coding without a compatible precedent. For realtime or background jobs cover duplicate delivery, recovery and authoritative read-back.

Use the [Git conventions](../AGENTS.md#git-naming) and include the issue ID in each implementation commit and PR. Update curated KB behavior and regenerate indexed facts as required by the root rules. Reserve [ADRs](adr/) for durable architectural decisions.
