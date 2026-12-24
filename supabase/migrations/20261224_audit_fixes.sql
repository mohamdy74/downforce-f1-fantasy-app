-- DOWNFORCE — Audit Fixes Migration (2026-12-24)
-- Apply in Supabase SQL Editor AFTER 20261224_admin_permissions.sql.
--
-- Fixes:
--   1. public.admin_update_race: preserve existing lock_at / pole_lock_at /
--      race_lock_at / sprint_pole_lock_at / sprint_lock_at with COALESCE so
--      blank form fields can never wipe real locks to NULL; adds optional
--      p_sprint_pole_lock_at and p_sprint_lock_at parameters.
--   2. public.admin_recalculate_round: pass `not p_finalize` to
--      compute_round_scores so official finalization enforces the full
--      completeness guard.
--   3. public.compute_round_scores: add defense-in-depth `where pick.ord <= 10`
--      and `where pick.ord <= 8` guards (in addition to existing CHECK
--      constraints).

-- ---------------------------------------------------------------------------
-- §1  admin_update_race — non-destructive lock updates + sprint lock params
-- ---------------------------------------------------------------------------
drop function if exists public.admin_update_race(int, timestamptz, boolean, text, timestamptz, timestamptz);

create or replace function public.admin_update_race(
  p_round int,
  p_lock_at timestamptz default null,
  p_sprint boolean default null,
  p_status text default null,
  p_pole_lock_at timestamptz default null,
  p_race_lock_at timestamptz default null,
  p_sprint_pole_lock_at timestamptz default null,
  p_sprint_lock_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  if p_status is not null and p_status not in ('confirmed', 'tbd', 'postponed', 'cancelled') then
    raise exception 'Invalid race status: %', p_status;
  end if;

  update public.races_2027
  set
    lock_at = coalesce(p_lock_at, lock_at),
    pole_lock_at = coalesce(p_pole_lock_at, pole_lock_at, p_lock_at, lock_at),
    race_lock_at = coalesce(p_race_lock_at, race_lock_at, p_lock_at, lock_at),
    sprint_pole_lock_at = coalesce(p_sprint_pole_lock_at, sprint_pole_lock_at),
    sprint_lock_at = coalesce(p_sprint_lock_at, sprint_lock_at),
    sprint = coalesce(p_sprint, sprint),
    status = coalesce(p_status, status)
  where round = p_round;

  if not found then
    raise exception 'Round % not found', p_round;
  end if;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values (
    (select auth.uid()),
    'update_race',
    'round:' || p_round::text,
    jsonb_build_object(
      'lock_at', p_lock_at,
      'pole_lock_at', p_pole_lock_at,
      'race_lock_at', p_race_lock_at,
      'sprint_pole_lock_at', p_sprint_pole_lock_at,
      'sprint_lock_at', p_sprint_lock_at,
      'sprint', p_sprint,
      'status', p_status
    )
  );
end;
$$;

revoke all on function public.admin_update_race(int, timestamptz, boolean, text, timestamptz, timestamptz, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_update_race(int, timestamptz, boolean, text, timestamptz, timestamptz, timestamptz, timestamptz) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §2  admin_recalculate_round — enforce completeness guard when finalizing
-- ---------------------------------------------------------------------------
create or replace function public.admin_recalculate_round(
  p_round int,
  p_finalize boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  perform public.compute_round_scores(p_round, not p_finalize);

  update public.races_2027
  set
    results_finalized = p_finalize,
    results_finalized_at = case when p_finalize then now() else null end
  where round = p_round;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values ((select auth.uid()), 'recalculate_round', 'round:' || p_round::text, jsonb_build_object('finalized', p_finalize));
end;
$$;

revoke all on function public.admin_recalculate_round(int, boolean) from public, anon;
grant execute on function public.admin_recalculate_round(int, boolean) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §3  compute_round_scores — add ordinality bounds (<= 10 GP, <= 8 Sprint)
-- ---------------------------------------------------------------------------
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
      on r.race_round = p_round and r.driver_id = pick.driver_id
    where pick.ord <= 10;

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
      on r.race_round = p_round and r.driver_id = pick.driver_id
    where pick.ord <= 8;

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
