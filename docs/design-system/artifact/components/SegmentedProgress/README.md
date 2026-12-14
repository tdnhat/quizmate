# SegmentedProgress

Where the learner is in a quiz: one segment per question up to 30, then a bar with a count. Source: `features/quizzes/views/question-map.view.tsx`.

## Use

- States: answered (`brand-default`), current (`text-default`), to do (`border-default`), flagged (`attention-default`).
- Always paired with the text "N of M answered" in `aria-live="polite"`.
- Shows progress, never correctness.
