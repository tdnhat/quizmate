# ScoreBand

The top of a result: the score in words and numbers, pass or not, and the next step. Source: `frontend/src/features/quizzes/views/result-band.view.tsx`.

## Use

- Text first: "You scored 2 of 3 (67%)"; the number in `display` and `numeric`.
- Pass uses `success-default` with a check; not passed uses `danger-default` with a cross — never a trophy for a fail.
- The bar fills once in `duration-slow`; reduced motion shows it filled.
- The ô li texture is allowed behind the band (CR-09). Mistakes are listed first below it ("wrong is data").
