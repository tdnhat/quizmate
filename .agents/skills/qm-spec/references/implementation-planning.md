# Build a plan someone else can execute

Start from the agreed outcome and AC. Trace a representative path in source. Identify the nearest reusable implementation. If the approach lacks a compatible precedent, route that research through qm-pattern before relying on it.

Group work into independently demonstrable outcomes. Keep the affected layers for one behavior together. Order slices by actual dependencies and mark independent work. Split into linked issue proposals only where outcomes can ship separately.

For each implementation slice, give the next engineer enough context to start without the chat history.

- **Outcome and AC** — name the visible change and covered IDs.
- **Dependencies** — identify prerequisites by task ID, including unresolved decisions.
- **Files and approach** — cite verified paths and relevant symbols, identify reuse and mark proposed new files explicitly.
- **Contracts and risks** — describe affected callers, payloads, permissions, persistence, compatibility and recovery where relevant. For events and jobs cover duplicates, retry and authoritative read-back.
- **Verification** — specify setup, action, expected result and evidence for each covered criterion. Include a failure path where applicable. Distinguish proposed checks from results already observed.

Scale detail to the request. For refactors preserve named invariants. For QA organize by environments, variants and evidence. For rollout identify prerequisites, signals to stop and recovery. Omit unaffected layers and repeated fields. Keep checks as instructions for later authorized execution.
