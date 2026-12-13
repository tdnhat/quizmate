# Game design

Read the prompt, manipulate the answer, confirm, then advance. Award one local progress marker per distinct completed question. Changing an answer never adds another marker. Wrong answers enter normal review when released. No pre-submit correctness cues, speed bonuses or lost lives in the pilot.

## Compatibility

A means eligible subject to the rules below. F means a future design requiring additional content or validation. A dash routes the question to Classic. Only the first three rows ship in the pilot.

| Game | SingleChoice | MultipleChoice | TrueFalse | FillInTheBlank | Matching | Ordering |
| --- | --- | --- | --- | --- | --- | --- |
| Connect | — | — | — | — | A | — |
| Timeline | — | — | — | — | — | A |
| Knowledge Runner | A | — | A | — | — | — |
| Word Forge | — | — | — | F | — | — |
| Sort Rush | — | — | F | — | F | — |
| Memory Garden | — | — | — | — | F | — |
| Team Relay | F | F | F | F | F | F |
| Knowledge Rescue | — | — | — | — | F | — |
| Treasure Maze | F | — | F | — | — | — |
| Island Builders | F | F | F | F | F | F |
| Escape Room | F | F | F | F | F | F |

## Pilot rounds

| Game and board | Controls and example | Difficulty and finish |
| --- | --- | --- |
| Connect · [Vietnam] ── [Hanoi] | Drag a line or select a country then a capital. Select a connection to remove it. Reusing an occupied target unlinks its old source and announces the change. | 2–6 pairs with unique labels on each side and equal column lengths. Confirm when every source has a distinct target. |
| Timeline · [Request] → [Process] → [Response] | Drag a card into a slot or move it with Up and Down controls. Announce its new position. | 2–8 distinct cards. Start in supplied order. Explicitly confirm even if unchanged. Any edit clears confirmation. |
| Knowledge Runner · [9] [7] [6] / avatar ↑ | Read “Which number is prime?” then steer toward 7 by swiping, using arrows or selecting a lane. Confirm to run through the gate. | 2–3 distinct, text-only lanes. Start with no selection. Increase lane count only when supplied. The crossing ends the round. No automatic lock or collision penalty. |

Reject boards with blank labels, missing IDs or clipped content. Never truncate or discard choices to fit. Use Classic for unsupported presentation. If the source question itself is invalid, show the existing quiz error instead of inventing an option.

## Future concepts

Each row is a design hypothesis. Use sample content until the stated dependency is available. The reward is local to the game. In collaborative play, show team feedback only when release rules permit it.

| Game and board | Input and example | Difficulty, reward and end | Error handling and prerequisite |
| --- | --- | --- | --- |
| Word Forge · S C _ _ _ L | Tap tiles H, O, O to form SCHOOL. Tap a slot to undo. | Add decoys as difficulty rises. Earn a word stamp on confirmation. End when all slots are filled and confirmed. | Review spelling later. Require an approved letter bank and accepted spelling policy. Otherwise use text input. |
| Sort Rush · statement → [True] [False] | Swipe “9 is prime” into False or tap a bin. | Increase category count for grouped content. Fill a tray per classified batch. Finish when all cards are placed. | Review misclassified cards later. Use Matching only with explicit category metadata. Otherwise show original input. |
| Memory Garden · [leaf] [leaf] | Flip paired term and definition tiles such as CPU and central processing unit. | Increase grid size. Grow one plant per verified pair until the bed is full. | Flip misses back. Require practice-only pair validation and opaque tile IDs. Otherwise use Connect. |
| Team Relay · A → B → C | Active member answers one prompt, such as ordering three events, then passes the baton. | Extend the route per round. One checkpoint per turn. End after the final prompt. | Review misses after release. Requires server turn ownership and reassignment on disconnect. Use standard Live without teams. |
| Knowledge Rescue · [term] ↔ [clue] | One partner reads “evaporation”, another chooses the matching process from clues. Rotate roles. | Increase clue count. Earn one bridge segment per confirmed pair. End at the far bank. | Review mismatches together. Requires private clue delivery. Reassign an absent partner or return to standard matching. |
| Treasure Maze · fork → [7] [9] | Steer to a numbered door for a prime-number prompt. | Add a third path. Collect one map fragment per decision. End at the exit after all prompts. | Routes rejoin so mistakes never block progress. Require equivalent path lengths. Otherwise use Runner. |
| Island Builders · [wood] → [bridge] | Answer a water-cycle question, then vote where to spend a shared token. | Larger goals require more turns. Each completed turn funds one token. End after the final build vote. | Review errors privately. Requires shared inventory and vote deadlines. Without a group use Classic. |
| Escape Room · desk → lock → exit | Arrange HTTP steps at the desk, then use a discovered clue at the lock. | Add linked puzzles. Award a key per solved station. End once all locks open. | Provide a clue after a failed lock. Requires authored dependencies and permitted immediate checking. Otherwise use Mixed Play where eligible. |
