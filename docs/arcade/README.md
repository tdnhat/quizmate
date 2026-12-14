# QuizMate Arcade

## Standalone practice redesign

The [Arcade redesign plan](12-arcade-redesign-plan.md) describes a standalone practice area where learners choose a topic, play a mix of short games and review mistakes. Practice history stays separate from Solo results.

Students reach `/arcade` when the frontend is built with `VITE_ARCADE_PRACTICE=true`. It runs on the [Arcade API](14-arcade-api.md); see the [frontend foundation](15-arcade-frontend.md) and the [validation and rollout guide](16-arcade-validation-and-rollout.md). Open `/__arcade` in the development server to try the [practice prototype](13-arcade-prototype.md) with sample data in the current tab. The documents below cover the earlier Solo pilot and labs.

## Current Solo pilot

Phase 1 is implemented behind a default-off frontend flag. The pilot remains on hold pending usability, device and grading checks.

A teacher publishes a quiz once. A learner can connect concepts, arrange a sequence or steer through an answer gate using that same publication. The first pilot asks whether these interactions help learners finish a quiz and remember the material a day later.

## Reading guide

| Decision | Document |
| --- | --- |
| Which product patterns are worth testing? | [Research](01-product-research.md) |
| Who can play and what counts as a result? | [Requirements](02-product-requirements.md) |
| How do the eleven games work? | [Game design](03-game-design.md) |
| What does a learner see and control? | [User experience](04-user-experience.md) |
| Where do answers and scores go? | [Architecture](05-technical-architecture.md) |
| What ships first and what blocks release? | [Roadmap](06-implementation-roadmap.md) |
| How do we judge the pilot? | [Testing and metrics](07-testing-and-metrics.md) |
| What is implemented and how do I roll back? | [Phase 1 handoff](09-phase-1.md) |
| How do I try the three expanded learning games? | [Phase 2 lab](10-phase-2-lab.md) |
| How do we rehearse team turns? | [Phase 3 lab](11-phase-3-lab.md) |
| How can I play the prototypes? | [Sprint 0 lab](08-sprint-0.md) |

Start with three playable prototypes using fixtures. Advance to an opt-in Solo pilot only after the usability and grading checks pass. Classic remains available throughout. Live games, new authoring tools and persistent game rewards are later decisions.

Use the [repository glossary](../../glossary.md) for existing domain terms. Arcade names here describe proposed interfaces. Add adopted terms to the glossary before introducing them in code.
