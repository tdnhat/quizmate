# QuizMate frontend

Start with the [frontend digest](../kb/frontend/digest.md) for layers, feature structure and examples. See [package scripts and dependencies](package.json) and the [UI implementation guide](../kb/architecture/frontend-design-system.md).

## Local configuration

Set `VITE_API_URL` in `.env.local` here to the API origin without a path. [env.ts](src/config/env.ts) defaults to `http://localhost:5118` and appends `/api` for HTTP and `/hubs/websocket` for SignalR.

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

Update affected [flow and role checks](VERIFICATION.md). Record desktop and phone results separately from pending checks. Earlier results describe their original revision.

[Frontend CI](../.github/workflows/frontend.yml) selects test scope by event and handles KB checks separately. Local `npm run check` combines lint, Vitest, Tailwind checks and build. Follow [execution permissions](../AGENTS.md).
