# AGENTS.md: vroom

Shared context for every contributor, human or AI. Read this first.

## Purpose

vroom is a digital garage: add cars, start and park them, search/filter/sort, all saved in the browser. It was a 2023 CRA + Redux + antd exercise; the 2026 rebuild keeps the reducer actions and original sample cars. The live site is the repo homepage (Vercel).

## Stack

Vite 8 + React 19 + TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`; import local files with the `.ts`/`.tsx` extension). Plain CSS (`src/index.css`, tokens at the top). Native `<dialog>`. No backend, no runtime deps except React. Lint with oxlint (`--deny-warnings`).

## Map

```
src/
  App.tsx                 page: header, hero + stats, toolbar, grid, toast, empty states, announcer
  components/CarCard.tsx  one car: art, status pill, start/stop, edit, remove
  components/CarDialog.tsx add/edit form (mounted only while open), error summary
  components/CarArt.tsx   decorative SVG car
  lib/garage.ts           types, reducer, validation, visibleCars (search/filter/sort), stats. Pure.
  lib/storage.ts          localStorage load/save with defensive parsing (key vroom:garage:v1)
  lib/theme.ts            light/dark/auto, key vroom:theme (index.html applies it pre-paint)
  lib/contrast.test.ts    parses index.css and checks every token pair in both themes
e2e/                      Playwright: garage flows, a11y (axe light/dark, target size), layout sweep, screenshots
```

## Rules

- **No manual testing.** Behaviour changes need a unit or e2e test. `npm run check` and `npm run test:e2e` must be green before merge.
- **Keep `lib/` pure** and unit tested; UI state lives in `App.tsx` via `useReducer(garageReducer)`.
- **Storage is versioned.** Changing the `Car` shape means a new key or a migration in `parseGarage`; never crash on old data.
- **Accessibility is a gate.** axe must pass in light and dark; every state change is announced via the status region; no horizontal scroll from 320px; targets ≥ 24px; new colour tokens go in `contrast.test.ts`.
- **Accessible names:** buttons in cards are named `Start engine: <title>`, `Edit <title>`, `Remove <title>`. Tests rely on these.
- **Ports:** dev 6147, preview 6148, e2e 6149. Never kill other processes.
- **No secrets.** The app needs none. Never commit `.env`.
