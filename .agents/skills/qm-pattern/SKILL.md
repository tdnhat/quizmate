---
name: qm-pattern
description: Handle explicit GitHub pattern comparisons or research implementations before adopting an unfamiliar QuizMate pattern, library integration or architecture without a compatible local precedent. Skip routine reuse and syntax lookups unless research is explicitly requested.
---

# Pattern Discovery & Adaptation

Follow [shared rules](../../../AGENTS.md).

## When to use

- Introduce a new approach or library integration.
- Existing examples cannot satisfy a changed constraint, failure mode or major version.
- The user explicitly requests external implementation research.

## When NOT to use

For implicit routing only, skip research when any of these applies.

- A maintained local example covers the same behavior and risks.
- Official API documentation alone resolves a syntax question.
- Prior research covers the same versions, assumptions and constraints. Reuse its evidence and report the decision before coding.

## 1. Establish the local gap

State the required behavior and failure conditions. Inspect the relevant KB area, nearest source, tests and dependency versions. Identify exactly where the example falls short. If it fits, reuse it unless external research was requested.

## 2. Search and benchmark on GitHub

1. Search by pattern, framework and constraint. Try a second query targeting tests or a failure mode. Keep secrets, private code and user data out of queries.
2. Prefer official repositories, maintained production applications and tested templates. Check version compatibility, maintenance and license. Stars alone prove little.
3. Open the implementation, follow relevant calls and inspect available tests. Confirm supported APIs in official docs. A README or search snippet is insufficient. Never run untrusted external code.
4. For consequential or disputed choices compare two independent implementations when available. Disclose limited coverage.

## 3. Analyze

For each viable source identify ownership, data flow and assumptions. Trace the most relevant edge case, such as concurrent writes, cancellation or retry. Record what tests actually cover, operational costs and where the design would fail locally. Separate observations from inference.

## 4. Adapt

Map responsibilities to QuizMate modules and existing abstractions. Consult the applicable [implementation references](../qm-implement/SKILL.md#read-only-affected-guidance). Preserve contracts and invariants. Explain what to reuse, change or omit, including any dependency cost. Avoid wholesale copying and check licensing before reusing code.

## 5. Verify and report before coding

Send a short note before writing dependent code. Link directly to inspected GitHub files. For version claims cite the inspected tag or commit, including tests. If only a moving branch was inspected, name the branch and leave release compatibility unverified.

- **Pattern and gap** — required behavior and missing local support.
- **References** — source links and the technique observed in each.
- **Decision** — selected approach, rationale and main trade-off.
- **Adaptation** — local owner, changes and parts omitted.
- **Verification** — failure scenario and expected observable result.

External tests cannot establish QuizMate correctness. Never fabricate links or evidence.

## 6. Resume or stop

Resume authorized work after reporting a supported decision. End research-only requests here.

If credible source is inaccessible, compatibility remains unresolved or a product decision is missing, pause dependent edits. State the missing evidence and continue independent work. Never fill the gap by guessing.
