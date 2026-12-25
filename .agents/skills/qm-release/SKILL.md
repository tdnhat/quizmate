---
name: qm-release
description: Assess QuizMate release readiness, plan rollback, or follow an explicitly authorized rollout and verify the live revision. Use qm-implement for pipeline changes.
---

# Release readiness

Follow [shared rules](../../../AGENTS.md).

## Assess readiness

Default to read-only. Resolve [QM child IDs](../../../docs/workflow.md#linear-identifiers) from the release commits and PRs. Identify the exact revision, target environment, merge and CI evidence, pending AC, waivers and owner. Compare the [deployment guide](../../../docs/container-deployment.md) with the current [release workflow](../../../.github/workflows/release.yml) and its called workflows. Check whether a run already exists.

- A push to main triggers Release. Manual dispatch on main also runs the backend migration path. Render may deploy independently. Check compatibility while old and new clients, API and schema coexist.
- For data changes consult [migration guidance](../../../kb/backend/patterns/ef-migration.md). Verify target alignment without exposing secrets, backup evidence, restore feasibility and rollback compatibility.
- Identify the prior working artifacts, rollback owner and stop conditions. If reverting the app would break the schema, document a forward repair or approved recovery plan.

## Execute only within authorization

Confirm the requested target and all side effects before triggering anything. Release readiness grants no push, deployment, migration or rollback authority. If a run fails or its outcome is uncertain, inspect its jobs and persisted effects before any retry. Stop on target mismatch, failed backup, migration failure or failed health checks. Report the last confirmed step and recovery options.

## Verify and report

Check the live API revision separately from workflow success. Review readiness at /health/ready, the /api/curriculums response, production CORS and the deployed frontend version and API origin. Verify the affected user journey with approved data and a safe read-back where applicable. Respect permissions for project checks.

Report target, revision per service, run links, migration outcome, observed smoke results, unresolved risks and recovery owner. Distinguish readiness, merge, rollout and verified production behavior.
