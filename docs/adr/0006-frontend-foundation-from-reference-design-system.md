# ADR 0006 — Reorganise the V2 frontend after a reference frontend, keeping QuizMate's look and React

Date: 2026-12-10

Status: Accepted (2026-12-10). Reference snapshot audited: commit `e2097e095704`.

## Context

QuizMate V2 changes backend contracts (int ids, slim write responses, draft and publish, guest participation, ProblemDetails errors). The V1 frontend has no design tokens in use (brand colours hardcoded in about 600 classes), two API layers, server data wrapped in ten React contexts, three confirmation styles, dead code and unused dependencies ([plan §2](../frontend-v2-plan.md#2-quizmate-current-frontend-assessment)).

An internal design system and frontend foundation already runs in production in a private repository (the *reference frontend*). It is Angular 21 in an Nx monorepo, with DevExtreme widgets under most inputs and popups, NgRx Signal Store, and Tailwind 4 configured only in CSS from a generated token file. QuizMate is React with Radix primitives, TanStack Query and react-hook-form.

## Decision

1. **Stay on React.** Do not port QuizMate to Angular. The reference components depend on DevExtreme, which needs a commercial licence QuizMate does not have, so an Angular port would still rebuild every input and popup while also rewriting every feature.
2. **Rules only — copy nothing from the reference** (decided 2026-12-10). No token values, generated CSS, token generator, Figma exports, class maps, icons, images or source code enter QuizMate, although the token theme, class maps and icons are framework-free. QuizMate reuses its own shadcn components (MIT), `lucide-react`, Inter (`@fontsource/inter`, OFL) and `tw-animate-css`.
3. **Adapt, in React, the reference's organisation**: layer boundaries, feature folder layout and file suffixes, data layer, state rules, error and 401/403 handling, auth guards, the set of shared composite components and their behaviour (form dialog, awaited confirm, notifications, empty/loading/error states), copy rules and Tailwind guardrails. shadcn primitives keep their API.
4. **Replace** DevExtreme with Radix, the signal stores with TanStack Query plus reducers, RxJS interceptors with axios interceptors, the refresh-token flow with nothing (V2 has no refresh token), and desktop-only layouts with responsive ones (participants join from phones).
5. **Exclude** tenant, subscription, Custom App v1/v2, Module Federation, AG Grid and DevExtreme-theme concerns.
6. **Naming.** This repository is public: the reference repository is not named, no reference source is quoted and no reference value is listed.
7. **Keep the current look** (decided 2026-12-10). The reference's visual language is not adopted. Hardcoded design values are named as semantic tokens of identical value; stock Tailwind spacing; the unused dark-mode block is removed; no screen changes visually.

## Consequences

- QuizMate shares the reference's organisation and interaction rules; users see no visual change.
- Features build from `frontend/src/shared/ui` and semantic tokens only; hardcoded palette classes are banned in features.
- No licence or permission question arises from this repository's content.
- No palette or component redesign work; visual risk is limited to accidental rendering changes, caught by screenshot comparison.
- Four unused runtime dependencies are removed; visual libraries (framer-motion, embla, lucide) stay.
- Reference updates do not flow in; QuizMate follows the rules recorded in the plan.
- The plan, roadmap and inventories live in [frontend-v2-plan.md](../frontend-v2-plan.md).
