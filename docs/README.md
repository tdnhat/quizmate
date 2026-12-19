# QuizMate documentation

| Question | Maintained source |
| --- | --- |
| Which rules and workflows apply? | [Root instructions and task selector](../AGENTS.md) · [Domain terms](../glossary.md) |
| How does a feature work? | [Backend digest](../kb/digest.md) · [Frontend digest](../kb/frontend/digest.md) · [KB schemas and retrieval](../kb/README.md) |
| Where are implementation examples? | [Backend guide](backend-development.md) · [Frontend setup](../frontend/README.md) · [Architecture](../kb/architecture/overview.md) |
| Which UI rules apply? | [Visual standard](design-system/README.md) · [Consistency rules](design-system/consistency-rules.md) · [Runtime components](../kb/architecture/frontend-design-system.md) · [UI review](../kb/architecture/frontend-ui-review.md) |
| How do I check a flow or release? | [Role and flow matrix](../frontend/VERIFICATION.md) · [Visual capture tools](../tools/redesign/README.md) · [Deployment](container-deployment.md) |
| What is available in Arcade? | [Student routes and prototypes](arcade/README.md) · [Backend](../kb/areas/arcade.md) · [Frontend](../kb/frontend/areas/arcade.md) |

## QuizMate documentation standard

Use one maintained source per decision. Link to it with relative paths from summaries, skills and examples. Keep the existing language of each guide. Use a descriptive heading and identify scope, evidence and outstanding limits. For mixed pages label the relevant section. Use these four statuses outside the [KB metadata schema](../kb/README.md).

- **Current** describes behavior confirmed in the owning source, or a rule explicitly identified as guidance. Check routes, controllers, configuration and workflows at the revision in use. A deployment requires separate evidence.
- **Draft** covers proposed changes and unverified acceptance criteria. Link to the current owner. Promote only the parts confirmed in source.
- **History** preserves dated decisions, results and limitations. Mark superseded instructions where readers could still follow them.
- **Reference** covers snapshots, examples, fixtures and prototypes. Identify data source and access limits. Generated catalogs and galleries are refreshed from their inputs.

Keep each skill in `skills/<name>/SKILL.md` with a matching YAML `name`, a task-specific `description` and a link to the shared rules. Keep workflows distinct when authorization, persistence or publication risks differ. Update affected links and discovery aliases before retiring a page. Preserve unique decisions, examples and unresolved checks.

## Plans and evidence

| Status | Documents |
| --- | --- |
| Draft | [Authoring notes](../TEMP-ui-tao-bai.md) · [Review backlog](review-refactor-plan.md) · [UX plan](ux-completion-plan.md) · [Arcade plans](arcade/12-arcade-redesign-plan.md) and [UX follow-up](arcade/17-arcade-ux-plan.md) |
| History | [ADRs](adr/) · [Architecture decisions](../kb/architecture/decisions.md) · [Changelog](../CHANGELOG.md) · [API changes](../kb/api/changes.md) · [PR 6 QA](ux-pr6-qa.md) · [Route coverage](../tools/redesign/route-coverage.md) · [Arcade rollout](arcade/16-arcade-validation-and-rollout.md) · [Solo pilot](arcade/solo/pilot.md) |
| Reference | [Design snapshot](design-system/artifact/README.md) · [Gallery](design-system/gallery.html) · [Aqua Pop](aqua-pop.md) · [Classic](arcade/13-arcade-prototype.md) · [Treasure Island prototype](arcade/18-treasure-island.md) |
