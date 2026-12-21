-- DOWNFORCE backend completion tests (2026-12-21)
-- Run AFTER schema.sql + seed.sql + both migrations, in the Supabase
-- SQL Editor or psql against a test project. Everything runs in one
-- transaction and ROLLS BACK — no test data survives.
-- Covers: scorer stacking (+10 vs +15), -15 partial/missing, sprint
-- 0-9, per-session lock enforcement, RLS isolation + roster read,
-- leaderboard shape. A failed assert raises and aborts the run.

begin;

-- Fixture users (trigger creates profile + public-league membership).
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.invalid'),
  ('33333333-3333-3333-3333-333333333333', 'c@test.invalid'),
  ('44444444-4444-4444-4444-444444444444', 'd@test.invalid');

update public.profiles set display_name = 'Sara'
  where id in ('11111111-1111-1111-1111-111111111111',
               '22222222-2222-2222-2222-222222222222'); -- duplicate names on purpose

do $$
begin
  if (select count(*) from public.league_members
      where user_id in ('11111111-1111-1111-1111-111111111111',
                        '22222222-2222-2222-2222-222222222222',
                        '33333333-3333-3333-3333-333333333333',
                        '44444444-4444-4444-4444-444444444444')) <> 4 then
    raise exception 'FAIL auto-join: expected 4 roster memberships';
  end if;
end $$;

-- Round 1 results: top 10 = first ten seeded drivers in order,
-- pole + fastest lap = norris, DNF = colapinto (not classified;
-- bottas/alonso/stroll are DNF-ineligible teams),
-- sprint top 8 = first eight in order, sprint pole = norris.
insert into public.results (race_round, driver_id, position, finished, pole, fastest_lap, sprint_position, sprint_pole) values
  (1, 'norris',     1, true,  true,  true,  1, true),
  (1, 'piastri',    2, true,  false, false, 2, false),
  (1, 'leclerc',    3, true,  false, false, 3, false),
  (1, 'hamilton',   4, true,  false, false, 4, false),
  (1, 'verstappen', 5, true,  false, false, 5, false),
  (1, 'hadjar',     6, true,  false, false, 6, false),
  (1, 'russell',    7, true,  false, false, 7, false),
  (1, 'antonelli',  8, true,  false, false, 8, false),
  (1, 'alonso',     9, true,  false, false, null, false),
  (1, 'stroll',    10, true,  false, false, null, false),
  (1, 'colapinto', null, false, false, false, null, false),
  (1, 'bearman',   12, true,  false, false, null, false),
  (1, 'camara',    13, true,  false, false, null, false),
  (1, 'lawson',    14, true,  false, false, null, false),
  (1, 'lindblad',  15, true,  false, false, null, false),
  (1, 'albon',     16, true,  false, false, null, false),
  (1, 'sainz',     17, true,  false, false, null, false),
  (1, 'hulkenberg',18, true,  false, false, null, false),
  (1, 'bortoleto', 19, true,  false, false, null, false),
  (1, 'perez',     20, true,  false, false, null, false),
  (1, 'bottas',    11, true,  false, false, null, false)
on conflict (race_round, driver_id) do update
  set position = excluded.position, finished = excluded.finished,
      pole = excluded.pole, fastest_lap = excluded.fastest_lap,
      sprint_position = excluded.sprint_position,
      sprint_pole = excluded.sprint_pole;

-- A: perfect everything (GP 52 + sprint 9 = 61).
insert into public.predictions (user_id, race_round, top10, pole_driver_id, fastest_lap_driver_id, dnf_driver_id) values
  ('11111111-1111-1111-1111-111111111111', 1,
   array['norris','piastri','leclerc','hamilton','verstappen','hadjar','russell','antonelli','alonso','stroll'],
   'norris', 'norris', 'colapinto');
insert into public.sprint_predictions (user_id, race_round, top8, pole_driver_id) values
  ('11111111-1111-1111-1111-111111111111', 1,
   array['norris','piastri','leclerc','hamilton','verstappen','hadjar','russell','antonelli'],
   'norris');

-- B: perfect Top 10, all bonuses wrong, sprint all wrong (30 + 10 = 40).
insert into public.predictions (user_id, race_round, top10, pole_driver_id, fastest_lap_driver_id, dnf_driver_id) values
  ('22222222-2222-2222-2222-222222222222', 1,
   array['norris','piastri','leclerc','hamilton','verstappen','hadjar','russell','antonelli','alonso','stroll'],
   'leclerc', 'leclerc', 'bearman');
insert into public.sprint_predictions (user_id, race_round, top8, pole_driver_id) values
  ('22222222-2222-2222-2222-222222222222', 1,
   array['antonelli','russell','hadjar','verstappen','hamilton','leclerc','piastri','norris'],
   'leclerc');

-- C: partial submission — correct pole only (3 - 15 = -12).
insert into public.predictions (user_id, race_round, top10, pole_driver_id) values
  ('33333333-3333-3333-3333-333333333333', 1, '{}', 'norris');

-- D: member, no picks at all (-15).

select public.compute_round_scores(1);
update public.races_2027 set results_finalized = true, results_finalized_at = now() where round = 1;

do $$
declare
  v_a int; v_b int; v_c int; v_d int;
  v_breakdown jsonb;
begin
  select points, breakdown into v_a, v_breakdown from public.scores
    where user_id = '11111111-1111-1111-1111-111111111111' and race_round = 1;
  select points into v_b from public.scores
    where user_id = '22222222-2222-2222-2222-222222222222' and race_round = 1;
  select points into v_c from public.scores
    where user_id = '33333333-3333-3333-3333-333333333333' and race_round = 1;
  select points into v_d from public.scores
    where user_id = '44444444-4444-4444-4444-444444444444' and race_round = 1;

  if v_a <> 61 then raise exception 'FAIL perfect weekend: expected 61, got %', v_a; end if;
  if (v_breakdown ->> 'perfect')::int <> 15 then
    raise exception 'FAIL stacking: perfect bonus must be 15 (replaces 10), got %', v_breakdown ->> 'perfect';
  end if;
  if (v_breakdown -> 'sprint' ->> 'total')::int <> 9 then
    raise exception 'FAIL sprint max: expected 9, got %', v_breakdown -> 'sprint' ->> 'total';
  end if;
  if v_b <> 40 then raise exception 'FAIL perfect top10 alone: expected 40, got %', v_b; end if;
  if v_c <> -12 then raise exception 'FAIL partial -15: expected -12, got %', v_c; end if;
  if v_d <> -15 then raise exception 'FAIL missing -15: expected -15, got %', v_d; end if;
end $$;

-- Leaderboard shape: A ranked 1 with 61, rounds[1] = 61, 24 slots.
do $$
declare v_row record;
begin
  select * into v_row from public.leaderboard_2027
    where user_id = '11111111-1111-1111-1111-111111111111';
  if v_row.rank <> 1 or v_row.points <> 61 or v_row.exact_top10 <> 10
     or v_row.poles <> 1 or v_row.rounds_played <> 1
     or cardinality(v_row.rounds) <> 24 or v_row.rounds[1] <> 61
     or v_row.rounds[2] is not null then
    raise exception 'FAIL leaderboard row: %', v_row;
  end if;
end $$;

-- Per-session locks: race lock passed, pole lock still open.
update public.races_2027
  set race_lock_at = now() - interval '1 hour',
      pole_lock_at = now() + interval '1 hour'
  where round = 1;

do $$
begin
  begin
    update public.predictions set top10 = array['piastri']
      where user_id = '11111111-1111-1111-1111-111111111111' and race_round = 1;
    raise exception 'FAIL lock: top10 edit after race_lock_at was allowed';
  exception when others then
    if sqlerrm like 'FAIL lock%' then raise; end if;
  end;

  -- Pole edit before pole_lock_at still works.
  update public.predictions set pole_driver_id = 'piastri'
    where user_id = '11111111-1111-1111-1111-111111111111' and race_round = 1;
end $$;

update public.races_2027 set pole_lock_at = now() - interval '1 hour' where round = 1;

do $$
begin
  begin
    update public.predictions set pole_driver_id = 'norris'
      where user_id = '11111111-1111-1111-1111-111111111111' and race_round = 1;
    raise exception 'FAIL lock: pole edit after pole_lock_at was allowed';
  exception when others then
    if sqlerrm like 'FAIL lock%' then raise; end if;
  end;
end $$;

-- RLS isolation + roster read, as user A.
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

do $$
declare v_count int;
begin
  select count(*) into v_count from public.predictions;
  if v_count <> 1 then
    raise exception 'FAIL RLS: user A sees % prediction rows, expected only own (1)', v_count;
  end if;

  select count(*) into v_count from public.profiles
    where id in ('11111111-1111-1111-1111-111111111111',
                 '22222222-2222-2222-2222-222222222222');
  if v_count <> 2 then
    raise exception 'FAIL RLS roster: co-member profile not readable (count %)', v_count;
  end if;

  update public.profiles set display_name = 'Hacked'
    where id = '22222222-2222-2222-2222-222222222222';
  get diagnostics v_count = row_count;
  if v_count <> 0 then
    raise exception 'FAIL RLS: user A updated user B profile';
  end if;
end $$;

reset role;

-- Completeness guard: official scoring refuses an incomplete field.
-- (Runs inside the same transaction; the round-2 rows roll back too.)
insert into public.results (race_round, driver_id, position, finished, pole, fastest_lap)
values (2, 'norris', 1, true, true, true)
on conflict (race_round, driver_id) do nothing;

do $$
begin
  begin
    perform public.compute_round_scores(2, false);
    raise exception 'FAIL completeness: official scoring accepted 1 result row';
  exception when others then
    if sqlerrm like 'FAIL completeness%' then raise; end if;
  end;
end $$;

select 'backend_completion tests: ALL PASSED' as result;

rollback;
