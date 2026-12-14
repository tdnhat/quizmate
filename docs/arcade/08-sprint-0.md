# Sprint 0 · Prototype lab

Open [the lab](../../dev/arcade/index.html) in a browser. No account, API or local server is required. The first three tabs cover Sprint 0. The remaining tabs cover [Phase 2](10-phase-2-lab.md) and [Phase 3](11-phase-3-lab.md). Each tab opens one fixture and discards the previous board. Reset repeats a round. Confirm reveals the sample solution and changes to Next. Nothing is saved.

## Scope and integration findings

| Fixture | Expected interaction | Future answer mapping |
| --- | --- | --- |
| Connect | Link Vietnam to Hanoi, Japan to Tokyo, France to Paris and Egypt to Cairo. Replace a link by choosing an occupied city. | Convert source indices to original answer IDs and city indices to supplied match option strings. |
| Timeline | Move Egg first, then Caterpillar, Chrysalis and Butterfly. Confirm the final order. | Emit the ordered original IDs. Keep the board permutation separate from the confirmed answer. |
| Runner | Select 7 and confirm. Moving between gates must leave the answer editable before confirmation. | Emit one original ID regardless of lane position. |

Sample solutions live in the lab only. Production must replace local checking with the normal result review. The Solo submit path converts answers with toAnswerFields and omits missing fields. Enforce completeness before passing Arcade answers to that path. Retain its publication ID, elapsed time and submission recovery.

The Retry utility checks ownership, release, Solo source, assignment exclusion and publication availability. It rebuilds missed questions and shuffles matching options. Never reuse lab indices across runs. Keep Retry in Classic.

## Renderer comparison

Open Runner performance. Select Canvas or Phaser and press Measure 60 s. Stay on the same visible tab without changing modes. Phaser loads version 3.90.0 from jsDelivr on demand. A failed load returns to Canvas. Record the renderer printed in the result.

Both renderers draw the same 600 × 300 pixel scene with the same movement clock and controls. The counter measures frame callbacks per second, not physical display refresh or touch latency. The target is at least 57 of 60 one-second intervals with 30 or more callbacks. Repeat on desktop and a mid-range Android device, then check that leaving Runner stops rendering. Use the same viewport and motion settings for each pair of runs.

## Desktop observations

| Desktop browser, 375 CSS pixels | Seconds at 30+ frame callbacks per second |
| --- | --- |
| Canvas 2D | 60/60 |
| Phaser 3.90.0 using Canvas | 60/60 |

Both met the desktop threshold in one recorded run each. Keep Canvas as the provisional default because it works offline without loading another library. Repeat both measurements on Android before making the production choice.

In a desktop browser at 375 CSS pixels, all three boards accepted the intended solution. At 320 CSS pixels, each board fit without horizontal scrolling. Mouse drags linked Vietnam to Hanoi and moved Egg to first place. Arrow navigation followed by confirmation selected 7. At 1280 CSS pixels, leaving Runner removed its canvas.

The UI review caught a redundant uppercase label style and a selected-tab click that reset progress. The label now uses sentence case and clicking the active tab preserves the board. The static UI scan returned no remaining candidates. Physical touch, screen reader behavior, high zoom, GPU use and callback cleanup still need independent verification.

## Moderated session

Give learners the three tasks without showing this answer sheet. Alternate the order of Classic and Arcade across learners. Use the same content for each comparison. Start timing at first board display. Record time to first intentional action, accidental selections, corrections, help requests and completion for each board. Ask which action felt unclear and whether the learner could explain their answer.

Use anonymous session numbers only. Recruit at least five volunteers. Apply the [pilot thresholds](07-testing-and-metrics.md) before selecting a production renderer or starting integration.
