# QuizMate Frontend

Greenfield React 19 + TypeScript + Vite 6 + Tailwind CSS v4 frontend built on the **Light Cyan** design system (notebook grid, Light Mode Only; Ocean Dark reserved for Arcade Web-Game stages).

## Development

- **Dev server:** `npm run dev` (serves `http://localhost:3000`)
- **Lint:** `npm run lint`
- **Tests:** `npm run test` (Vitest + jsdom)
- **Tailwind guardrails:** `npm run check:tailwind`
- **Production build:** `npm run build` (`tsc -b && vite build`)
- **Preview:** `npm run preview` (serves `http://localhost:3000`)
- **UI gallery (dev only):** `http://localhost:3000/__ui`

## Structure

- `src/app/` — providers, `router.tsx`, `home-dispatcher.tsx`, dev-only `ui-gallery.page.tsx`
- `src/config/` — `env.ts`, `routes.ts`
- `src/layouts/` — `app-shell.tsx`, `focused-layout.tsx`, `nav-config.ts`
- `src/shared/` — `api/`, `auth/`, `constants/`, `hooks/`, `lib/`, `realtime/`, `ui/`
- `src/styles/` — `tokens.css`, `theme.css`, `tailwind.css`
- `src/features/` — 10 domain modules:
  - `auth-public` — landing, login, register, onboarding, account upgrade, error pages
  - `discover` — student home, subjects, quizzes catalogue, quiz detail, reviews
  - `learning` — quiz runner, solo attempt, results, skill map & mistakes, AI tutor
  - `arcade` — mini-game lobby, topic stages, session, summary, history, Treasure Island
  - `personal-family` — library, settings, family linking, parent home
  - `classrooms` — teacher home, classrooms, detail, mastery heatmap
  - `assignments` — assignments, timed attempt, submissions, teacher feedback
  - `live-sessions` — host picker/config/control, join, participate, report
  - `studio` — studio home, editor & AI assistant panel, question bank, exam matrix
  - `admin` — KPI dashboard, quiz moderation, platform results, curriculum management

## Knowledge Base

Run `python3 -B tools/kb.py generate` after changing routes, API calls, exports, or realtime codes, then verify with `python3 -B tools/kb.py check` and `python3 -B tools/kb.py check-docs`.
