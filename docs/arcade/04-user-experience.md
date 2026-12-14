# User experience

## Entry and flow

Use existing QuizMate typography, focus styles and Astryx controls around the board. Keep Classic as the default action. Localize new labels using the quiz feature's message conventions.

```text
Desktop · Vocabulary / 10 questions
[Classic]       [Mixed Play]      [Runner]          [Connect]
10 standard     8 game / 2 std    5 game / 5 std    3 game / 7 std

Runner selected                    All 10 questions included
[How to play]                      [Start]

Mobile · 3 of 10                  [Exit]
Which number is prime?
       [9]     [7]     [6]
                ↑
          Selected 7
[Left]                    [Right]
[Use Classic]            [Confirm]
```

1. Show a short, skippable demonstration on first use of each game. Use sample values unrelated to the current question. Start the quiz clock only when entering the actual attempt.
2. Keep prompt, media and progress in the same place across games. Show a one-line instruction when the game changes. Preserve the supplied question order.
3. Confirm records the answer locally. Show “Answer saved for this question” and offer Next or Back. On the last question, show a summary with incomplete items and a separate Submit action.
4. On exit warn that progress will be lost. On a failed submission preserve choices and use the existing recovery flow. Never present a celebration before a result is confirmed.
5. Show the normal result and permitted review. Offer Classic Retry when available.

## Interaction rules

- For Connect, use two labeled columns and draw lines behind focusable buttons. On narrow screens allow selecting a source then a target in stacked lists. Announce both labels.
- For Timeline, stack numbered slots vertically on phones. Keep keyboard focus on the moved card. Provide visible move buttons as an alternative to dragging.
- For Runner, mirror the lanes with accessible buttons. Swiping changes one lane at a time. Keep visible selection text and require explicit confirmation.
- Keep touch targets at least 44 CSS pixels wide and tall. Test at 320 CSS pixels and 200% zoom. When a board cannot fit, retain the same response in Classic.
- Sound starts muted. Use a short optional confirmation sound. Reduced motion removes scrolling scenery and gate animation. Avoid flashing, color-only feedback and automatic advancement.
- Disable conflicting Classic shortcuts while a board owns focus. Restore them on return to Classic. Backgrounding stops animation and audio without changing quiz time.
