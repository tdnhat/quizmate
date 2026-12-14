# QuizMate Frontend

React 19 + TypeScript + Vite frontend for QuizMate.

## Stack

- **Framework**: React 19, TypeScript, Vite 6, React Router 7
- **State & Data**: TanStack Query v5, Axios (`httpClient`), SignalR (`realtimeClient`)
- **Forms & Validation**: React Hook Form + Zod (`@hookform/resolvers`)
- **UI & Styling**: Tailwind CSS v4 (semantic tokens in `src/styles/theme.css`), `shared/ui` primitives & composites, Lucide icons, `react-hot-toast`
- **Testing**: Vitest + Testing Library (`jsdom`)

## Project Structure

```
src/
├── app/        # App shell, queryClient, AppErrorBoundary, router
├── config/     # Environment, API endpoint dictionary, app route builders
├── features/   # Vertical feature slices (account, curriculum, curriculum-management,
│               # discover, landing, leaderboards, library, quiz-sessions,
│               # quiz-studio, quizzes, reviews)
├── layouts/    # AppLayout, AuthLayout, PlayLayout, PublicLayout, Forbidden/NotFound
├── lib/        # Pure utilities (cn, entity-id, format, query-string, server-date)
├── shared/     # Cross-cutting infrastructure (api, auth, forms, hooks, icons, notify, types, ui)
├── styles/     # theme.css (semantic tokens) & tailwind.css
└── test/       # Vitest setup
```

See [AGENTS.md](AGENTS.md) for architecture rules, [kb/frontend/digest.md](../kb/frontend/digest.md) for layers and structure, and [docs/design-system](../docs/design-system/README.md) for the UI.

## Environment Variables

Configure in `frontend/.env` (or `.env.local`):

- `VITE_API_BASE_URL` — Backend API base URL (default: `http://localhost:5155/api`)
- `VITE_SIGNALR_HUB_URL` — SignalR hub URL (default: `http://localhost:5155/hubs`)

## Scripts

```bash
npm run dev             # Start local dev server
npm run build           # Type-check (tsc -b) + Vite production build
npm run lint            # ESLint + layer boundary rules
npm run check:tailwind  # Fail on raw palette classes or hex colors in features/layouts
npm run format          # Format src/ with Prettier
npm run test            # Run Vitest unit and component tests
```

## Verification

Behaviour checks by flow and role live in [VERIFICATION.md](VERIFICATION.md). Run the rows a change touches on desktop and phone viewports before handing it off.

CI (`.github/workflows/frontend-checks.yml`) runs `npm run lint`, `npm run test`, `npm run check:tailwind`, `npm run build` and `python3 tools/kb.py check` on every pull request that touches the frontend or the knowledge base. Run `npm run check` to do the same locally (except the KB check).

