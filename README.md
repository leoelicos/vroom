# vroom

**Your digital garage.** Add the cars you own, drive or dream about, start them up, park them, and find any of them in a second.

**Live:** https://vroom-leoelicos.vercel.app (see the repo homepage link for the current address)

vroom began in March 2023 as a Create React App exercise in Redux (`ADD_CAR`, `START_CAR`, `STOP_CAR`), with Ant Design and a Heroku deploy that no longer exists. The 2026 rebuild keeps the idea, the original reducer actions and the two original sample cars (a 2008 Honda Civic and a 2021 Tesla Model Y), and replaces everything else.

## What it does

- **Garage:** cards for each car with a side-view illustration in its paint colour, a Running / Parked badge, and year, make, model and nickname.
- **Ignition:** start or stop any car, or start/park all at once. Wheels spin and exhaust puffs while running (still under `prefers-reduced-motion`).
- **Add and edit:** a modal form with make suggestions, a 1886–next-year check, nine paint colours and an optional nickname. Mistakes show an error summary (focused, with links to each field) plus inline messages.
- **Remove with undo**, and an empty state that can restore the sample cars.
- **Find:** search across make, model, year, nickname and colour; filter All / Running / Parked; sort by recently added, year or make.
- **Summary:** cars, running, parked and average age.
- **Saved in your browser** (`localStorage`, validated on load so bad data can't crash the app). No account, no server, no tracking.
- **Light, dark or auto** theme, remembered per browser.

## Stack

Vite 8, React 19, TypeScript 7 (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), plain CSS with design tokens, native `<dialog>`. Zero runtime dependencies besides React. Hosted on Vercel as a static site.

## Accessibility

Built to WCAG 2.2 AA: skip link, landmarks, one `h1`, labelled controls, error summary with focus management, live-region announcements for every state change, focus returned after dialogs, visible focus rings, targets ≥ 24px (most are 44px), colour never the only cue, contrast-tested tokens in both themes, no sideways scroll from 320px, reduced-motion respected. axe runs in CI in light and dark.

## Develop

```bash
npm ci
npm run dev          # http://localhost:6147
npm run check        # lint + typecheck + unit tests + build
npx playwright install chromium
npm run test:e2e     # builds and serves on :6149 (override with E2E_PORT)
npm run screenshots  # writes 320px and 1280px screenshots
```

## Tests

- **Vitest** (`src/**/*.test.ts(x)`): reducer, validation, search/filter/sort, storage parsing, colour contrast of every token pair, and the full app in jsdom with Testing Library.
- **Playwright** (`e2e/`): core flows (start/stop, add with validation, edit, remove + undo, empty state, search/filter/sort, persistence across reloads, keyboard-only), axe in light and dark, target size, and a 320/375/768/1280px no-horizontal-scroll sweep. Desktop Chrome and Pixel 7.

## Deploy

Vercel, linked to this repo: pushes to `main` deploy to production, pull requests get previews. Build `npm run build`, output `dist`. No environment variables or secrets are needed.
