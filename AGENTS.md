# QuizMate

Start with the user's requested result. For a plan or review, leave implementation untouched unless requested. Run builds, project tests and lint only when explicitly requested. Never infer permission to deploy, migrate a shared database or push from permission to implement.

## Choose by task

Read the matching SKILL.md under `skills/` if automatic discovery is unavailable. For a cross-stack change trace one user action across both sides, using only the relevant guides.

| Task | Skill |
| --- | --- |
| Scope a feature, compare reuse options or plan delivery | [quizmate-feature-plan](skills/quizmate-feature-plan/SKILL.md) |
| Implement a .NET endpoint or business operation | [quizmate-backend-change](skills/quizmate-backend-change/SKILL.md) |
| Implement a React screen, form or data flow | [quizmate-frontend-feature](skills/quizmate-frontend-feature/SKILL.md) |
| Change persisted structure or migrate existing data | [quizmate-ef-migration](skills/quizmate-ef-migration/SKILL.md) |
| Change draft, publication or runtime version selection | [quizmate-draft-publish](skills/quizmate-draft-publish/SKILL.md) |
| Review a feature diff or check readiness before handoff | [quizmate-feature-review](skills/quizmate-feature-review/SKILL.md) |

## Shared rules

- Work from the repo root. Read `kb/digest.md` or `kb/frontend/digest.md` for the affected side, then retrieve the relevant area with `python3 -B tools/kb.py area <key>` or `fe-area <key>`. Confirm current behavior in source. Prefer the names in `glossary.md` and the nearest maintained example.
- For changes to indexed facts, regenerate with `python3 -B tools/kb.py generate`, inspect the diff and run `python3 -B tools/kb.py check`. Update the relevant curated page when behavior changes. Keep generated catalogs machine-owned.
- Report the checks actually run, outstanding risks and any deliberate contract changes. Keep local secrets and runtime logs out of commits.
