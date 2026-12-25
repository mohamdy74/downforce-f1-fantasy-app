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

## Backend completion (2026-12-21, APPLIED live + SQL tests passed)

Migration `supabase/migrations/20261221_backend_completion.sql` builds on
the schema + hardening above (existing table names kept:
`predictions` / `sprint_predictions` / `results` / `scores`):

- `league_members` — ONE public league (user decision 2026-12-21:
  registering = joined, no league creation or invites). Every new
  profile auto-joins the roster as `member` (`admin` is service-role
  only). Members read the roster; profiles are own-write only.
- Per-session locks on `races_2027`: `pole_lock_at`, `race_lock_at`,
  `sprint_pole_lock_at`, `sprint_lock_at` (UTC, nullable until the
  official 2027 session times are published — never invented; the
  legacy `lock_at` is the fallback, then the client interim rule).
  Field-aware triggers reject late pole / race / sprint edits and
  deletes even with a spoofed client clock.
- `results.finalized` — results and scores are readable only once a
  round is finalized; writable only by the service role.
- `compute_round_scores(round)` — the server scorer (service-role
  execute only), mirroring `src/lib/scoring.ts` + `docs/SCORING.md`
  exactly, including the −15 incomplete-Top-10 penalty, the
  non-stacking perfect bonus (+10 → +15), and sprint max 9.
  Steward-overridden rows are never overwritten.
- `leaderboard_2027` — ranked `LeaguePlayer` shape (`user_id`, rank,
  name, points, exact_top10, poles, rounds_played, 24-slot rounds
  array), `security_invoker`, authenticated read.

Steward flow per round: enter `results` → run
`select public.compute_round_scores(<round>);` → set
`finalized = true, finalized_at = now()` for that round.

Apply order: schema → seed → 20261204 hardening → 20261221
completion → `20261224_admin_permissions.sql` →
`20261224_session_locks.sql` → `20261224_audit_fixes.sql` →
`20261225_admin_finalize_guard.sql`, then run
`supabase/tests/backend_completion.test.sql`
(transactional, rolls back). Applied to the live `downforce-2027`
project on 2026-12-21 with the owner's go-ahead via the Management
API; the SQL tests passed there (ALL PASSED, rolled back, no test
residue) and live counts verified: 22 drivers (all mapped), 24
races, 10 sprints, existing profile auto-joined the league.

### Results auto-sync (2026 pipeline ported, cleaned up)

- Edge Function `supabase/functions/sync-results/index.ts`:
  Jolpica/Ergast official results + sprint first; OpenF1 provisional
  fallback on race day .. +4 days. Immediacy is the user priority
  (2026-12-21): a complete provisional field finalizes at once so
  points show right after the race (pole/FL/sprint enriched from
  OpenF1 sessions), then the official sync overwrites + recomputes.
  Cron + throttle run every 2 minutes. Recent
  finalized rounds (21 days) are re-fetched for post-race
  corrections — not just the last round. Every Supabase write error
  is checked; `sync_state` records ok/partial/error honestly.
  F1 Live Timing / ESPN live feeds are phase 2 (fragile; Jolpica +
  OpenF1 cover final scoring). Known kept flaw: pole = grid P1, not
  qualifying winner after grid penalties.
- Triggers: app-open invoke (server-throttled 5 min via
  `claim_sync`), pg_cron + pg_net every 10 min
  (`supabase/schedule-sync.sql`, owner-run; free tier), steward
  force with `x-sync-secret`.
- Driver mapping: `drivers_2027.jolpica_id` verified against the
  Jolpica feed 2026-12-21; OpenF1 keys by car number.
- Deployed live 2026-12-21 via the Management API: function
  `sync-results` ACTIVE (verify_jwt off; force needs the
  `x-sync-secret` header, secret stored in Edge Function secrets +
  the cron job), pg_cron job `downforce-sync-results` every
  10 minutes active. First invoke exposed missing service_role
  table grants (fixed in the migration + live); re-invoke returned
  `{synced: [], errors: []}` with sync_state ok — correct while no
  2027 race has run yet.
