# QuizMate Arcade

## Standalone games

Arcade is a separate student destination. QuizMate authors and publishes the current games. A game can start without a quiz, publication, assignment or topic session. Game progress belongs to Arcade and never contributes to quiz grades. Topic practice remains available inside Arcade.

Treasure Island runs at `/arcade/treasure-island` with its own save. Its level definitions and Tiled maps are curated by QuizMate. Future teacher tools will let teachers configure games from supported templates and publish their own versions in Arcade. Teacher authoring is outside the current release.

The library features Treasure Island above topic practice. Saved island and star counts come from the Student campaign API. The game menu resolves any differences between local and server saves. The library previews use sample progress on [desktop](images/library-d.webp) and [mobile](images/library-m.webp).

## Topic practice

Students can enable Developer mode in `/settings` and follow Open Arcade. `VITE_ARCADE_PRACTICE` sets the initial default only. Practice history and review are independent of Solo results.

- [Original plan and game rules](12-arcade-redesign-plan.md)
- [API, data model and import](14-arcade-api.md)
- [Frontend routes and session recovery](15-arcade-frontend.md)
- [Historical validation and proposed rollout](16-arcade-validation-and-rollout.md)
- [Arcade UI/UX upgrade plan](17-arcade-ux-plan.md)
- [Treasure Island](18-treasure-island.md) at `/__arcade` is the development prototype. The Student route above uses a separate campaign save.
- [Classic prototype](13-arcade-prototype.md) at `/__arcade/classic` uses fixtures.

## Earlier Solo pilot

Historical references only. The Solo pilot and its build flag have been removed.

- [Pilot scope, acceptance criteria and rollback](solo/pilot.md)
- [Engineering checks and pilot metrics](solo/pilot.md#testing-and-metrics)
- [Local lab and observations](solo/pilot.md#solo-arcade-lab)
- [Game compatibility and concepts](solo/pilot.md#game-design) and [research](solo/pilot.md#research-and-design-decisions)
