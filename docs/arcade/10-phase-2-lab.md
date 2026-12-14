# Phase 2 · Expanded learning lab

Open [Arcade lab](../../dev/arcade/index.html) directly in a browser. The three new tabs use fixed sample data. No API, login, saved result or pilot flag is involved. Confirm finishes a round and Next cycles through all eight boards. Reset or switching games discards that round.

| Board | Try this | Expected behavior |
| --- | --- | --- |
| Sort Rush | Place Whale under Other, then move it to Mammal. Sort Bat and Otter as mammals and the rest as Other. | Changing a category keeps the remaining count stable. Confirm becomes available after all six placements. Review lists corrections. |
| Word Forge | Place T, remove it, then build EARTH. | A used tile becomes unavailable until removed. Confirm requires all five tiles. Review shows the sample word. |
| Memory Garden | Reveal cards 1 and 2. Then match 1 with 5, 2 with 4 and 3 with 6. | A mismatch remains visible until the next pick. Solved cards stay visible and locked. All three pairs unlock Confirm. |

Repeat using keyboard activation and at a narrow viewport. Check that Reset clears the board, selecting the current tab preserves it, and leaving Runner stops its renderer. Browser verification is pending.

## Decisions before Solo integration

- **Sort Rush** needs authored categories and a defined mapping from placements to existing answers. An unselected choice can only mean Other when the author explicitly defines a binary grouping.
- **Word Forge** needs an approved tile bank, rules for repeated letters, accents, grapheme boundaries and alternate spellings. The current learner payload hides accepted answers. Keep the sample solution inside this lab.
- **Memory Garden** needs opaque card IDs and a practice-only pair check that permits immediate feedback. Keep published answer keys out of the client.

Keep all three boards outside the Solo registry while these decisions and Phase 1 pilot acceptance remain open.
