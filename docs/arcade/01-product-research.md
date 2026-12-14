# Research and design decisions

Desk research reviewed on 2026-12-13. The product guides establish available interactions. They supply no comparative evidence of learning gains for QuizMate.

| Source and observed behavior | Design decision | What could go wrong |
| --- | --- | --- |
| [Wordwall](https://discover.wordwall.net/differentiate-an-activity/) lets authors switch activity templates using the same content. | Derive eligible modes from each published question. | A converted activity can change the skill being tested. Keep the original response semantics. |
| [Kahoot!](https://support.kahoot.com/hc/en-us/articles/43381734820627-Kahoot-question-types-videos) offers puzzles, sliders and image pins. | Start with sequence manipulation using Ordering. | Image pins would require new authoring and grading data. Defer them. |
| [Blooket](https://help.blooket.com/hc/en-us/articles/16183965989399-How-to-Play-a-Solo-Game-in-Blooket) lets a learner select a set before a Solo game mode. | Show eligible games on the selected quiz with coverage counts. | A learner may mistake partial coverage for a full quiz. Keep all questions in the run. |
| [Gimkit](https://help.gimkit.com/en/article/one-way-out-1r1wkq3/) links answering to energy for movement in a shared world. | Test movement as the answer itself in Runner. | Motor demands can dominate recall. Allow stationary selection and untimed reading. |
| [Quizlet Live](https://help.quizlet.com/hc/en-us/articles/360030985431-Starting-a-game-of-Classic-Quizlet-Live-in-teams-mode) asks teams to match terms and definitions. | Prototype complementary clues in Knowledge Rescue. | One learner may dominate. Rotate who holds each clue and who confirms. |

## Learning evidence

[Sailer and Homner, The Gamification of Learning (2020)](https://link.springer.com/article/10.1007/s10648-019-09498-w) reported positive aggregate effects across cognitive, motivational and behavioral outcomes. Motivational and behavioral findings were less stable in higher-rigor subsets. The analysis covers varied interventions and cannot predict the effect of a particular game here.

Test three hypotheses separately. Connect may reduce the effort of navigating dropdowns. Timeline may make sequence errors easier to spot before submission. Runner may increase voluntary replay while introducing accidental selections. Compare corrections, unintentional inputs and next-day recall against Classic in the [pilot](07-testing-and-metrics.md).

## Why these three first?

Connect and Timeline reuse existing answer structures with little rendering complexity. Runner tests whether movement adds enough value to justify a game renderer. Word Forge needs a safe letter bank, Memory needs a way to check a pair, and team games need shared state. Keep these outside the first release.
