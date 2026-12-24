-- DOWNFORCE — Admin permissions, Stewards Console RPCs, and audit log.
-- Run in the Supabase SQL Editor after 20261221_backend_completion.sql.
--
-- Security model:
--   * Admin status lives strictly in public.league_members (role = 'admin').
--   * Every admin RPC checks public.is_league_admin() as its first statement.
--   * Authenticated users can never promote themselves or read the audit log.
--   * All admin mutations are logged to public.admin_audit_log.

-- ---------------------------------------------------------------------------
-- §1  Admin role helper + bootstrap primary owner
-- ---------------------------------------------------------------------------
create or replace function public.is_league_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.league_members
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_league_admin() from public, anon;
grant execute on function public.is_league_admin() to authenticated, service_role;

do $$
declare
  v_owner uuid;
begin
  select id into v_owner
  from auth.users
  where lower(email) = 'mohamdy008@gmail.com'
  limit 1;

  if v_owner is not null then
    insert into public.league_members (user_id, role)
    values (v_owner, 'admin')
    on conflict (user_id) do update
      set role = 'admin';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- §2  Audit log (admin-readable only; written by security definer RPCs)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_log enable row level security;

drop policy if exists "admins read audit log" on public.admin_audit_log;
create policy "admins read audit log" on public.admin_audit_log
  for select to authenticated
  using (public.is_league_admin());

grant select on public.admin_audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- §3  Allow steward override RPCs to bypass lock trigger safely
-- ---------------------------------------------------------------------------
create or replace function public.predictions_lock_guard()
returns trigger
language plpgsql
as $$
declare
  v_pole_lock timestamptz;
  v_race_lock timestamptz;
  v_row public.predictions%rowtype;
begin
  if current_setting('app.steward_override', true) = 'true' and public.is_league_admin() then
    if TG_OP <> 'DELETE' then
      NEW.updated_at := now();
      return NEW;
    end if;
    return OLD;
  end if;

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

-- ---------------------------------------------------------------------------
-- §4  Live Pick Status Radar RPC
-- ---------------------------------------------------------------------------
create or replace function public.admin_pick_status_radar(p_round int)
returns table (
  user_id uuid,
  display_name text,
  has_pole boolean,
  top10_count int,
  has_fl boolean,
  has_dnf boolean,
  sprint_count int,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  return query
  select
    m.user_id,
    p.display_name,
    (pr.pole_driver_id is not null) as has_pole,
    coalesce(cardinality(pr.top10), 0) as top10_count,
    (pr.fastest_lap_driver_id is not null) as has_fl,
    (pr.dnf_driver_id is not null) as has_dnf,
    coalesce(cardinality(sp.top8), 0) as sprint_count,
    pr.updated_at
  from public.league_members m
  left join public.profiles p on p.id = m.user_id
  left join public.predictions pr on pr.user_id = m.user_id and pr.race_round = p_round
  left join public.sprint_predictions sp on sp.user_id = m.user_id and sp.race_round = p_round
  order by coalesce(p.display_name, '') asc;
end;
$$;

revoke all on function public.admin_pick_status_radar(int) from public, anon;
grant execute on function public.admin_pick_status_radar(int) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §5  Score & Penalty Override + Stewards Pick Override RPCs
-- ---------------------------------------------------------------------------
create or replace function public.admin_override_score(
  p_user_id uuid,
  p_round int,
  p_points int,
  p_reason text default null,
  p_waive_penalty boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_final_points int;
  v_breakdown jsonb;
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  v_final_points := case when p_waive_penalty and p_points < 0 then 0 else p_points end;

  v_breakdown := jsonb_build_object(
    'total', v_final_points,
    'stewardOverride', true,
    'waivedPenalty', p_waive_penalty,
    'reason', coalesce(p_reason, 'Steward override')
  );

  insert into public.scores (user_id, race_round, points, breakdown, updated_at)
  values (p_user_id, p_round, v_final_points, v_breakdown, now())
  on conflict (user_id, race_round) do update
    set
      points = excluded.points,
      breakdown = coalesce(public.scores.breakdown, '{}'::jsonb) || excluded.breakdown,
      updated_at = now();

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values (
    (select auth.uid()),
    'override_score',
    'round:' || p_round::text || ':' || p_user_id::text,
    jsonb_build_object('points', v_final_points, 'waived_penalty', p_waive_penalty, 'reason', p_reason)
  );
end;
$$;

revoke all on function public.admin_override_score(uuid, int, int, text, boolean) from public, anon;
grant execute on function public.admin_override_score(uuid, int, int, text, boolean) to authenticated, service_role;

create or replace function public.admin_override_player_picks(
  p_user_id uuid,
  p_round int,
  p_pole text default null,
  p_fastest_lap text default null,
  p_dnf text default null,
  p_top10 text[] default '{}'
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

  perform set_config('app.steward_override', 'true', true);

  insert into public.predictions (
    user_id, race_round, pole_driver_id, fastest_lap_driver_id, dnf_driver_id, top10, updated_at
  ) values (
    p_user_id, p_round, p_pole, p_fastest_lap, p_dnf, coalesce(p_top10, '{}'::text[]), now()
  )
  on conflict (user_id, race_round) do update
    set
      pole_driver_id = excluded.pole_driver_id,
      fastest_lap_driver_id = excluded.fastest_lap_driver_id,
      dnf_driver_id = excluded.dnf_driver_id,
      top10 = excluded.top10,
      updated_at = now();

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values (
    (select auth.uid()),
    'override_player_picks',
    'round:' || p_round::text || ':' || p_user_id::text,
    jsonb_build_object('pole', p_pole, 'fl', p_fastest_lap, 'dnf', p_dnf, 'top10_count', coalesce(array_length(p_top10, 1), 0))
  );
end;
$$;

revoke all on function public.admin_override_player_picks(uuid, int, text, text, text, text[]) from public, anon;
grant execute on function public.admin_override_player_picks(uuid, int, text, text, text, text[]) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §6  Members management RPCs
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_members()
returns table (
  user_id uuid,
  display_name text,
  role text,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  return query
  select m.user_id, p.display_name, m.role, m.joined_at
  from public.league_members m
  left join public.profiles p on p.id = m.user_id
  order by case when m.role = 'admin' then 0 else 1 end, m.joined_at asc;
end;
$$;

revoke all on function public.admin_list_members() from public, anon;
grant execute on function public.admin_list_members() to authenticated, service_role;

create or replace function public.admin_rename_member(
  p_user_id uuid,
  p_display_name text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text;
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  v_clean := nullif(btrim(p_display_name), '');
  if v_clean is null then
    raise exception 'Display name cannot be empty';
  end if;

  update public.profiles
  set display_name = v_clean
  where id = p_user_id;

  if not found then
    raise exception 'Member profile not found';
  end if;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values ((select auth.uid()), 'rename_member', p_user_id::text, jsonb_build_object('display_name', v_clean));
end;
$$;

revoke all on function public.admin_rename_member(uuid, text) from public, anon;
grant execute on function public.admin_rename_member(uuid, text) to authenticated, service_role;

create or replace function public.admin_set_member_role(
  p_user_id uuid,
  p_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_count int;
  v_current_role text;
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  if p_role not in ('member', 'admin') then
    raise exception 'Invalid role: %', p_role;
  end if;

  select role into v_current_role from public.league_members where user_id = p_user_id;
  if v_current_role is null then
    raise exception 'Member not found';
  end if;

  if v_current_role = 'admin' and p_role = 'member' then
    select count(*) into v_admin_count from public.league_members where role = 'admin';
    if v_admin_count <= 1 then
      raise exception 'Cannot demote the last remaining admin';
    end if;
  end if;

  update public.league_members set role = p_role where user_id = p_user_id;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values ((select auth.uid()), 'set_member_role', p_user_id::text, jsonb_build_object('role', p_role, 'previous', v_current_role));
end;
$$;

revoke all on function public.admin_set_member_role(uuid, text) from public, anon;
grant execute on function public.admin_set_member_role(uuid, text) to authenticated, service_role;

create or replace function public.admin_remove_member(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  if p_user_id = (select auth.uid()) then
    raise exception 'Cannot remove your own admin account';
  end if;

  delete from public.league_members where user_id = p_user_id;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values ((select auth.uid()), 'remove_member', p_user_id::text, '{}'::jsonb);
end;
$$;

revoke all on function public.admin_remove_member(uuid) from public, anon;
grant execute on function public.admin_remove_member(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §7  Schedule & lock management RPC (pole + race lock deadlines)
-- ---------------------------------------------------------------------------
create or replace function public.admin_update_race(
  p_round int,
  p_lock_at timestamptz,
  p_sprint boolean,
  p_status text,
  p_pole_lock_at timestamptz default null,
  p_race_lock_at timestamptz default null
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

  if p_status not in ('confirmed', 'tbd', 'postponed', 'cancelled') then
    raise exception 'Invalid race status: %', p_status;
  end if;

  update public.races_2027
  set
    lock_at = p_lock_at,
    pole_lock_at = coalesce(p_pole_lock_at, p_lock_at),
    race_lock_at = coalesce(p_race_lock_at, p_lock_at),
    sprint = p_sprint,
    status = p_status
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
      'sprint', p_sprint,
      'status', p_status
    )
  );
end;
$$;

revoke all on function public.admin_update_race(int, timestamptz, boolean, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_update_race(int, timestamptz, boolean, text, timestamptz, timestamptz) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- §8  Results, scoring, backup JSON & audit log RPCs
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

  perform public.compute_round_scores(p_round, true);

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

create or replace function public.admin_save_round_results(
  p_round int,
  p_pole text default null,
  p_fastest_lap text default null,
  p_top10 text[] default '{}',
  p_dnf_ids text[] default '{}',
  p_sprint_pole text default null,
  p_sprint_top8 text[] default '{}',
  p_finalize boolean default true
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_driver record;
  v_pos int;
  v_sprint_pos int;
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  if not exists (select 1 from public.races_2027 where round = p_round) then
    raise exception 'Round % not found', p_round;
  end if;

  delete from public.results where race_round = p_round;

  for v_driver in select id from public.drivers_2027 loop
    v_pos := array_position(coalesce(p_top10, '{}'::text[]), v_driver.id);
    v_sprint_pos := array_position(coalesce(p_sprint_top8, '{}'::text[]), v_driver.id);

    if v_pos is not null
      or v_sprint_pos is not null
      or v_driver.id = p_pole
      or v_driver.id = p_fastest_lap
      or v_driver.id = p_sprint_pole
      or v_driver.id = any(coalesce(p_dnf_ids, '{}'::text[]))
    then
      insert into public.results (
        race_round, driver_id, position, finished, pole, fastest_lap, sprint_position, sprint_pole
      ) values (
        p_round,
        v_driver.id,
        v_pos,
        not (v_driver.id = any(coalesce(p_dnf_ids, '{}'::text[]))),
        v_driver.id = p_pole,
        v_driver.id = p_fastest_lap,
        v_sprint_pos,
        v_driver.id = p_sprint_pole
      );
    end if;
  end loop;

  perform public.compute_round_scores(p_round, true);

  update public.races_2027
  set
    results_finalized = p_finalize,
    results_finalized_at = case when p_finalize then now() else null end
  where round = p_round;

  insert into public.admin_audit_log (actor_id, action, target, payload)
  values (
    (select auth.uid()),
    'save_round_results',
    'round:' || p_round::text,
    jsonb_build_object(
      'pole', p_pole,
      'fastest_lap', p_fastest_lap,
      'top10_count', coalesce(array_length(p_top10, 1), 0),
      'dnf_count', coalesce(array_length(p_dnf_ids, 1), 0),
      'sprint_pole', p_sprint_pole,
      'sprint_top8_count', coalesce(array_length(p_sprint_top8, 1), 0),
      'finalized', p_finalize
    )
  );
end;
$$;

revoke all on function public.admin_save_round_results(int, text, text, text[], text[], text, text[], boolean) from public, anon;
grant execute on function public.admin_save_round_results(int, text, text, text[], text[], text, text[], boolean) to authenticated, service_role;

create or replace function public.admin_backup_json()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  return jsonb_build_object(
    'exported_at', now(),
    'races_2027', coalesce((select jsonb_agg(r order by r.round) from public.races_2027 r), '[]'::jsonb),
    'profiles', coalesce((select jsonb_agg(p) from public.profiles p), '[]'::jsonb),
    'league_members', coalesce((select jsonb_agg(m) from public.league_members m), '[]'::jsonb),
    'predictions', coalesce((select jsonb_agg(pr) from public.predictions pr), '[]'::jsonb),
    'sprint_predictions', coalesce((select jsonb_agg(sp) from public.sprint_predictions sp), '[]'::jsonb),
    'results', coalesce((select jsonb_agg(res) from public.results res), '[]'::jsonb),
    'scores', coalesce((select jsonb_agg(s) from public.scores s), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.admin_backup_json() from public, anon;
grant execute on function public.admin_backup_json() to authenticated, service_role;

create or replace function public.admin_list_audit_log(p_limit int default 20)
returns table (
  id bigint,
  actor_id uuid,
  action text,
  target text,
  payload jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_league_admin() then
    raise exception 'Forbidden: admin role required';
  end if;

  return query
  select l.id, l.actor_id, l.action, l.target, l.payload, l.created_at
  from public.admin_audit_log l
  order by l.created_at desc
  limit greatest(1, least(coalesce(p_limit, 20), 100));
end;
$$;

revoke all on function public.admin_list_audit_log(int) from public, anon;
grant execute on function public.admin_list_audit_log(int) to authenticated, service_role;
