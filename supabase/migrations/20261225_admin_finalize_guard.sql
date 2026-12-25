-- DOWNFORCE 2027 — Admin finalize completeness guard (idempotent)
-- Ensures BOTH admin_recalculate_round and admin_save_round_results pass
-- `not p_finalize` to compute_round_scores so finalizing official results
-- always enforces the full completeness guard (20 classified/listed drivers,
-- 1 pole, 1 fastest lap, no duplicate positions).
-- Provisional recalculations (p_finalize = false) remain allowed.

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
  values (
    (select auth.uid()),
    'recalculate_round',
    'round:' || p_round::text,
    jsonb_build_object('finalized', p_finalize)
  );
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

  perform public.compute_round_scores(p_round, not p_finalize);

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
