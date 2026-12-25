# Delivering a QuizMate change

**Current guidance** · [Team QUI](https://linear.app/quizmate/team/QUI/all) · [Agent permissions](../AGENTS.md) · [Verification](verification.md)

Keep one live spec in the issue description. A shared Linear document can hold decisions spanning several issues. Link it from each issue and keep local acceptance criteria there. Use comments for review decisions and evidence. Avoid per-task Markdown files and duplicate status tables.

## Implementation tracking

Apply this rule to features, small fixes, refactors, tests, configuration, tooling and documentation. Planning, investigation and review alone stay read-only unless the user requests a Linear update. When switching to implementation, follow these steps before editing.

1. Verify the QuizMate workspace and team QUI. Check the supplied ID or search by outcome. Continue on the same open issue across sessions and commits. For new work create a dedicated issue with the module, scope, applicable labels and observable AC. Link related work when relevant.
2. Confirm the issue ID and set In Progress. If no ID can be confirmed, report the blocker and limit work to read-only discovery. After an uncertain create result, search again before retrying to avoid duplicates.
3. Record meaningful milestones, blockers and outstanding checks on the issue. At handoff include the branch, commit or PR when available and evidence for each AC. Move reviewable work to In Review. Keep unfinished work In Progress. A local commit alone does not meet Done criteria.

## From intake to handoff

| Linear state | Action and exit condition |
| --- | --- |
| Backlog | Find an existing issue first. Choose a template, prefix the title with the module and select the applicable Type, Area and Stack labels. Link dependencies. |
| Todo | Confirm the rule and acceptance criteria. Separate feature design from the spec. For a local bug use the short path below. Record existing approval and flag unresolved choices with Decision Needed. |
| In Progress | Implement the agreed scope in observable slices. Link the branch or PR. If a requirement changes, update the spec and review the affected decision before proceeding. |
| In Review | Compare the diff and [evidence](verification.md) with every criterion. Return failures to In Progress. Keep missing checks visible. |
| Done | Require evidence for each AC or an explicit waiver by the decision owner. Confirm review, KB impact and merge for code changes. Link the result. Record deployment separately. |

Use Duplicate with a link to the original or Canceled with a reason. Implementation authorizes tracking that work. If access fails after the ID is confirmed, report pending updates and sync them when access returns. A status change never grants permission to run checks, push, migrate or deploy.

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
2. Reuse existing approvals. For new screens or material changes to layout or interaction, resolve the proposed design with the decision owner before coding that part. Record the reference, decision and agreed differences on the tracked issue. If a frame is missing, prepare a prompt or propose a documented fallback for approval. Continue independent work. Planning alone leaves Linear and Stitch unchanged unless explicitly requested.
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
