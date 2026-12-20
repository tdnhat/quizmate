# Redesign visual checks

Playwright scripts that capture every route at 390×844, 768×1024 and 1440×900, run axe, and compare against a baseline. `route-coverage.md` is the route list `capture.cjs` reads (rows `R00`–`R39` and the Arcade rows `R41`–`R48`). Each Arcade game is a separate sample session. API calls are intercepted with sample data from `fixtures.cjs`; no production data is stored.

Run from the repository root with Chrome installed. First window, the preview:

```powershell
$env:VITE_API_URL='http://127.0.0.1:5118'
$env:VITE_ARCADE_PRACTICE='true'
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run preview -- --host 127.0.0.1 --port 3199 --strictPort
```

Second window, the checks (dependencies and results go to a temporary folder):

```powershell
$qa = Join-Path $env:TEMP 'quizmate-m9'
npm.cmd install --prefix $qa --ignore-scripts --no-audit --no-fund playwright@1.66.0 axe-core@4.14.1
$env:NODE_PATH = Join-Path $qa 'node_modules'
node tools/redesign/capture.cjs "$qa/baseline" R
node tools/redesign/capture.cjs "$qa/current" R "$qa/baseline"
node tools/redesign/flows.cjs
```

Replace `R` with a pattern such as `'R20|R29'` to check a few routes. Leave out the baseline folder to capture only. Review the images before replacing the baseline. Record [new evidence](../../docs/verification.md) in the PR or issue. See [previous runs](../../docs/archive/qa/frontend.md) for historical context.
