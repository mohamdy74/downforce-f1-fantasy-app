# Downforce F1 Fantasy — Source Theme & Feature Summary (read-only inspection)

Source inspected (read-only, no code copied/run): `~/workspace/downforce-source`
Date: 2026-11-28. Files read: README.md, package.json, src/styles.css, src/router.tsx,
src/routeTree.gen.ts, drizzle/schema.ts, supabase/config.toml, AGENTS.md, src/ listing,
plus `~/workspace/android-app-starter/build-apk.yml` and `README.md`.

## 1. Brand / theme

- **Brand name:** DOWNFORCE — "2026 Formula 1 Fantasy & Prediction League".
  Repo/package name: `downforce-f1-fantasy` (private). GitHub: `mohamdy74/Downforce-f1-fantasy`.
- **Design language (from styles.css header comment):** "FANTASY F1 design system — carbon black, F1 red, podium gold."
  Dark-first ("Prism-era smoked-slate"), with a light variant (`.light` on `<html>`, WCAG AA verified per comment).
  Prism backdrop: fixed multi-layer gradients — crimson/orange/gold/purple aura over warm slate-carbon base.
  Cards: `.carbon-panel` / `.carbon-panel-strong` — translucent smoked-slate gradients, 1px white ~8–9% border,
  inset top highlight, soft shadow; solid (non-translucent) on mobile ≤767px for contrast.
  Radius base `--radius: 0.25rem`; rule: cards/buttons `rounded-md`, panels `rounded-lg`, modals/drawers `rounded-xl`,
  chips/pills `rounded-full`, nothing above xl. Headings: uppercase, italic, weight 800, tight letter-spacing,
  `text-wrap: balance`. Tabular numerals for timers/points. Start-lights animation (5 red lamps, compositor-only),
  kerb strip (2px red→gold→red gradient line), drag-ghost 0.4 opacity, drop-target gold outline.
  Mobile polish: 16px inputs (no iOS zoom), `-8px` hit-slop, `overscroll-behavior-y: contain` (no pull-to-refresh),
  reduced-motion support, visible focus rings.

### Colours — dark (default, `:root`)
- Background `#10121a`; foreground `oklch(0.98 0 0)` (near-white).
- Card `rgba(30,33,46,0.65)`; popover `#1a1d28`; secondary `rgba(40,44,60,0.58)`; muted `rgba(36,40,56,0.52)`,
  muted-foreground `oklch(0.72 0.01 285)`; accent `oklch(0.34 0.012 285)`.
- **Primary / F1 red: `oklch(0.573 0.239 28.5)`** (also `--ring`, `--chart-1`, sidebar-primary). Primary-foreground white.
- **Gold: `oklch(0.879 0.169 92)`**; gold-foreground `oklch(0.19 0.017 280)`; success `oklch(0.72 0.17 150)`;
  destructive `oklch(0.6 0.22 20)`.
- Border `rgba(255,255,255,0.09)`; input `rgba(255,255,255,0.11)`.
- Gradients: `--gradient-carbon` 145deg `oklch(0.225 0.016 281)`→`oklch(0.185 0.015 280)`;
  `--gradient-speed` 100deg primary red → `oklch(0.45 0.2 22)`.
- Shadows: `--shadow-card: 0 12px 32px -18px oklch(0 0 0 / 0.85)`; `--shadow-red: 0 10px 30px -14px oklch(0.573 0.239 28.5 / 0.7)`.
- Medals: silver `oklch(0.82 0.01 260)`, bronze `oklch(0.66 0.11 55)`; purple `oklch(0.6 0.2 300)`;
  track-green `oklch(0.72 0.19 150)`.
- Team colours (oklch): Ferrari `0.58 0.23 27`, McLaren `0.75 0.18 55`, Mercedes `0.78 0.13 180`,
  Red Bull `0.5 0.17 265`, Aston Martin `0.52 0.11 165`, Alpine `0.65 0.15 240`, Williams `0.6 0.17 255`,
  Haas `0.99 0 0` (white), RB `0.6 0.15 270`, Audi `0.68 0.005 265`, Cadillac `0.32 0.004 280`.

### Colours — light (`:root.light`)
- Background `oklch(0.985 0.0025 85)` (warm off-white); foreground `oklch(0.095 0.028 280)`;
  card/popover `oklch(0.995 0.0015 85)`.
- Primary deeper red `oklch(0.38 0.26 28)` (~5.2:1); gold much darker `oklch(0.42 0.185 62)` (~5:1);
  success `oklch(0.40 0.17 138)`; destructive `oklch(0.45 0.24 25)`; border/input `oklch(0.83 0.006 280)`.

### Fonts (self-hosted woff2, Latin subset, metric-matched Arial fallbacks)
- Display/headings: **Archivo** (variable 100–900, roman + italic) — `--font-display`.
- Body/UI: **Barlow** (400/600/700, + 700 italic) — `--font-sans`.
- Numbers/mono: **Barlow Semi Condensed** (500/600/700) — `--font-mono` (used for timing tower / tabular numerals).
- **Cairo** (variable 200–1000) — loaded as `cairo-badge-var.woff2`, i.e. badge/label use (Arabic-capable font).
- Fallbacks: "Archivo Fallback" (Arial Bold), "Barlow Fallback" (Arial), "Barlow Semi Condensed Fallback" (Arial Bold).

### Stack (package.json)
TanStack Start 1.168.60 + React 19.2 + TanStack Router 1.170.41 + React Query 5.101.1, Tailwind CSS v4.2.1
(@tailwindcss/vite), Supabase JS 2.117.2, Drizzle ORM 0.45.4 + postgres 4.0, Radix UI (dialog/select/slot),
lucide-react icons, sonner toasts, vaul drawers, canvas-confetti, @formkit/auto-animate, tw-animate-css.
Scripts: `dev: vite dev`, `build: vite build`, `test: bun test tests/`, `typecheck: tsc --noEmit`.
Dev server: http://localhost:3000. Built with Lovable (AGENTS.md Lovable notice; badge hidden in CSS).

## 2. Routes / pages (routeTree.gen.ts — TanStack file routes)

User pages: `/` (home/index), `/auth`, `/predict`, `/sprint`, `/weekend`, `/leaderboard`,
`/h2h` (head-to-head), `/paddock`, `/reminders`, `/rules`, `/stewards`.
Utility/API routes: `/sitemap.xml`, `/api/calendar.ics`, `/api/cron/reminders`,
`/api/telegram/link`, `/api/telegram/test`, `/api/telegram/webhook`.
Router (router.tsx): React Query cache — staleTime 2 min, gcTime 15 min, no refetch-on-focus, no retry;
hydrates instant 0ms snapshots from localStorage on boot for `races:<SEASON>`, `drivers`,
`leaderboard:<SEASON>`, `f1-standings:<SEASON>`; scroll restoration + view transitions, preload-on-intent (20ms).

### src/ structure (top level)
- `components/` — AccountAndOnboarding, BackgroundSync, Countdown, DriverPicker, ErrorBoundary,
  InstallPrompt, LegalModal, LightsOut, LoadingSkeleton, Logo, OfflineIndicator, PickStatus,
  PullToRefresh, ReminderList, RoundChips, SharePicks, SharePole, SiteFooter, SiteHeader,
  SprintGrid, SprintPredict, TelegramSettings, UpdatesFeed, `ui/` (Radix-based primitives).
- `hooks/` — use-mobile, useAuth, useDebouncedSearch, useIsSteward, useTheme.
- `lib/` — scoring (`scoring.ts`, `roundScoring.ts`, `sprintScoring.ts`), picks (`picks.ts`, `prediction.functions.ts`),
  F1 sync (`f1-sync.functions.ts`, `f1-live-sources.ts`, `f1-parsers.ts`, `liveStandings.ts`),
  weekend (`weekend.ts`, `weekend.functions.ts`), sprint (`sprint.ts`), reminders
  (`reminder.functions.ts`, `reminders.functions.ts`), telegram (`telegram.ts`, `telegram.server.ts`,
  `telegram-auth.server.ts`), stewards (`stewards.functions.ts`), jobs/queue (`job-queue.ts`, `jobs.functions.ts`,
  `cron.functions.ts`, `cron-warmup.server.ts`), queries/queryPersist, shareCard/shareActions, sitemap, teams, utils.
- `routes/` — one file per route above (+ `__root.tsx`, `api/`, `README.md`).
- `integrations/` — `lovable/`, `supabase/`; `generated/ai-gateway/`; `assets/fonts/`; `server.ts`, `start.ts`.

## 3. App workflows / features (plain language)

- **Predict (GP):** drag-and-drop Top 10 race-finish order (DriverPicker), plus Pole Position (Q3 winner),
  Fastest Lap pick, and a DNF pick (one driver predicted not to finish). Server-enforced lock deadlines —
  picks lock before the session; UI shows pick status/countdown.
- **Sprint:** separate Sprint Top 8 grid prediction (`/sprint`, SprintGrid/SprintPredict components).
- **Scoring:** lives ONLY in `src/lib/scoring.ts` (+ round/sprint variants) and is applied **server-side during sync**,
  so points are identical for every player and cannot be forged from the client.
  ⚠️ Point values were NOT in the files read — do not assume them; read `scoring.ts`/`rules` page in a follow-up if needed.
- **Standings / leaderboard:** official 2026 F1 driver/constructor standings + fantasy leaderboard
  (season points, round-by-round breakdown). Live telemetry/timing-tower style standings view.
- **Head-to-head (H2H):** compare two players' accuracy, round-by-round, with shareable social result cards
  (SharePicks/SharePole/shareCard, canvas-confetti on success).
- **Paddock:** analytics/community area (player accuracy, paddock analytics per README).
- **Weekend:** race-weekend hub — schedule, countdown to sessions, live timing/telemetry, updates feed.
- **Calendar / reminders:** subscribable season ICS calendar feed (`/api/calendar.ics`, 1-hour + 30-minute alarms);
  Telegram alerts before every lock (`/reminders`, TelegramSettings, `/api/telegram/*`); in-app ReminderList.
- **Auth / profile:** `/auth` + `useAuth` hook + AccountAndOnboarding component; profile/onboarding flow.
  Auth provider detail not visible in files read (see §4).
- **Stewards (race control):** dedicated admin dashboard (`/stewards`, `useIsSteward`) — deadline management,
  manual result overrides, JSON backups, live "pick radar" (who has picked what).
- **Rules:** `/rules` explains scoring/rules to players.
- **Extras:** PWA install prompt, offline indicator, pull-to-refresh, background sync, shareable result cards,
  legal modal, error boundary, loading skeletons (zero-layout-shift).

## 4. Data model / backend

- **Drizzle schema: NOT informative.** `drizzle/schema.ts` contains only
  `// auto-generated and intentionally left blank, do not edit` — no tables defined there.
  The real schema lives in Supabase (Postgres) / migrations, not in this file.
- **Tables named in AGENTS.md / code references:** `sync_state` (throttle for F1 sync),
  `race_results` (filled by OpenF1 fallback, overwritten by official feed), and a predictions table
  guarded by the `predictions_lock_guard` database trigger (deadline enforcement in DB, not just UI).
  Full table list (predictions, profiles, races, drivers, standings, reminders, etc.) was NOT established
  from the files read — needs a follow-up read of `src/lib/*.functions.ts` / Supabase migrations if required.
- **Supabase:** `supabase/config.toml` contains only `project_id = "xrvpwmarwncaaquywyce"`.
  Client via `@supabase/supabase-js` 2.117.2 (`src/integrations/supabase/`); server via Drizzle + `postgres` driver.
  README: committed `.env` holds public build-time Supabase URL + publishable key; secrets
  (`SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`) are local-only / Lovable Secrets, never committed.
- **F1 data sources (AGENTS.md):** Jolpica Ergast API via `src/lib/f1-sync.functions.ts` (`syncF1Data`),
  throttled by `sync_state` so page loads don't hammer upstream; results endpoint capped at 100 rows —
  page with `limit=100&offset=` until `MRData.total`. When the official feed hasn't published a finished race
  (2.5h–4 days after start), `openF1Fallback` fills `race_results` from OpenF1; official feed overwrites later,
  so scoring happens minutes after the flag. Live data also from OpenF1 (`f1-live-sources.ts`).
- **Auth approach:** not visible in files read. Only evidence: `/auth` route, `useAuth` hook,
  AccountAndOnboarding component, `@lovable.dev/cloud-auth-js` dependency, Telegram link/auth server files.
  Do not assume email/password vs OAuth vs Telegram login — verify before building auth in the new app.

## 5. Android starter — build-apk.yml (summary)

File: `~/workspace/android-app-starter/build-apk.yml` — GitHub Actions workflow, "Build debug APK".
- Triggers: push to `main`, plus manual `workflow_dispatch`.
- Job `build`, runner `ubuntu-latest`, steps:
  1. `actions/checkout@v4`
  2. `actions/setup-java@v4` — distribution **Temurin, Java 17**
  3. `chmod +x gradlew`
  4. `./gradlew assembleDebug`
  5. `actions/upload-artifact@v4` — artifact name **`app-debug`**, path `app/build/outputs/apk/debug/app-debug.apk`
- Debug APK only — no signing key, no Play Store account/payment. Free on public repos (GitHub free tier);
  private repos get 2,000 free Actions minutes/month.
- Assumes a standard Gradle Android project (`app/build.gradle*`). Starter README notes it will need
  adjusting for Flutter / React Native / Capacitor / WebView-wrapper choices, and that the app project
  itself did not exist yet (2026-11-28): decisions pending were (a) website code, (b) whether the user
  has a GitHub account (free; primary email mohamdy008@gmail.com noted), (c) app type.
  Suggested order in starter README: get site code → build app, preview on web first → add workflow at
  `.github/workflows/build-apk.yml` → push → download APK from Actions → Artifacts → `app-debug`.

## 6. What to reuse as IDEAS only (fresh build, no code copied)

- Brand idea: DOWNFORCE, carbon-black + F1-red + podium-gold, italic uppercase Archivo-style headings,
  kerb-strip accent, start-lights motif, timing-tower rows with team-colour left border.
- Token idea: semantic colour tokens (background/card/primary/gold/success/destructive/border) with a
  dark-first theme + a verified light theme; tabular numerals for times/points; 16px mobile inputs.
- Feature ideas: Top 10 drag-to-rank + Pole + Fastest Lap + DNF + Sprint Top 8; server-side scoring;
  DB-enforced lock deadlines; leaderboard + round breakdown; H2H compare + shareable result card;
  weekend hub with countdown; ICS calendar + push/Telegram-style lock reminders; stewards/admin overrides.
- Data idea: cache last-known races/drivers/leaderboard/standings locally for instant (0ms) first paint,
  then refresh; throttle upstream F1 sync; OpenF1 as fast fallback, official feed as source of truth.
- Build idea: GitHub Actions + Temurin Java 17 + `./gradlew assembleDebug` → `app-debug` artifact for free debug APKs.

## 7. What NOT to copy

- Do NOT copy any source code, CSS, font files (Archivo/Barlow/Cairo woff2), images, or the generated
  `routeTree.gen.ts` from `~/workspace/downforce-source` — rebuild from scratch; use openly licensed /
  system fonts or re-license fonts properly.
- Do NOT copy the Supabase project ID / keys, `.env` values, Telegram bot token, or Lovable config;
  the new app needs its own Supabase project, secrets, and auth.
- Do NOT copy point values, lock rules, or DB triggers without reading `scoring.ts` / rules first —
  they were not established in this inspection.
- Do NOT assume the Drizzle schema is the data model (it is blank); do not reuse table/trigger names
  blindly — design the new app's own schema.
- Do NOT reuse the Lovable badge-hiding CSS, Lovable AI-gateway / cloud-auth dependencies, or the
  `predictions_lock_guard` trigger as-is; re-implement equivalent behaviour natively.
- Do NOT treat `build-apk.yml` as sufficient for a non-Gradle stack — it only fits a standard Gradle
  Android project; Flutter/React Native/Capacitor need their own workflow.
