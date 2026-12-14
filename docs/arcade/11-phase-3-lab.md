# Phase 3 · Shared-device team prototypes

Open the [Arcade lab](../../dev/arcade/index.html). Both games simulate handoffs on one device. No accounts, network sessions or persisted scores are involved. Anyone with access to the page can inspect the fixtures. Hiding a term only clears it from the visible board.

## Team Relay

Players A, B and C take one astronomy question each. Select Ready, choose an answer and confirm. A checkpoint means the turn was completed. Use Skip absent player to pass the same question without the previous selection. The next scheduled turn keeps its original owner. Review appears after three confirmations.

## Knowledge Rescue

Player A reads the term and describes it aloud without naming it. Hide the term and pass the device to B. B chooses the process and confirms. The reader alternates each round. The bridge gains one segment per completed pair, with two, three and four choices respectively. Either player can switch the current pair to solo matching. The final review compares all choices with the sample solutions.

## Pending checks

- [ ] Change a choice before confirming. Verify one checkpoint per confirmation and no early correctness feedback.
- [ ] Skip a player with a draft. Verify the replacement sees the same prompt with no selected answer.
- [ ] Hide the clue. Check that neither the previous heading nor status reveals it during the handoff.
- [ ] Switch tabs or reset mid-turn. Verify the next board starts clean and Next cycles back to Connect after Rescue.
- [ ] Before Live integration, agree on team membership, reassignment and release rules. Verify server-enforced turn ownership, duplicate confirmations, reconnect and private clue delivery with separate clients.

These are proposed rules. The Phase 1 pilot and multiplayer release gates remain open.
