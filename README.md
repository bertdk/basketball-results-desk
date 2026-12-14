# Basketball Results Desk — Belgian Basketball Competition Results

**Your competition. One clear overview.**

A fast, installable web app for following Belgian basketball competitions (Basketbal Vlaanderen): standings, results, and match detail, built mobile-first and fully responsive for desktop too. Three competitions are configured today; favorites can be mixed across all of them.

## Features

- **Home** — your favorite teams, grouped by competition, with their latest result, form, and next game, plus that competition's current matchday scores.
- **Standings** — the official league table (rank, record, points for/against, last 5) per competition, with a switcher between them; full width from 700px.
- **Team page** — last 5 results, full schedule (played & upcoming), a link to players, and an insights page (scoring averages, home/away split, strengths/weaknesses — ranked within that team's own competition).
- **Game page** — per-quarter score, score progression chart, play-by-play of recent moments, a stat comparison, and a boxscore (points, fouls, +/- and a minutes timeline per player).
- **Search** — find any team across all configured competitions at once; filter by one competition when not searching.
- Empty, loading, and error states throughout.

## Data & login

All data comes live from the federation's public API, fetched directly in the browser — there is no backend server or database. Competitions are listed in `src/config.ts`; data per competition is only loaded once you actually visit it. Team and match data is public; player names and the players list only appear once you're logged in (via Basketbal Vlaanderen) or have set a manual `AuthHeader` for testing (senior teams only).

## Offline & install

Built as a PWA: the app shell is precached, so it installs on mobile/desktop and still opens (with the last-loaded data) when offline.

## Running it

```bash
npm install
npm run dev      # start the dev server
npm run build    # typecheck + production build
npm run test     # unit tests
```

Set `VITE_B2C_CLIENT_ID` (and optionally `VITE_B2C_AUTHORITY`, `VITE_SEED_MATCH`) in a `.env` file — see `.env.example`. Without a client ID, login is disabled but the rest of the app works.
