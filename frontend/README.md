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
├── features/   # Vertical feature slices (account, categories, category-management,
│               # discover, landing, leaderboards, library, quiz-sessions,
│               # quiz-studio, quizzes, reviews)
├── layouts/    # AppLayout, AuthLayout, PlayLayout, PublicLayout, Forbidden/NotFound
├── lib/        # Pure utilities (cn, entity-id, format, query-string, server-date)
├── shared/     # Cross-cutting infrastructure (api, auth, forms, hooks, icons, notify, types, ui)
├── styles/     # theme.css (semantic tokens) & tailwind.css
└── test/       # Vitest setup
```

See [AGENTS.md](AGENTS.md) for architecture rules and [docs/frontend-v2-plan.md](../docs/frontend-v2-plan.md) for the full design spec.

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

## Manual E2E Checklist (Live Session & Studio)

1. **Create & Publish Quiz**: Sign in → navigate to `/quizzes/create` → add title, category, and questions → save draft → publish quiz (verify publish status transitions and validation errors if incomplete).
2. **Host Live Session**: Open published quiz → click Host → verify join code & QR code render on `/quizzes/:quizSlug/host`.
3. **Guest Join (Phone Viewport)**: Open `/join/:joinCode` in an incognito/mobile viewport → enter display name → join as guest → verify redirect to `/quizzes/participate/:sessionId` and waiting screen.
4. **Live Play & Report**: Start session on host → advance questions → submit answer as guest → verify live leaderboard & score feedback → end session → open `/quiz-sessions/:sessionId/report` and verify stats.
