# Supabase backend plan — Downforce F1 Fantasy (2027 app)

**Status: LIVE. Project `downforce-2027` exists, the schema + seed are
in (22 drivers, 24 races, 10 sprints verified via the anon API), Google
Auth is enabled, and sign-in is verified working end-to-end on the phone
(28 Nov 2026). The steps below are kept as the record of how it was
wired.**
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
5. **Authentication → URL Configuration** → Site URL + Redirect URLs.
   Done 28 Nov 2026: the app's deep-link redirect URL is
   `com.downforce.fantasy://login-callback` (the only Redirect URL
   listed; it matches the intent-filter in `AndroidManifest.xml` and
   `AUTH_REDIRECT_URL` in `src/lib/auth.ts`).
6. Copy the project's **URL** and **anon (publishable) key** from
   **Settings → API**. Put them in a local `.env` file (see `.env.example`);
   never commit them. The same two values are also GitHub repo Secrets
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) — the workflow passes
   them to `npm run build`, so CI builds have Supabase configured.
7. In the app, `src/lib/supabase.ts` already reads
   `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; once set, the Google
   sign-in button on the Profile tab becomes enabled. No login is faked
   before that point.
8. Seed the reference data: run `supabase/seed.sql` in the SQL Editor —
   it inserts the 24 races and 22 drivers from `src/data/season2027.ts`
   into `races_2027` / `drivers_2027` (verify counts afterwards: 24 races,
   22 drivers). Done 28 Nov 2026 and verified live via the anon API.
9. Test with two accounts: submit a prediction, confirm the lock trigger
   rejects a late edit, and confirm the leaderboard view updates only
   after server-side scoring. Partly done: one account (mohamdy008)
   verified signed in on the phone; the lock-trigger + second-account
   tests are still open.

## Android + Google sign-in note

Google OAuth in a Capacitor app needs a redirect back into the app
(a custom scheme / deep link, registered in `capacitor.config.ts` /
AndroidManifest, plus the matching redirect URL in Supabase and Google
Cloud Console). Wired 28 Nov 2026: the redirect URL is
`com.downforce.fantasy://login-callback`, and sign-in is verified working
end-to-end on the phone.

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
