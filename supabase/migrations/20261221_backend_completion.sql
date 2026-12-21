-- DOWNFORCE — backend completion migration (2026-12-21)
-- Applies on top of: supabase/schema.sql + supabase/seed.sql +
--   supabase/migrations/20261204_backend_hardening.sql
-- Status: NOT executed against any live database yet. Apply in the
--   Supabase SQL Editor (or via the steward) and run
--   supabase/tests/backend_completion.test.sql afterwards.
--
-- What this adds (existing tables keep their names — predictions /
-- sprint_predictions / results / scores are the gp_picks /
-- sprint_picks / race_results / round_scores of the spec):
--   §1 league_members roster (ONE public league: register = joined,
--      no league creation/invites — user decision 2026-12-21)
--   §2 profiles.updated_at + roster-readable RLS (own-row writes)
--   §3 per-session server locks on races_2027 (nullable until the
--      official 2027 session times are published — never invented)
--   §4 field-aware lock guards (pole vs race vs sprint picks)
--   §5 results.finalized — results/scores readable once finalized
--   §6 compute_round_scores(round) — the server scorer (service role)
--   §7 leaderboard_2027 full shape + grants (authenticated)
--
-- Scoring constants mirror src/lib/scoring.ts + docs/SCORING.md
-- exactly. If the rules change, change all three together.

-- ===========================================================================
-- §1  League roster — ONE public league (user decision 2026-12-21):
--   registering = joined, no league creation, no invites, no league
--   picker anywhere. league_members is just the roster + role.
--   Roles: 'member' | 'admin' (admin is granted only by the service
--   role — self-join can never claim it, see policy).
-- ===========================================================================
create table if not exists public.league_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  joined_at timestamptz not null default now()
);

-- Backfill: every existing profile is in.
insert into public.league_members (user_id)
select id from public.profiles
on conflict (user_id) do nothing;

-- RLS helpers (security definer so policies on league_members do not
-- recurse into themselves; search_path pinned).
create or replace function public.is_league_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.league_members
    where user_id = (select auth.uid())
  );
$$;

alter table public.league_members enable row level security;

drop policy if exists "members read roster" on public.league_members;
create policy "members read roster" on public.league_members
  for select to authenticated
  using (public.is_league_member());

drop policy if exists "self join as member" on public.league_members;
create policy "self join as member" on public.league_members
  for insert to authenticated
  with check ((select auth.uid()) = user_id and role = 'member');

drop policy if exists "self leave league" on public.league_members;
create policy "self leave league" on public.league_members
  for delete to authenticated
  using ((select auth.uid()) = user_id);
-- Role changes / removals of others: service role only (no policy).

grant select, insert, delete on public.league_members to authenticated;

-- ===========================================================================
-- §2  Profiles: updated_at, roster read, own-row writes, auto-join
-- ===========================================================================
alter table public.profiles
  add column if not exists updated_at timestamptz not null default now();

drop policy if exists "own profile" on public.profiles;
drop policy if exists "read own or co-member profile" on public.profiles;
create policy "read own or co-member profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id or public.is_league_member());

drop policy if exists "insert own profile" on public.profiles;
create policy "insert own profile" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "delete own profile" on public.profiles;
create policy "delete own profile" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- Signup provisioning now also joins the public league roster.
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

  insert into public.league_members (user_id)
  values (NEW.id)
  on conflict (user_id) do nothing;

  return NEW;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===========================================================================
-- §3  Per-session server locks (nullable — official 2027 session times
--   are unpublished; the steward fills these from the official
--   schedule, never invented). Legacy lock_at stays as the fallback
--   deadline for any session column left NULL.
-- ===========================================================================
alter table public.races_2027
  add column if not exists pole_lock_at timestamptz,
  add column if not exists race_lock_at timestamptz,
  add column if not exists sprint_pole_lock_at timestamptz,
  add column if not exists sprint_lock_at timestamptz;

comment on column public.races_2027.pole_lock_at is
  'GP pole pick deadline (UTC). NULL until official session times exist; lock guard falls back to lock_at, then allows.';
comment on column public.races_2027.race_lock_at is
  'Top 10 + fastest lap + DNF deadline (UTC). NULL until official session times exist.';
comment on column public.races_2027.sprint_pole_lock_at is
  'Sprint pole pick deadline (UTC, sprint rounds only). NULL until official session times exist.';
comment on column public.races_2027.sprint_lock_at is
  'Sprint Top 8 deadline (UTC, sprint rounds only). NULL until official session times exist.';

-- ===========================================================================
-- §4  Field-aware lock guards
--   A pick group can be inserted/changed only before its own lock:
--     predictions.pole_driver_id            -> pole_lock_at
--     predictions.top10 / fastest / dnf     -> race_lock_at
--     sprint_predictions.pole_driver_id     -> sprint_pole_lock_at
--     sprint_predictions.top8               -> sprint_lock_at
--   Each falls back to the legacy lock_at; NULL everywhere = allow
--   (round not scheduled yet — the client interim lock still applies).
--   Identity (user_id, race_round) is immutable. DELETE is blocked
--   once any lock covering a saved pick has passed.
-- ===========================================================================
create or replace function public.predictions_lock_guard()
returns trigger
language plpgsql
as $$
declare
  v_pole_lock timestamptz;
  v_race_lock timestamptz;
  v_row public.predictions%rowtype;
begin
  v_row := coalesce(NEW, OLD);
  select coalesce(pole_lock_at, lock_at), coalesce(race_lock_at, lock_at)
    into v_pole_lock, v_race_lock
    from public.races_2027 where round = v_row.race_round;

  if TG_OP = 'DELETE' then
    if OLD.pole_driver_id is not null and v_pole_lock is not null and now() >= v_pole_lock then
      raise exception 'Pole pick is locked for round %', OLD.race_round;
    end if;
    if (cardinality(OLD.top10) > 0 or OLD.fastest_lap_driver_id is not null or OLD.dnf_driver_id is not null)
       and v_race_lock is not null and now() >= v_race_lock then
      raise exception 'Race picks are locked for round %', OLD.race_round;
    end if;
    return OLD;
  end if;

  if TG_OP = 'UPDATE' and (NEW.user_id <> OLD.user_id or NEW.race_round <> OLD.race_round) then
    raise exception 'Prediction identity (user_id, race_round) is immutable';
  end if;

  if (TG_OP = 'INSERT' and NEW.pole_driver_id is not null
      or TG_OP = 'UPDATE' and NEW.pole_driver_id is distinct from OLD.pole_driver_id)
     and v_pole_lock is not null and now() >= v_pole_lock then
    raise exception 'Pole pick is locked for round %', NEW.race_round;
  end if;

  if (TG_OP = 'INSERT' and (cardinality(NEW.top10) > 0 or NEW.fastest_lap_driver_id is not null or NEW.dnf_driver_id is not null)
      or TG_OP = 'UPDATE' and (NEW.top10 is distinct from OLD.top10
        or NEW.fastest_lap_driver_id is distinct from OLD.fastest_lap_driver_id
        or NEW.dnf_driver_id is distinct from OLD.dnf_driver_id))
     and v_race_lock is not null and now() >= v_race_lock then
    raise exception 'Race picks are locked for round %', NEW.race_round;
  end if;

  NEW.updated_at := now();
  return NEW;
end;
$$;

create or replace function public.sprint_predictions_lock_guard()
returns trigger
language plpgsql
as $$
declare
  v_pole_lock timestamptz;
  v_sprint_lock timestamptz;
  v_row public.sprint_predictions%rowtype;
begin
  v_row := coalesce(NEW, OLD);
  select coalesce(sprint_pole_lock_at, lock_at), coalesce(sprint_lock_at, lock_at)
    into v_pole_lock, v_sprint_lock
    from public.races_2027 where round = v_row.race_round;

  if TG_OP = 'DELETE' then
    if OLD.pole_driver_id is not null and v_pole_lock is not null and now() >= v_pole_lock then
      raise exception 'Sprint pole pick is locked for round %', OLD.race_round;
    end if;
    if cardinality(OLD.top8) > 0 and v_sprint_lock is not null and now() >= v_sprint_lock then
      raise exception 'Sprint picks are locked for round %', OLD.race_round;
    end if;
    return OLD;
  end if;

  if TG_OP = 'UPDATE' and (NEW.user_id <> OLD.user_id or NEW.race_round <> OLD.race_round) then
    raise exception 'Sprint prediction identity (user_id, race_round) is immutable';
  end if;

  if (TG_OP = 'INSERT' and NEW.pole_driver_id is not null
      or TG_OP = 'UPDATE' and NEW.pole_driver_id is distinct from OLD.pole_driver_id)
     and v_pole_lock is not null and now() >= v_pole_lock then
    raise exception 'Sprint pole pick is locked for round %', NEW.race_round;
  end if;

  if (TG_OP = 'INSERT' and cardinality(NEW.top8) > 0
      or TG_OP = 'UPDATE' and NEW.top8 is distinct from OLD.top8)
     and v_sprint_lock is not null and now() >= v_sprint_lock then
    raise exception 'Sprint picks are locked for round %', NEW.race_round;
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
  for each row execute function public.sprint_predictions_lock_guard();

-- ===========================================================================
-- §5  Results finalization + provenance
--   Finalization is RACE-level (races_2027.results_finalized), never
--   per driver row: one finalized row must not expose a round's
--   scores. Results/scores readable only once the round is finalized;
--   writable only by the service role (no player write policies).
--   source/provisional distinguish official (Jolpica) rows from
--   fast-fallback (OpenF1) rows — the 2026 pipeline could not.
--   Steward/sync flow per round: upsert results -> compute scores ->
--   set results_finalized = true (official) or leave false
--   (provisional scores stay hidden until the official result lands).
-- ===========================================================================
alter table public.races_2027
  add column if not exists results_finalized boolean not null default false,
  add column if not exists results_finalized_at timestamptz;

alter table public.results
  add column if not exists source text,
  add column if not exists provisional boolean not null default false,
  add column if not exists fetched_at timestamptz;

comment on column public.results.source is
  'Where this row came from: jolpica (official) | openf1 (fast fallback) | steward (manual).';
comment on column public.results.provisional is
  'True for fast-fallback rows not yet confirmed by the official source.';

drop policy if exists "public read results" on public.results;
drop policy if exists "read finalized results" on public.results;
create policy "read finalized results" on public.results
  for select to anon, authenticated
  using (exists (
    select 1 from public.races_2027 r
    where r.round = results.race_round and r.results_finalized
  ));

drop policy if exists "public read scores" on public.scores;
drop policy if exists "read finalized scores" on public.scores;
create policy "read finalized scores" on public.scores
  for select to anon, authenticated
  using (exists (
    select 1 from public.races_2027 r
    where r.round = scores.race_round and r.results_finalized
  ));

-- ===========================================================================
-- §6  Server scorer — compute_round_scores(round)
--   Mirrors src/lib/scoring.ts + docs/SCORING.md exactly:
--     Top 10 per driver: exact +3, 1 off +2, 2 off +1, 3 off -1,
--       4 off -2, 5+ off / not classified -3. Unfilled slots 0.
--     Pole +3, fastest lap +3, DNF +1.
--     Perfect Top 10: +10; + all 3 bonuses correct: +15 (replaces).
--     Top 10 incomplete (<10) or missing: -15, saved picks still earn.
--     Sprint: exact Top 8 +1 each, sprint pole +1, max 9, no penalty.
--     Max weekend 52 (standard) / 61 (sprint).
--   Scored users: league members (so the -15 reaches non-submitters)
--   plus anyone with a prediction for the round. Players whose
--   profile was created after the race lock/date are skipped.
--   Steward-overridden score rows are never overwritten.
--   Service-role only: execute is revoked from anon/authenticated.
-- ===========================================================================
create or replace function public.compute_round_scores(p_round int, p_allow_provisional boolean default false)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_race public.races_2027%rowtype;
  v_user uuid;
  v_pred public.predictions%rowtype;
  v_sprint public.sprint_predictions%rowtype;
  v_top10_points int;
  v_exact int;
  v_pole_ok boolean;
  v_fl_ok boolean;
  v_dnf_ok boolean;
  v_bonus int;
  v_perfect_bonus int;
  v_penalty int;
  v_sprint_top8 int;
  v_sprint_pole_ok boolean;
  v_sprint_total int;
  v_total int;
  v_count int := 0;
begin
  select * into v_race from public.races_2027 where round = p_round;
  if not found then
    raise exception 'Unknown round %', p_round;
  end if;
  if not exists (select 1 from public.results where race_round = p_round) then
    raise exception 'No results entered for round %', p_round;
  end if;

  -- Completeness guard (official scoring only): a full classified
  -- field, exactly one pole / fastest lap (and sprint pole on sprint
  -- rounds), unique positions. Provisional fallback scoring skips
  -- this — its scores stay hidden until finalization anyway.
  if not p_allow_provisional then
    if (select count(*) from public.results where race_round = p_round) < 20 then
      raise exception 'Results for round % are incomplete (<20 rows)', p_round;
    end if;
    if (select count(*) from public.results where race_round = p_round and pole) <> 1 then
      raise exception 'Results for round % must have exactly one pole', p_round;
    end if;
    if (select count(*) from public.results where race_round = p_round and fastest_lap) <> 1 then
      raise exception 'Results for round % must have exactly one fastest lap', p_round;
    end if;
    if v_race.sprint and (select count(*) from public.results
        where race_round = p_round and sprint_pole) <> 1 then
      raise exception 'Results for round % must have exactly one sprint pole', p_round;
    end if;
    if exists (
      select position from public.results
      where race_round = p_round and position is not null
      group by position having count(*) > 1
    ) then
      raise exception 'Results for round % have duplicate positions', p_round;
    end if;
  end if;

  for v_user in
    select distinct u.user_id
    from (
      select lm.user_id from public.league_members lm
      union
      select pr.user_id from public.predictions pr where pr.race_round = p_round
      union
      select sp.user_id from public.sprint_predictions sp where sp.race_round = p_round
    ) u
    join public.profiles p on p.id = u.user_id
    where p.created_at <= coalesce(v_race.race_lock_at, v_race.lock_at, v_race.race_date::timestamptz)
  loop
    select * into v_pred from public.predictions
      where user_id = v_user and race_round = p_round;
    select * into v_sprint from public.sprint_predictions
      where user_id = v_user and race_round = p_round;

    -- Top 10 points + exact count (predicted driver not classified
    -- or missing from results scores -3, per docs/SCORING.md).
    select
      coalesce(sum(case
        when r.position is null then -3
        when abs(r.position - pick.ord) = 0 then 3
        when abs(r.position - pick.ord) = 1 then 2
        when abs(r.position - pick.ord) = 2 then 1
        when abs(r.position - pick.ord) = 3 then -1
        when abs(r.position - pick.ord) = 4 then -2
        else -3
      end), 0),
      coalesce(sum(case when r.position = pick.ord then 1 else 0 end), 0)
    into v_top10_points, v_exact
    from unnest(coalesce(v_pred.top10, '{}')) with ordinality as pick(driver_id, ord)
    left join public.results r
      on r.race_round = p_round and r.driver_id = pick.driver_id;

    v_pole_ok := v_pred.pole_driver_id is not null and exists (
      select 1 from public.results
      where race_round = p_round and driver_id = v_pred.pole_driver_id and pole);
    v_fl_ok := v_pred.fastest_lap_driver_id is not null and exists (
      select 1 from public.results
      where race_round = p_round and driver_id = v_pred.fastest_lap_driver_id and fastest_lap);
    v_dnf_ok := v_pred.dnf_driver_id is not null and exists (
      select 1 from public.results
      where race_round = p_round and driver_id = v_pred.dnf_driver_id and not finished);

    v_bonus := (case when v_pole_ok then 3 else 0 end)
             + (case when v_fl_ok then 3 else 0 end)
             + (case when v_dnf_ok then 1 else 0 end);

    -- Perfect bonus never stacks: +15 replaces +10.
    v_perfect_bonus := case
      when coalesce(cardinality(v_pred.top10), 0) = 10 and v_exact = 10
           and v_pole_ok and v_fl_ok and v_dnf_ok then 15
      when coalesce(cardinality(v_pred.top10), 0) = 10 and v_exact = 10 then 10
      else 0
    end;

    v_penalty := case
      when coalesce(cardinality(v_pred.top10), 0) < 10 then -15
      else 0
    end;

    select coalesce(sum(case when r.sprint_position = pick.ord then 1 else 0 end), 0)
    into v_sprint_top8
    from unnest(coalesce(v_sprint.top8, '{}')) with ordinality as pick(driver_id, ord)
    left join public.results r
      on r.race_round = p_round and r.driver_id = pick.driver_id;

    v_sprint_pole_ok := v_sprint.pole_driver_id is not null and exists (
      select 1 from public.results
      where race_round = p_round and driver_id = v_sprint.pole_driver_id and sprint_pole);
    v_sprint_total := v_sprint_top8 + (case when v_sprint_pole_ok then 1 else 0 end);

    v_total := v_top10_points + v_bonus + v_perfect_bonus + v_penalty + v_sprint_total;

    insert into public.scores (user_id, race_round, points, breakdown, updated_at)
    values (
      v_user, p_round, v_total,
      jsonb_build_object(
        'top10', v_top10_points,
        'exactTop10', v_exact,
        'pole', case when v_pole_ok then 3 else 0 end,
        'fastestLap', case when v_fl_ok then 3 else 0 end,
        'dnf', case when v_dnf_ok then 1 else 0 end,
        'poleCorrect', v_pole_ok,
        'fastestLapCorrect', v_fl_ok,
        'dnfCorrect', v_dnf_ok,
        'perfect', v_perfect_bonus,
        'penalty', v_penalty,
        'noSubmission', coalesce(cardinality(v_pred.top10), 0) < 10,
        'sprint', jsonb_build_object(
          'top8', v_sprint_top8,
          'pole', case when v_sprint_pole_ok then 1 else 0 end,
          'total', v_sprint_total
        ),
        'total', v_total
      ),
      now()
    )
    on conflict (user_id, race_round) do update
      set points = excluded.points,
          breakdown = excluded.breakdown,
          updated_at = now()
      where coalesce((public.scores.breakdown ->> 'stewardOverride')::boolean, false) = false;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.compute_round_scores(int, boolean) from public, anon, authenticated;
grant execute on function public.compute_round_scores(int, boolean) to service_role;

-- ===========================================================================
-- §7  Leaderboard — full LeaguePlayer shape, ranked, 24-round array.
--   security_invoker: underlying RLS applies (finalized scores only,
--   co-member profile names). Authenticated read; signed-out/demo
--   clients get an empty league from the app seam, not an error.
-- ===========================================================================
-- Column names/order change vs the old view, so replace is not enough.
drop view if exists public.leaderboard_2027;
create view public.leaderboard_2027
with (security_invoker = true) as
with members as (
  select lm.user_id, p.display_name
  from public.league_members lm
  join public.profiles p on p.id = lm.user_id
),
agg as (
  select
    m.user_id,
    coalesce(nullif(btrim(m.display_name), ''), 'Player') as name,
    coalesce(sum(s.points), 0)::int as points,
    coalesce(sum(coalesce((s.breakdown ->> 'exactTop10')::int, 0)), 0)::int as exact_top10,
    coalesce(sum(case when (s.breakdown ->> 'poleCorrect')::boolean then 1 else 0 end), 0)::int as poles,
    count(s.race_round)::int as rounds_played,
    array(
      select sc.points
      from generate_series(1, 24) as r(round)
      left join public.scores sc
        on sc.user_id = m.user_id and sc.race_round = r.round
      order by r.round
    ) as rounds
  from members m
  left join public.scores s on s.user_id = m.user_id
  group by m.user_id, m.display_name
)
select
  user_id,
  rank() over (order by points desc, exact_top10 desc, poles desc)::int as rank,
  name,
  points,
  exact_top10,
  poles,
  rounds_played,
  rounds
from agg
order by rank, name;

comment on view public.leaderboard_2027 is
  'Ranked league leaderboard (LeaguePlayer shape). security_invoker = true; finalized scores only via scores RLS.';

grant select on public.leaderboard_2027 to authenticated;

-- ===========================================================================
-- §8  Results auto-sync support (2026 pipeline, cleaned up)
--   External driver IDs verified against the Jolpica current-drivers
--   feed on 2026-12-21 (camara = rafael_camara, lindblad =
--   arvid_lindblad, verstappen = max_verstappen). OpenF1 keys drivers
--   by car number, which drivers_2027.number already carries.
--   sync_state is the single-flight throttle: claim_sync() atomically
--   wins the right to sync at most once per 2 minutes (force bypasses
--   for the steward, secret-checked in the Edge Function). Unlike
--   2026, last_status/last_error record failures honestly — a failed
--   sync never stamps success.
-- ===========================================================================
alter table public.drivers_2027
  add column if not exists jolpica_id text unique;

update public.drivers_2027 d
set jolpica_id = m.jolpica_id
from (values
  ('norris', 'norris'), ('piastri', 'piastri'), ('leclerc', 'leclerc'),
  ('hamilton', 'hamilton'), ('verstappen', 'max_verstappen'),
  ('hadjar', 'hadjar'), ('russell', 'russell'), ('antonelli', 'antonelli'),
  ('alonso', 'alonso'), ('stroll', 'stroll'), ('gasly', 'gasly'),
  ('colapinto', 'colapinto'), ('bearman', 'bearman'),
  ('camara', 'rafael_camara'), ('lawson', 'lawson'),
  ('lindblad', 'arvid_lindblad'), ('albon', 'albon'), ('sainz', 'sainz'),
  ('hulkenberg', 'hulkenberg'), ('bortoleto', 'bortoleto'),
  ('perez', 'perez'), ('bottas', 'bottas')
) as m(id, jolpica_id)
where d.id = m.id;

create table if not exists public.sync_state (
  id int primary key check (id = 1),
  last_claimed_at timestamptz,
  last_finished_at timestamptz,
  last_status text,
  last_error text
);

insert into public.sync_state (id) values (1) on conflict (id) do nothing;

alter table public.sync_state enable row level security;
-- No policies: service role only.

create or replace function public.claim_sync(p_force boolean default false)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_claimed boolean;
begin
  update public.sync_state
  set last_claimed_at = now()
  where id = 1
    and (p_force or last_claimed_at is null
         or last_claimed_at < now() - interval '2 minutes')
  returning true into v_claimed;
  return coalesce(v_claimed, false);
end;
$$;

create or replace function public.finish_sync(p_status text, p_error text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.sync_state
  set last_finished_at = now(), last_status = p_status, last_error = p_error
  where id = 1;
end;
$$;

revoke all on function public.claim_sync(boolean) from public, anon, authenticated;
revoke all on function public.finish_sync(text, text) from public, anon, authenticated;
grant execute on function public.claim_sync(boolean) to service_role;
grant execute on function public.finish_sync(text, text) to service_role;

-- Service role table privileges (RLS bypass is not enough on new
-- Supabase projects): the sync Edge Function reads/writes as
-- service_role. Found live 2026-12-21: first invoke failed with
-- "permission denied for table races_2027".
grant select, insert, update, delete on
  public.drivers_2027, public.races_2027, public.profiles,
  public.predictions, public.sprint_predictions, public.results,
  public.scores, public.reminders, public.league_members,
  public.sync_state
to service_role;
grant select on public.leaderboard_2027 to service_role;
