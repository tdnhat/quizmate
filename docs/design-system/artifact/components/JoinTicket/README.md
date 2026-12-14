# JoinTicket

The live-session join code, shown big for the host and typed by players. Source: `shared/ui/join-code-form`, `features/quiz-sessions`.

## Use

- The code is always uppercase, mono, letter-spacing .12em when shown; the input accepts any case (CR-08).
- `aria-label` spells the code character by character; the QR has alt text.
- Ticket and lobby are allowed the ô li texture (CR-09). States: waiting, ready (≥1 participant enables Start), started.
