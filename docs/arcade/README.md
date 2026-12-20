# QuizMate Arcade

## Standalone games

Arcade is a separate student destination. QuizMate authors and publishes the current games. A game can start without a quiz, publication, assignment or topic session. Game progress belongs to Arcade and never contributes to quiz grades. Topic practice remains available inside Arcade.

Treasure Island runs at `/arcade/treasure-island` with its own save. Its level definitions and Tiled maps are curated by QuizMate. Future teacher tools will let teachers configure games from supported templates and publish their own versions in Arcade. Teacher authoring is outside the current release.

The library features Treasure Island above topic practice. Saved island and star counts come from the Student campaign API. The game menu resolves any differences between local and server saves. The library previews use sample progress on [desktop](images/library-d.webp) and [mobile](images/library-m.webp).

## Topic practice

Students can enable Developer mode in `/settings` and follow Open Arcade. `VITE_ARCADE_PRACTICE` sets the initial default only. Practice history and review are independent of Solo results.

| Need | Reference |
| --- | --- |
| Ownership, data and import | [Backend](../../kb/areas/arcade.md) |
| Routes, boards and recovery | [Frontend](../../kb/frontend/areas/arcade.md) |
| Development prototypes | [Treasure Island](treasure-island.md) at `/__arcade` and [Classic](classic-prototype.md) at `/__arcade/classic` |
| Earlier validation | [Pilot evidence](../archive/qa/arcade-rollout.md) and [retired Solo experiment](../archive/README.md) |

The Solo pilot and its build flag were removed. Its results do not describe the current Student campaign.

## Import examples

Use a real active topic ID. Preserve the code and increment the revision on edits. Import publishes immediately. Existing sessions retain their chosen revision. The following single challenge illustrates two valid choice orders and cannot unlock a topic on its own.

```json
{
  "topicId": 1,
  "challenges": [
    {
      "code": "fraction-sum",
      "revision": 1,
      "game": "build",
      "prompt": "Build a sum equal to 5/6.",
      "choices": ["1/2", "+", "1/3", "1/6"],
      "slots": 3,
      "steps": [],
      "accepted": [[0, 1, 2], [2, 1, 0]],
      "explanation": "Three sixths plus two sixths gives five sixths."
    }
  ]
}
```

For `repair`, provide steps and pairs of incorrect step index and replacement choice ID. Other games use empty steps. In the [Treasure Island batch](treasure-island-import.json), replace the placeholder topic ID and check revisions before importing. Send original IDs in pickup order, not the numbers printed on gems. A practice scene never updates campaign coins, stars or checkpoints.
