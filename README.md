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
  live countdown, season-at-a-glance, scoring summary.
- **Predict GP** — Top 10 drag/reorder (↑ ↓ buttons, mobile-friendly),
  Pole (Q3), Fastest Lap, DNF pick. Saves locally until Supabase is wired.
- **Sprint** — Top 8 + sprint pole (10 sprint weekends in 2027).
- **Standings** — official 2027 standings placeholder: **TBD** until the
  season starts. No results are invented.
- **Leaderboard** — demo data, clearly labelled DEMO, until Supabase is wired.
- **Head-to-Head** — pick two demo players, compare accuracy.
- **Calendar** — all 24 confirmed 2027 rounds + local reminders.
- **Profile / Auth** — Google sign-in works via the system browser +
  Android deep link (`com.downforce.fantasy://login-callback`):
  tap "Continue with Google", sign in, and the app returns with your
  session. **One manual step is still required:** add
  `com.downforce.fantasy://login-callback` in Supabase Dashboard →
  Authentication → URL Configuration → Redirect URLs, or the browser
  will not return to the app. The button is disabled (never faked)
  until Supabase is configured.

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

**Carbon Night (built):** background `#10121a`, F1 red `#E10600`
(`oklch(0.573 0.239 28.5)`), podium gold `oklch(0.879 0.169 92)`,
Archivo display / Barlow body / Barlow Semi Condensed numbers (system
fallbacks — no font files copied from the website), carbon-panel cards,
kerb strip (red→gold→red), start-lights motif, italic uppercase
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
Shared tokens live in `src/index.css` (`--color-surface`, `--color-line`,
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

## Push to a NEW GitHub repo (do this via the parent agent — not done here)

GitHub account **mohamdy74 is connected to Muse** (per MEMORY.md), so the
parent agent can arrange creating the new repo and pushing. The build
step itself does **not** push. Steps, once the parent arranges it:

1. Create a **new, empty** repo on GitHub (e.g. `downforce-f1-fantasy-app`
   — do NOT reuse the website repo `mohamdy74/Downforce-f1-fantasy`).
2. In `~/workspace/downforce-app`:
   ```bash
   git init
   git add .
   git commit -m "Downforce F1 Fantasy 2027 Android app (initial build)"
   git branch -M main
   git remote add origin https://github.com/mohamdy74/downforce-f1-fantasy-app.git
   git push -u origin main
   ```
   (If the repo name differs, use that URL instead.)
3. GitHub → repo → **Actions** tab: the `Build debug APK` workflow runs
   on push to `main` (or manually via **Run workflow**).
4. Download the APK from the run → **Artifacts** → `app-debug`
   (`app-debug.apk`). Install it on an Android phone (allow install from
   this source when prompted). It is a **debug APK only** — no signing,
   no Play Store, free on the GitHub Actions free tier.

## Supabase setup (summary)

Full steps: `docs/SUPABASE.md`. Short version:

1. Create a Supabase project as **mohamdy008@gmail.com** (project
   `downforce-2027`), run `supabase/schema.sql` in its SQL Editor, seed
   24 races + 22 drivers.
2. Enable **Google Auth** provider; add the callback URL in Google Cloud
   Console. **Then add the app's deep-link redirect URL**
   `com.downforce.fantasy://login-callback` in Supabase Dashboard →
   Authentication → URL Configuration → Redirect URLs — without it,
   Google sign-in opens but never returns to the app.
3. Copy URL + anon key into a local `.env` (see `.env.example`) — never
   commit them. The app reads `VITE_SUPABASE_URL` /
   `VITE_SUPABASE_ANON_KEY`; until set, auth stays disabled and picks
   stay local.
4. Scoring is server-side only (`docs/SCORING.md`); lock deadlines are
   enforced by a DB trigger, not just the UI.

## In-app updates

Every push to `main` builds a new debug APK and publishes it as a
GitHub Release tagged `v<VERSION_NAME>-<VERSION_CODE>` (e.g. `v0.2.0-7`),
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

> **One-time manual install:** the APK currently installed on the phone
> was built *before* this feature existed, so it has no update checker.
> Install the new APK once manually (Actions artifact, as before);
> from that version on, every later push creates a new Release and the
> app will offer it in-app. Note the check only finds updates from the
> second Release onward — the first Release created by this push is the
> one being installed manually.

Top 10: exact +3, 1 off +2, 2 off +1, 3 off −1, 4 off −2, 5+ off −3.
Pole +3 · Fastest lap +3 · DNF +1 · Perfect Top 10 +10 · Perfect
weekend +15 (instead of +10) · No submission −25. Sprint: +1 per exact
Top 8 place, sprint pole +1 (max 9). Full rules: `docs/SCORING.md`.

## Project layout

```
src/
  App.tsx                 # all screens (Home, Predict, Sprint, Standings, League, H2H, Calendar, Profile)
  data/season2027.ts      # 24 races, 22 drivers, demo leaderboard/H2H
  lib/supabase.ts         # Supabase client (null until configured)
  lib/auth.ts             # Google sign-in: Browser OAuth + deep-link callback
  lib/updates.ts          # in-app update check (GitHub Releases, daily throttle)
  lib/store.ts            # localStorage picks/reminders (demo mode)
  index.css               # Carbon Night theme (Tailwind v4)
docs/  SUPABASE.md  SCORING.md  THEMES.md
supabase/schema.sql       # tables, leaderboard view, RLS, lock trigger
research/                 # 2027 season research + source theme summary
.github/workflows/build-apk.yml   # Capacitor debug-APK workflow
android/                  # Capacitor Android project (generated)
public/icon.png           # user-provided app icon (launcher source)
```

## Still needs the user / parent agent

- Create the **new** GitHub repo and push (see above) — not done by this build.
- Create the Supabase project and wire Google Auth (see `docs/SUPABASE.md`).
- Verify Câmara #50 vs #51 and Antonelli #12 vs #1 against the FIA
  entry list before launch; confirm Türkiye homologation.
