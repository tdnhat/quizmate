# AnswerOption

The answer row in quiz taking and review: a key badge, the answer, and a state. At least 56px tall. Source: `frontend/src/features/quizzes/views/answer-input.view.tsx`.

## Use

- Variants: single (radio), multiple (checkbox), true/false. The native input is visually hidden; the label wraps the whole option; keys A–D select.
- **Selected** (while answering): 2px `brand-default` border, `brand-subtle` fill, solid key badge. Never green or red before review.
- **Review**: correct = success border + check; your wrong answer = danger + cross + "Your answer"; missed correct = dashed success + "Correct answer". Words always accompany colour.
