# Supabase backend plan — Downforce F1 Fantasy (2027 app)

**Status: docs + SQL only. No live Supabase project exists yet, no credentials
are stored in this repo, and the app currently runs in local/demo mode.**
Owner account for the project: **mohamdy008@gmail.com** (the user's primary
email, per MEMORY.md).

## Recommendation: Supabase

| Option | Verdict |
|---|---|
| **Supabase (Auth + Postgres + RLS) — recommended** | Free tier fits a fantasy league; Postgres + Row Level Security enforce lock deadlines in the DB; Google OAuth is built in; the website already uses Supabase, so the data model and the user's mental model carry over. |
| Firebase (Auth + Firestore) | Workable, but rules are less expressive than Postgres RLS/triggers for lock enforcement, and it would split the backend from the website's Supabase stack. |
| Custom backend (own server/API) | Most control, most cost and maintenance (hosting, auth, backups). Unnecessary for this league. |

Choice: **Supabase Auth (Google provider) + Supabase Postgres + RLS**, free tier.
Scoring runs server-side only (see `docs/SCORING.md`); the client never
decides points.

## What the user must click (wiring steps)

1. Go to https://supabase.com and sign in / create an account with
   **mohamdy008@gmail.com**.
2. **New project** → name it e.g. `downforce-2027` → pick a region close to
   the players → set a strong database password (store it in a password
   manager, never in git).
3. In the Supabase dashboard, open the **SQL Editor** and run
   `supabase/schema.sql` from this repo (it creates the tables, the
   leaderboard view, and the lock-guard trigger — read the comments first).
4. **Authentication → Providers → Google** → enable it. Create the OAuth
   client in Google Cloud Console (same Google account), add the Supabase
   callback URL shown on that page as an authorised redirect URI, and paste
   the Google Client ID / Secret back into Supabase.
5. **Authentication → URL Configuration** → set the Site URL to the app's
   origin (for the Android app, the Capacitor origin / deep-link URL the
   team agrees on — see note below).
6. Copy the project's **URL** and **anon (publishable) key** from
   **Settings → API**. Put them in a local `.env` file (see `.env.example`);
   never commit them. For GitHub Actions builds, add them as repository
   secrets only if a build needs them at build time (the debug APK does not).
7. In the app, `src/lib/supabase.ts` already reads
   `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; once set, the Google
   sign-in button on the Profile tab becomes enabled. No login is faked
   before that point.
8. Seed the reference data: insert the 24 races and 22 drivers from
   `src/data/season2027.ts` into `races_2027` / `drivers_2027` (a seed
   script is a follow-up task; do not hand-type 46 rows in the dashboard
   if a script can do it — verify counts afterwards: 24 races, 22 drivers).
9. Test with two accounts: submit a prediction, confirm the lock trigger
   rejects a late edit, and confirm the leaderboard view updates only
   after server-side scoring.

## Android + Google sign-in note

Google OAuth in a Capacitor app needs a redirect back into the app
(typically a custom scheme / deep link, e.g. `com.downforce.fantasy://...`
registered in `capacitor.config.ts` / AndroidManifest, plus the matching
redirect URL in Supabase and Google Cloud Console). That wiring is a
follow-up task once the Supabase project exists — do not guess the redirect
URL here. Until it is wired, sign-in stays disabled in the app.

## Tables (see supabase/schema.sql)

- `profiles` — one row per user (`id` = `auth.users.id`), display name.
- `drivers_2027` — 22 drivers, team, power unit, race number.
- `races_2027` — 24 rounds, dates, sprint flag, status/notes.
- `predictions` — one GP prediction per user per race (Top 10 + pole +
  fastest lap + DNF), locked by DB trigger.
- `sprint_predictions` — one Sprint Top 8 + pole per user per sprint race.
- `results` — official race results (entered by sync/steward, not players).
- `scores` — server-computed points per user per race + breakdown JSON.
- `leaderboard_2027` — view summing `scores` per user.
- `reminders` — per-user lock reminders (optional; local reminders exist
  in the app already).

## Security rules (enforced in the DB, not the UI)

- Players can read reference data and their own predictions; they can only
  insert/update their own prediction rows, and only before the lock time.
- The `predictions_lock_guard` trigger rejects inserts/updates after a
  race's lock deadline — the UI countdown is cosmetic; the DB is the lock.
- `scores` / `results` are writable only by the service role (sync job /
  steward), never by players. Clients never write their own points.
