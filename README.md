# Downforce F1 Fantasy — 2027 Android App

**2027 Formula 1 Fantasy & Prediction League, built from scratch.**
Fresh Vite + React 19 + TypeScript + Tailwind CSS v4 app, wrapped with
Capacitor for Android. Mobile-first, Carbon Night theme.

This is a **new app for the 2027 season**. It is not the website
(`mohamdy74/Downforce-f1-fantasy`, which continues for its remaining 2026
races) — no website code was copied, moved, or modified to build it.
Only ideas (theme, workflows, scoring rules) were reused, and the scoring
values were verified by reading the website's scoring files read-only.

## What it does

- **Home / weekend hub** — next race (Bahrain, Sun 14 Mar 2027) with a
  live countdown, weekend sessions, scoring summary.
- **Predict GP** — Top 10 drag/reorder (↑ ↓ buttons, mobile-friendly),
  Pole (Q3), Fastest Lap, DNF pick. Saves locally for now (server-side
  predictions are a follow-up; Google Auth is live).
- **Sprint** — Top 8 + sprint pole (10 sprint weekends in 2027).
- **Standings** — official 2027 standings placeholder: **TBD** until the
  season starts. No results are invented.
- **Leaderboard** — demo data, clearly labelled DEMO, until server-side
  scoring is wired (Google Auth is live).
- **Head-to-Head** — pick two demo players, compare accuracy.
- **Calendar** — all 24 confirmed 2027 rounds + local reminders.
- **Profile / Auth** — Google sign-in works via the system browser +
  Android deep link (`com.downforce.fantasy://login-callback`):
  tap "Continue with Google", sign in, and the app returns with your
  session. Verified working end-to-end on the phone (28 Nov 2026).
  Profile also has an editable **Display name** — the name shown for
  you in the league (header, Standings, leaderboard); it is saved to
  your Supabase profile when signed in, or on the device when not.
- **Rules** — full scoring/lock rules screen, reached from the ⋮ menu
  in the header (Admin is a coming-soon placeholder, admin-only).

## 2027 data status (research: 28 Nov 2026)

| Item | Status |
|---|---|
| Calendar rounds | **24/24 confirmed** |
| Sprint rounds | **10/10 named** (Bahrain, Australia, Japan, Canada, Monaco, Britain, Italy, São Paulo, Qatar, Abu Dhabi) |
| Teams / drivers | **11/11 teams, 22/22 drivers** — grid completed 26 Nov 2026 |
| Opener / finale | Bahrain Sun 14 Mar 2027 → Abu Dhabi Sun 12 Dec 2027 |
| Changes vs 2026 | Portugal & Türkiye return; Barcelona & Zandvoort out; Madrid replaces Barcelona; Las Vegas Sat 20 Nov |
| Only rookie / only change | Rafael Câmara (Haas) replaces Esteban Ocon |

**TBD / verify before launch:**
- Türkiye (R17): subject to FIA circuit homologation.
- Middle East rounds (R1, R2, R23, R24): contingency flag (see
  `research/2027-season-research.md`).
- Antonelli: #12 listed, #1 election TBD pending the 2026 title.
- Câmara: #50 per his own announcement; some databases list #51 —
  verify against the FIA entry list.
- Official 2027 standings/results: TBD (season not started).

Full data: `src/data/season2027.ts`. Sources:
`research/2027-season-research.md`.

## Theme

**Carbon Night (built):** background `#0a0b10`, F1 red `#E10600`
(`oklch(0.573 0.239 28.5)`), podium gold `oklch(0.879 0.169 92)`,
Archivo display / Barlow body / Barlow Semi Condensed numbers (bundled
via @fontsource), carbon-panel cards, italic uppercase
weight-800 headings, tabular numerals. Icon: user-provided black/carbon
image with red speed lines and letter D (`public/icon.png`).
See `docs/THEMES.md` for the documented (not built) Light / Prism Light
and Paddock Gold variants.

**Redesign (28 Nov 2026, GRID PULSE / APEX TELEMETRY mockups):** Home has
a huge one-line countdown hero (`04d : 20h : 56m`); Calendar rows have
round chips (R21…) with gold SPRINT badges and an SVG-bell reminder
toggle (no emoji); Standings/Leaderboard use ranked rows with
right-aligned points and a gold P1 highlight; Predict rows carry
team-colour bars with 48dp SVG reorder controls and a red save button.
Shared tokens live in `src/index.css` (`--color-line`,
`--color-gold`, …) per the ui-ux-pro-max pro-rules: 48dp touch targets,
8dp spacing rhythm, pressed feedback without layout shift, safe-area
clearance, focus-visible rings, reduced-motion support. All data and
logic are unchanged — only the visual language.

## Setup

```bash
npm install
npm run dev        # web preview at http://localhost:5173
npm run typecheck  # tsc --noEmit
npm run build      # production web build -> dist/
npx cap sync android
```

Android project: `android/` was generated with `npx cap add android`
(package `com.downforce.fantasy` — change it in `capacitor.config.ts`
and `android/app/build.gradle` before a first release if you prefer
another id). Open it with `npx cap open android` (needs Android Studio).

## GitHub repo & releases

Repo: [`mohamdy74/downforce-f1-fantasy-app`](https://github.com/mohamdy74/downforce-f1-fantasy-app)
(branch `main`, public). Every push to `main` runs the `Build debug APK`
workflow (see `.github/workflows/build-apk.yml`) and publishes a GitHub
Release tagged `v<VERSION>-<BUILD>` with the APK attached
(e.g. `Downforce-2027-v0.2.0-22.apk`). Download the APK from the latest
Release and install it over the previous build — all CI builds share one
debug keystore, so installs update cleanly (same sideload permission as
the first install). The build itself never pushes code; pushes are made
with the GitHub connector's snapshot push (UTF-8 text files only — binary
assets go through the GitHub web UI).

## Supabase setup (summary — already wired)

Full steps: `docs/SUPABASE.md`. Current state (28 Nov 2026): project
`downforce-2027` exists, schema + seed are live (22 drivers, 24 races,
10 sprints verified), Google Auth is enabled and sign-in is verified
working end-to-end on the phone, and the deep-link redirect URL
`com.downforce.fantasy://login-callback` is registered in Supabase.

1. Copy URL + anon key into a local `.env` (see `.env.example`) — never
   commit them. The app reads `VITE_SUPABASE_URL` /
   `VITE_SUPABASE_ANON_KEY`; until set, auth stays disabled and picks
   stay local.
2. The same two values are stored as GitHub repo Secrets
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — the workflow passes
   them to `npm run build`.
3. Scoring is server-side only (`docs/SCORING.md`); lock deadlines are
   enforced by a DB trigger, not just the UI.

## In-app updates

Every push to `main` builds a new debug APK and publishes it as a
GitHub Release tagged `v<VERSION_NAME>-<VERSION_CODE>` (e.g. `v0.2.0-22`),
with the APK attached — see `.github/workflows/build-apk.yml`.
`VERSION_CODE` is the workflow run number (increases every build);
`VERSION_NAME` comes from `package.json`.

The installed app checks `releases/latest` on launch (at most once a
day, never blocking, never showing an error for a failed check). If the
release build is newer than the installed build (`App.getInfo().build`),
a dismissible gold banner offers a red **Download update** button,
which opens the APK in the browser — Android downloads it and the user
taps it to install over the old version (same sideload permission as
the first install). Profile also has a **Check for updates** button
that forces a check and reports "You're up to date". Nothing is ever
downloaded without a tap. Implementation: `src/lib/updates.ts`.

In-app updates have shipped since v0.2.0-9 (the first Release with the
update checker), so any build from v0.2.0-9 onward offers later releases
in-app.

Top 10: exact +3, 1 off +2, 2 off +1, 3 off −1, 4 off −2, 5+ off −3.
Pole +3 · Fastest lap +3 · DNF +1 · Perfect Top 10 +10 · Perfect
weekend +15 (instead of +10) · No submission −15. Sprint: +1 per exact
Top 8 place, sprint pole +1 (max 9). Full rules: `docs/SCORING.md`.

## Project layout

```
src/
  App.tsx                 # shell + all screens (Home, Predict, Sprint, Standings, League, H2H, Calendar, Profile, Rules wiring)
  data/season2027.ts      # 24 races, 22 drivers, demo leaderboard/H2H, team colours, points tables
  lib/supabase.ts         # Supabase client (null until configured)
  lib/auth.ts             # Google sign-in: Browser OAuth + deep-link callback
  lib/updates.ts          # in-app update check (GitHub Releases, daily throttle)
  lib/store.ts            # localStorage picks/reminders (demo mode)
  lib/displayName.ts      # display-name load/save/resolve (Supabase profiles + localStorage)
  lib/predict.ts          # Predict modes + session helpers
  lib/utils.ts            # date/countdown/move helpers
  components/             # AppHeader, HeaderMenu (⋮ menu + Rules), RulesScreen,
                          # BottomNav, DriverRow (pick lists + picker sheet),
                          # TrackOutline, RoundCard, FilterChips, LeaderCard,
                          # ScreenTitle, SessionRow, StatusPill, icons, ui
  index.css               # Carbon Night theme (Tailwind v4)
docs/  SUPABASE.md  SCORING.md  THEMES.md
supabase/schema.sql       # tables, leaderboard view, RLS, lock trigger
supabase/seed.sql         # 24 races + 22 drivers
research/                 # 2027 season research + source theme summary
.github/workflows/build-apk.yml   # Capacitor debug-APK workflow
android/                  # Capacitor Android project (generated)
public/icon.png           # user-provided app icon (launcher source)
```

## Still needs the user / parent agent

- Verify Câmara #50 vs #51 and Antonelli #12 vs #1 against the FIA
  entry list before launch; confirm Türkiye homologation.
