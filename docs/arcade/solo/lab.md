# Solo Arcade lab

Open [the lab](../../../dev/arcade/index.html) in a browser. No account, API or local server is required. The first three tabs cover Sprint 0. The remaining tabs cover [expanded learning](#expanded-learning) and [team games](#team-games). Each tab opens one fixture and discards the previous board. Reset repeats a round. Confirm reveals the sample solution and changes to Next. Nothing is saved.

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

Use anonymous session numbers only. Recruit at least five volunteers. Apply the [pilot thresholds](testing.md) before selecting a production renderer or starting integration.

## Expanded learning

The three new tabs use fixed sample data. No API, login, saved result or pilot flag is involved. Confirm finishes a round and Next cycles through all eight boards. Reset or switching games discards that round.

| Board | Try this | Expected behavior |
| --- | --- | --- |
| Sort Rush | Place Whale under Other, then move it to Mammal. Sort Bat and Otter as mammals and the rest as Other. | Changing a category keeps the remaining count stable. Confirm becomes available after all six placements. Review lists corrections. |
| Word Forge | Place T, remove it, then build EARTH. | A used tile becomes unavailable until removed. Confirm requires all five tiles. Review shows the sample word. |
| Memory Garden | Reveal cards 1 and 2. Then match 1 with 5, 2 with 4 and 3 with 6. | A mismatch remains visible until the next pick. Solved cards stay visible and locked. All three pairs unlock Confirm. |

Repeat using keyboard activation and at a narrow viewport. Check that Reset clears the board, selecting the current tab preserves it, and leaving Runner stops its renderer. Browser verification is pending.

### Decisions before Solo integration

- **Sort Rush** needs authored categories and a defined mapping from placements to existing answers. An unselected choice can only mean Other when the author explicitly defines a binary grouping.
- **Word Forge** needs an approved tile bank, rules for repeated letters, accents, grapheme boundaries and alternate spellings. The current learner payload hides accepted answers. Keep the sample solution inside this lab.
- **Memory Garden** needs opaque card IDs and a practice-only pair check that permits immediate feedback. Keep published answer keys out of the client.

Keep all three boards outside the Solo registry while these decisions and Phase 1 pilot acceptance remain open.

## Team games

Both games simulate handoffs on one device. No accounts, network sessions or persisted scores are involved. Anyone with access to the page can inspect the fixtures. Hiding a term only clears it from the visible board.

### Team Relay

Players A, B and C take one astronomy question each. Select Ready, choose an answer and confirm. A checkpoint means the turn was completed. Use Skip absent player to pass the same question without the previous selection. The next scheduled turn keeps its original owner. Review appears after three confirmations.

### Knowledge Rescue

Player A reads the term and describes it aloud without naming it. Hide the term and pass the device to B. B chooses the process and confirms. The reader alternates each round. The bridge gains one segment per completed pair, with two, three and four choices respectively. Either player can switch the current pair to solo matching. The final review compares all choices with the sample solutions.

### Pending checks

- [ ] Change a choice before confirming. Verify one checkpoint per confirmation and no early correctness feedback.
- [ ] Skip a player with a draft. Verify the replacement sees the same prompt with no selected answer.
- [ ] Hide the clue. Check that neither the previous heading nor status reveals it during the handoff.
- [ ] Switch tabs or reset mid-turn. Verify the next board starts clean and Next cycles back to Connect after Rescue.
- [ ] Before Live integration, agree on team membership, reassignment and release rules. Verify server-enforced turn ownership, duplicate confirmations, reconnect and private clue delivery with separate clients.

These are proposed rules. The Phase 1 pilot and multiplayer release gates remain open.
