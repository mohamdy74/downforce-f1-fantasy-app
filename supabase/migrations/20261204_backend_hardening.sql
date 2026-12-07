-- Downforce F1 Fantasy — 2027 backend hardening migration
-- File: supabase/migrations/20261204_backend_hardening.sql
-- Applies on top of: supabase/schema.sql + supabase/seed.sql
-- Spec: ~/workspace/downforce-backend-spec.md §3 (BE1); audit SEC-06 / SEC-08 /
--   SEC-10 / SEC-15 (downforce-full-audit-2026-12-04.md §8); decisions D5/D6.
-- Status: SYNTAX-REVIEWED ONLY — NOT executed against any live database.
--   No live Supabase writes were made. Apply in the SQL Editor (or via the
--   steward) and re-verify there before enabling server writes.
--
-- DRIFT NOTE (ARCH-13 drift check, run 2026-12-04 before writing this file):
--   Field-level diff of src/data/season2027.ts vs supabase/seed.sql found
--   counts matching (24 races / 22 drivers) and ONE drifted field:
--     drivers_2027 'antonelli'.number_note
--       TS:   '#12 vs #1 TBD'
--       seed: '#12 vs #1 TBD — pending 2026 title outcome'
--   The seed copy is the fuller text; the TS copy is the short form. This is
--   a free-text note only (not used by any constraint below), so this
--   migration does NOT depend on it — but the two sources should be aligned
--   by whoever next edits season2027.ts / seed.sql. No other field drifted:
--   all 24 races match on gp/circuit/country/dates/sprint/status/
--   middle_east_contingency, all 22 drivers match on name/team/power_unit/
--   number/status/rookie/number_note, sprint rounds agree (1,3,4,7,8,10,14,
--   21,23,24), and TS-only `shortName` has no seed column by design.
--
-- RUNBOOK CHECKLIST — lock_at (moved here from schema.sql; owner: steward)
--   The lock trigger below allows writes while lock_at IS NULL ("not yet
--   scheduled"). lock_at is intentionally left NULLABLE by this migration.
--   BEFORE predictions open for any round, the steward must set lock_at for
--   that round from the official session times (never invented; official
--   2027 session times are UNPUBLISHED — see the session-times watch cron
--   running daily from 2027-02-01). Verify with:
--     SELECT count(*) FROM races_2027 WHERE lock_at IS NULL;
--   Expected result: 0 before predictions open. Do NOT add NOT NULL to
--   lock_at until the official times exist (spec decision D11, blocked).
--
-- KNOWN LIMITS (not fixed here, out of BE1 scope):
--   * The lock trigger reads races_2027 without FOR UPDATE (audit F19):
--     a lock change racing an in-flight save is not atomic. Per-session
--     locks (spec D1) are a pending user decision and will extend this
--     trigger; revisit atomicity then.
--   * FORCE RLS is deliberately NOT enabled (SEC-15): it needs
--     dashboard/steward testing first, because owner/dashboard SQL would
--     then be subject to the policies too.
--   * No grants are added on leaderboard_2027 (see §7): grants come only
--     with the leaderboard read path, once real scores exist.
--   * results.classification (§9) is a column + comment only; its
--     interpretation waits for decision D10 — no scorer logic reads it.
--   * Cross-field contradiction (DNF driver also listed in top10) is NOT
--     rejected (spec F24: score as written, reject only the exclusion).

-- ===========================================================================
-- §1  Array CHECKs — length + distinctness (SEC-06, decision D6)
--   A CHECK cannot contain a subquery, so distinctness goes through the
--   IMMUTABLE helper below (a function used in a CHECK must be immutable;
--   it only depends on its argument). Element validity needs a lookup
--   against drivers_2027, so it lives in the trigger in §3, not here.
-- ===========================================================================
create or replace function public.text_array_distinct(p_arr text[])
returns boolean
language sql
immutable
as $$
  select cardinality(p_arr) = (select count(distinct x) from unnest(p_arr) as x);
$$;

alter table public.predictions
  add constraint predictions_top10_max_10
    check (cardinality(top10) <= 10),
  add constraint predictions_top10_distinct
    check (public.text_array_distinct(top10));

alter table public.sprint_predictions
  add constraint sprint_predictions_top8_max_8
    check (cardinality(top8) <= 8),
  add constraint sprint_predictions_top8_distinct
    check (public.text_array_distinct(top8));

-- ===========================================================================
-- §2  DNF eligibility flag on drivers_2027 (spec F22)
--   The DNF pick excludes Cadillac and Aston Martin drivers (user decision
--   2026-12-01; 18 drivers remain eligible). Enforced by the trigger in §3,
--   not by a CHECK — a CHECK cannot join drivers_2027.
--   Set by team, not by id, so a future driver change inside those teams
--   inherits the exclusion; re-run the UPDATE after any driver change.
-- ===========================================================================
alter table public.drivers_2027
  add column if not exists dnf_eligible boolean not null default true;

comment on column public.drivers_2027.dnf_eligible is
  'False for Cadillac and Aston Martin drivers: they may not be picked as the DNF driver (user decision 2026-12-01). Enforced by predictions_validate_picks().';

update public.drivers_2027
set dnf_eligible = false
where team in ('Cadillac', 'Aston Martin');

-- ===========================================================================
-- §3  Element-validity trigger + DNF eligibility (SEC-06, spec F22/D6)
--   Rejects: unknown driver ids in top10/top8; a dnf_driver_id whose
--   drivers_2027.dnf_eligible is false. Single-column pole / fastest-lap /
--   DNF ids are already covered by FKs to drivers_2027. Sprint-round check
--   (§3) lives in the sprint trigger below.
-- ===========================================================================
create or replace function public.predictions_validate_picks()
returns trigger
language plpgsql
as $$
declare
  v_bad text;
  v_eligible boolean;
begin
  select x into v_bad
  from unnest(NEW.top10) as x
  where not exists (select 1 from public.drivers_2027 d where d.id = x)
  limit 1;
  if v_bad is not null then
    raise exception 'Unknown driver id % in top10 for round %', v_bad, NEW.race_round;
  end if;

  if NEW.dnf_driver_id is not null then
    select d.dnf_eligible into v_eligible
    from public.drivers_2027 d
    where d.id = NEW.dnf_driver_id;
    if v_eligible is false then
      raise exception 'Driver % is not eligible as a DNF pick for round %', NEW.dnf_driver_id, NEW.race_round;
    end if;
  end if;

  return NEW;
end;
$$;

create or replace function public.sprint_predictions_validate_picks()
returns trigger
language plpgsql
as $$
declare
  v_bad text;
  v_sprint boolean;
begin
  -- Sprint picks exist only on sprint rounds (SEC-06 sprint-round check).
  select r.sprint into v_sprint
  from public.races_2027 r
  where r.round = NEW.race_round;
  if v_sprint is not true then
    raise exception 'Round % is not a sprint round', NEW.race_round;
  end if;

  select x into v_bad
  from unnest(NEW.top8) as x
  where not exists (select 1 from public.drivers_2027 d where d.id = x)
  limit 1;
  if v_bad is not null then
    raise exception 'Unknown driver id % in top8 for round %', v_bad, NEW.race_round;
  end if;

  return NEW;
end;
$$;

drop trigger if exists predictions_validate_picks on public.predictions;
create trigger predictions_validate_picks
  before insert or update on public.predictions
  for each row execute function public.predictions_validate_picks();

drop trigger if exists sprint_predictions_validate_picks on public.sprint_predictions;
create trigger sprint_predictions_validate_picks
  before insert or update on public.sprint_predictions
  for each row execute function public.sprint_predictions_validate_picks();

-- ===========================================================================
-- §4  DELETE guard on the lock trigger (spec F8)
--   The original trigger covered INSERT/UPDATE only, while RLS grants
--   players delete — a locked pick could be deleted after the deadline.
--   DELETE is now blocked by the same lock_at rule (NULL means allow).
--   The function branches on TG_OP because NEW is null on DELETE.
-- ===========================================================================
create or replace function public.predictions_lock_guard()
returns trigger
language plpgsql
as $$
declare
  v_lock timestamptz;
  v_round int;
begin
  if TG_OP = 'DELETE' then
    v_round := OLD.race_round;
  else
    v_round := NEW.race_round;
  end if;

  select lock_at into v_lock from public.races_2027 where round = v_round;
  if v_lock is not null and now() >= v_lock then
    raise exception 'Predictions are locked for round %', v_round;
  end if;

  if TG_OP = 'DELETE' then
    return OLD;
  end if;

  NEW.updated_at := now();
  return NEW;
end;
$$;

drop trigger if exists predictions_lock_guard on public.predictions;
create trigger predictions_lock_guard
  before insert or update or delete on public.predictions
  for each row execute function public.predictions_lock_guard();

drop trigger if exists sprint_predictions_lock_guard on public.sprint_predictions;
create trigger sprint_predictions_lock_guard
  before insert or update or delete on public.sprint_predictions
  for each row execute function public.predictions_lock_guard();

-- ===========================================================================
-- §5  Profile provisioning on signup (decision D5, spec F9)
--   predictions.user_id references profiles(id), but a profiles row was
--   only created when the user edited their display name — most users
--   would hit an FK failure on their first save. This trigger creates the
--   row (display_name NULL until the user sets it) for every auth path.
--   SECURITY DEFINER so the insert runs with the function owner's rights;
--   search_path is pinned to public.
-- ===========================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (NEW.id)
  on conflict (id) do nothing;
  return NEW;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===========================================================================
-- §6  display_name CHECK (SEC-10)
--   Server-side copy of the client-only 24-char rule. NULL stays allowed
--   (a CHECK passes on NULL): freshly provisioned profiles (§5) have no
--   display name until the user sets one. Empty / whitespace-only / >24
--   chars are rejected.
-- ===========================================================================
alter table public.profiles
  add constraint profiles_display_name_length
    check (char_length(btrim(display_name)) between 1 and 24);

-- ===========================================================================
-- §7  leaderboard_2027 recreated WITH security_invoker (SEC-08)
--   The view previously ran as its owner, bypassing profiles RLS. With
--   security_invoker = true it runs with the caller's rights instead.
--   NO GRANTS are added here: the view stays ungranted until the
--   leaderboard read path is wired and real scores exist (spec §3).
-- ===========================================================================
create or replace view public.leaderboard_2027
with (security_invoker = true) as
select
  s.user_id,
  p.display_name,
  sum(s.points) as total_points,
  count(*) as rounds_scored
from public.scores s
left join public.profiles p on p.id = s.user_id
group by s.user_id, p.display_name
order by total_points desc;

comment on view public.leaderboard_2027 is
  'Season totals. security_invoker = true (SEC-08). NO GRANTS yet — grant explicitly only when the leaderboard read path is wired and real scores exist.';

-- ===========================================================================
-- §8  RLS hardening (SEC-15)
--   (select auth.uid()) instead of bare auth.uid() in the own-row policies
--   (bare auth.uid() is evaluated per row; the subquery form is evaluated
--   once). FORCE RLS is deliberately NOT added: it needs dashboard/steward
--   testing first (owner/dashboard SQL would then be subject to policies).
--   Indexes on all FK columns (Postgres does not index FKs automatically):
--   the (user_id, race_round) primary keys already cover user_id as the
--   leftmost column, so no separate user_id indexes are added.
-- ===========================================================================
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "own predictions" on public.predictions;
create policy "own predictions" on public.predictions
  for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own sprint predictions" on public.sprint_predictions;
create policy "own sprint predictions" on public.sprint_predictions
  for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own reminders" on public.reminders;
create policy "own reminders" on public.reminders
  for all using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists predictions_race_round_idx
  on public.predictions (race_round);
create index if not exists predictions_pole_driver_id_idx
  on public.predictions (pole_driver_id);
create index if not exists predictions_fastest_lap_driver_id_idx
  on public.predictions (fastest_lap_driver_id);
create index if not exists predictions_dnf_driver_id_idx
  on public.predictions (dnf_driver_id);
create index if not exists sprint_predictions_race_round_idx
  on public.sprint_predictions (race_round);
create index if not exists sprint_predictions_pole_driver_id_idx
  on public.sprint_predictions (pole_driver_id);
create index if not exists results_driver_id_idx
  on public.results (driver_id);
create index if not exists scores_race_round_idx
  on public.scores (race_round);
create index if not exists reminders_race_round_idx
  on public.reminders (race_round);

-- ===========================================================================
-- §9  results.classification (spec F13 / decision D10)
--   Nullable text column only. Interpretation (DNF vs DSQ vs DNS vs
--   classified) waits for decision D10 — no scorer logic reads this column
--   yet. Intended values once D10 is decided: the official classification
--   status per driver/round, e.g. 'classified' | 'dnf' | 'dsq' | 'dns'.
-- ===========================================================================
alter table public.results
  add column if not exists classification text;

comment on column public.results.classification is
  'Official classification status for this driver/round (interpretation pending decision D10; no scorer logic reads it yet).';
