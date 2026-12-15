# QuizMate Arcade

## Topic practice

Students open `/arcade` when the frontend is built with `VITE_ARCADE_PRACTICE=true`. Practice history and review are independent of Solo results.

- [Game rules and practice flow](12-arcade-redesign-plan.md)
- [API, data model and import](14-arcade-api.md)
- [Frontend routes and session recovery](15-arcade-frontend.md)
- [Validation, remaining pilot checks and rollback](16-arcade-validation-and-rollout.md)
- [Arcade UI/UX upgrade plan](17-arcade-ux-plan.md)
- [Treasure Island](18-treasure-island.md) at `/__arcade` is the development-only Phaser adventure.
- [Classic prototype](13-arcade-prototype.md) at `/__arcade/classic` uses fixtures.

## Earlier Solo pilot

Keep `VITE_ARCADE_PILOT` off in public deployments. The Solo pilot uses ordinary quiz grading and remains on hold pending usability, device and grading checks.

- [Pilot scope, acceptance criteria and rollback](solo/pilot.md)
- [Engineering checks and pilot metrics](solo/testing.md)
- [Local lab and observations](solo/lab.md)
- [Game compatibility and concepts](solo/game-design.md) and [research](solo/research.md)
