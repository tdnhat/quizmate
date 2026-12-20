# QuizMate

Start with the user's requested result. For a plan or review, leave implementation untouched unless requested. Run builds, project tests and lint only when explicitly requested. Never infer permission to deploy, migrate a shared database or push from permission to implement.

Use the [documentation map](docs/README.md) for ownership and status. Commands in guides and historical checklists do not grant execution permission.

## Git naming

- Name branches `type/branch-name`, for example `feat/aqua-pop-p00-p03`. Never use `codex` anywhere in a branch name.
- Write commit subjects as `type(scope): message`, for example `feat(ui): unify Aqua Pop controls`.

## Choose by task

Use only the matching workflow below. The Git links in `.agents/skills/` point to these same files. If discovery fails or Windows checks them out as text, open the canonical file directly. For a cross-stack change trace one user action across both sides.

| Task | Skill |
| --- | --- |
| Scope a feature, compare reuse options or plan delivery | [quizmate-feature-plan](skills/quizmate-feature-plan/SKILL.md) |
| Implement a .NET endpoint or business operation | [quizmate-backend-change](skills/quizmate-backend-change/SKILL.md) |
| Implement a React screen, form or data flow | [quizmate-frontend-feature](skills/quizmate-frontend-feature/SKILL.md) |
| Review a feature diff or check readiness before handoff | [quizmate-feature-review](skills/quizmate-feature-review/SKILL.md) |

For schema changes, backfills or snapshots, use the backend workflow and [EF migration pattern](kb/patterns/ef-migration.md). For autosave, publication or runtime revision selection, use the affected implementation workflow and [draft and publish pattern](kb/patterns/draft-publish.md). For planning or review, consult the same patterns without changing implementation.

## Shared rules

- Work from the repo root. Read `kb/digest.md` or `kb/frontend/digest.md` for the affected side, then retrieve the relevant area with `python3 -B tools/kb.py area <key>` or `fe-area <key>`. Confirm current behavior in source. Prefer the names in `glossary.md` and the nearest maintained example.
- For changes to indexed facts, regenerate with `python3 -B tools/kb.py generate`, inspect the diff and run `python3 -B tools/kb.py check`. Update the relevant curated page when behavior changes. Keep generated catalogs machine-owned.
- Report the checks actually run, outstanding risks and any deliberate contract changes. Keep local secrets and runtime logs out of commits.
