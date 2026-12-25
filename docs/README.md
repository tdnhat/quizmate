# QuizMate documentation

| Question | Maintained source |
| --- | --- |
| How do I take a Linear issue through delivery? | [Issue IDs](workflow.md#linear-identifiers) · [Epic and child issues](workflow.md#epics-and-issues) · [Self-review](workflow.md#self-review-and-cleanup) · [Quizmate issues](https://linear.app/quizmate/team/QM/all) |
| Which rules and workflows apply? | [Root instructions and task selector](../AGENTS.md) · [Domain terms](../glossary.md) |
| How does a feature work? | [Backend digest](../kb/backend/digest.md) · [Frontend digest](../kb/frontend/digest.md) · [KB schemas and retrieval](../kb/README.md) |
| Where are implementation examples? | [Backend patterns](../kb/backend/patterns/) · [Frontend setup](../frontend/README.md) · [Architecture](../kb/backend/architecture/overview.md) |
| Which UI rules apply? | [Visual standard](design-system/README.md) · [Interaction rules](design-system/README.md#consistency-rules) · [Runtime components](../kb/frontend/architecture/frontend-design-system.md) · [UI review](../kb/frontend/architecture/frontend-ui-review.md) |
| How do I verify a change? | [Acceptance checklist](verification.md) · [Visual capture tools](../tools/redesign/README.md) · [Deployment](container-deployment.md) |
| What is available in Arcade? | [Student routes and prototypes](arcade/README.md) · [Backend](../kb/backend/areas/arcade.md) · [Frontend](../kb/frontend/areas/arcade.md) |
| Where is the rationale? | [Decision index](../kb/shared/architecture/decisions.md) · [ADRs](adr/) |
| What changed? | [Changelog](../CHANGELOG.md) · [API history](../kb/shared/api/changes.md) |

## QuizMate documentation standard

Use one maintained source per decision. Link to it with relative paths from summaries, skills and examples. Keep the existing language of each guide. Use a descriptive heading and identify scope, evidence and outstanding limits. For mixed pages label the relevant section. Use these four statuses outside the [KB metadata schema](../kb/README.md).

- **Current** describes behavior confirmed in the owning source, or a rule explicitly identified as guidance. Check routes, controllers, configuration and workflows at the revision in use. A deployment requires separate evidence.
- **Draft** covers proposed changes and unverified acceptance criteria. Link to the current owner. Promote only the parts confirmed in source.
- **History** preserves dated decisions, results and limitations. Mark superseded instructions where readers could still follow them.
- **Reference** covers snapshots, examples, fixtures and prototypes. Identify data source and access limits. Generated catalogs and galleries are refreshed from their inputs.

Keep each skill in `.agents/skills/<name>/SKILL.md` with a matching YAML `name`, a task-specific `description` and a link to the shared rules. Keep workflows distinct when authorization, persistence or publication risks differ. Update affected links and routing rules before retiring a page. Preserve unique decisions, examples and unresolved checks.

## Earlier work

Use [Linear](https://linear.app/quizmate/team/QM/all) for active work. The [capture route list](../tools/redesign/route-coverage.md) remains input to the visual capture tool.
