-- Downforce F1 Fantasy — 2027 Supabase schema (Postgres)
-- Run in the Supabase SQL Editor AFTER creating the project (see docs/SUPABASE.md).
-- Owner account: mohamdy008@gmail.com.
-- This is a fresh schema for the new app, modelled on the website's
-- approach (server-side scoring, DB-enforced locks). It is NOT copied
-- from the website repo — the website's Drizzle schema file was blank
-- and its real schema lives in its own Supabase project.
--
-- Seed data: races_2027 (24 rows) and drivers_2027 (22 rows) come from
-- src/data/season2027.ts. Insert them after creating the tables and
-- verify the counts.

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table if not exists public.drivers_2027 (
  id text primary key,                 -- e.g. 'norris' (app-side slug)
  name text not null,
  team text not null,
  power_unit text not null,
  number int not null,
  status text not null default 'confirmed',  -- 'confirmed' | 'tbd'
  number_note text,                   -- e.g. Camara #50/#51, Antonelli #12/#1
  rookie boolean not null default false
);

create table if not exists public.races_2027 (
  round int primary key,              -- 1..24
  gp text not null,                   -- 'Bahrain Grand Prix'
  circuit text not null,
  country text not null,
  race_date date not null,
  weekend_start date not null,
  weekend_end date not null,
  sprint boolean not null default false,
  status text not null default 'confirmed',
  note text,                          -- e.g. Turkiye homologation, Saturday race
  middle_east_contingency boolean not null default false,
  -- Lock deadline: picks for this race must be in BEFORE this instant.
  -- Set per race from the session schedule once known; until then NULL
  -- means "not yet scheduled". Never rely on the UI countdown alone.
  -- (Runbook: steward sets lock_at before predictions open — see
  -- supabase/migrations/20261204_backend_hardening.sql header.)
  lock_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Users
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Predictions (players write these; the DB lock trigger is the real lock)
-- ---------------------------------------------------------------------------
create table if not exists public.predictions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  race_round int not null references public.races_2027 (round) on delete cascade,
  top10 text[] not null default '{}', -- driver ids, in predicted order (max 10)
  pole_driver_id text references public.drivers_2027 (id),
  fastest_lap_driver_id text references public.drivers_2027 (id),
  dnf_driver_id text references public.drivers_2027 (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, race_round)
);

create table if not exists public.sprint_predictions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  race_round int not null references public.races_2027 (round) on delete cascade,
  top8 text[] not null default '{}',  -- driver ids, in predicted order (max 8)
  pole_driver_id text references public.drivers_2027 (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, race_round)
);

-- Lock guard: reject any insert/update after the race's lock_at.
-- Mirrors the website's predictions_lock_guard approach, re-implemented
-- here for the new schema. If lock_at is NULL, allow writes (race not
-- scheduled yet) — set lock_at before opening predictions for a round.
create or replace function public.predictions_lock_guard()
returns trigger
language plpgsql
as $$
declare
  v_lock timestamptz;
begin
  select lock_at into v_lock from public.races_2027 where round = NEW.race_round;
  if v_lock is not null and now() >= v_lock then
    raise exception 'Predictions are locked for round %', NEW.race_round;
  end if;
  NEW.updated_at := now();
  return NEW;
end;
$$;

drop trigger if exists predictions_lock_guard on public.predictions;
create trigger predictions_lock_guard
  before insert or update on public.predictions
  for each row execute function public.predictions_lock_guard();

drop trigger if exists sprint_predictions_lock_guard on public.sprint_predictions;
create trigger sprint_predictions_lock_guard
  before insert or update on public.sprint_predictions
  for each row execute function public.predictions_lock_guard();

-- ---------------------------------------------------------------------------
-- Results & scores (service role / steward only — never players)
-- ---------------------------------------------------------------------------
create table if not exists public.results (
  race_round int not null references public.races_2027 (round) on delete cascade,
  driver_id text not null references public.drivers_2027 (id),
  position int,                       -- null if DNF / not classified
  finished boolean not null default true,
  pole boolean not null default false,
  fastest_lap boolean not null default false,
  sprint_position int,                -- null if no sprint / not classified
  sprint_pole boolean not null default false,
  primary key (race_round, driver_id)
);

create table if not exists public.scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  race_round int not null references public.races_2027 (round) on delete cascade,
  points int not null default 0,
  breakdown jsonb not null default '{}'::jsonb,
  -- breakdown: { top10, pole, fastestLap, dnf, perfect, sprint: {...},
  --   total, noSubmission?, stewardOverride? } — see docs/SCORING.md
  updated_at timestamptz not null default now(),
  primary key (user_id, race_round)
);

create table if not exists public.reminders (
  user_id uuid not null references public.profiles (id) on delete cascade,
  race_round int not null references public.races_2027 (round) on delete cascade,
  channel text not null default 'app', -- 'app' | 'telegram' (future)
  created_at timestamptz not null default now(),
  primary key (user_id, race_round)
);

-- ---------------------------------------------------------------------------
-- Leaderboard view (season totals)
-- ---------------------------------------------------------------------------
create or replace view public.leaderboard_2027 as
select
  s.user_id,
  p.display_name,
  sum(s.points) as total_points,
  count(*) as rounds_scored
from public.scores s
left join public.profiles p on p.id = s.user_id
group by s.user_id, p.display_name
order by total_points desc;

-- ---------------------------------------------------------------------------
-- Row Level Security — enable on all tables and add policies.
-- NOTE: run the policy block below only after Auth is configured, and
-- review it in the dashboard. The intent:
--  * reference tables (drivers/races): readable by everyone, writable
--    only by service role.
--  * profiles: a user reads/updates only their own row.
--  * predictions/sprint_predictions/reminders: a user reads/writes only
--    their own rows (the lock trigger still applies on top).
--  * results/scores: readable by everyone, writable only by service role.
-- ---------------------------------------------------------------------------
alter table public.drivers_2027 enable row level security;
alter table public.races_2027 enable row level security;
alter table public.profiles enable row level security;
alter table public.predictions enable row level security;
alter table public.sprint_predictions enable row level security;
alter table public.results enable row level security;
alter table public.scores enable row level security;
alter table public.reminders enable row level security;

-- Public read of reference data + results + scores:
create policy "public read drivers" on public.drivers_2027
  for select using (true);
create policy "public read races" on public.races_2027
  for select using (true);
create policy "public read results" on public.results
  for select using (true);
create policy "public read scores" on public.scores
  for select using (true);

-- Own-row access:
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own predictions" on public.predictions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sprint predictions" on public.sprint_predictions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own reminders" on public.reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Writes to drivers/races/results/scores are intentionally NOT granted
-- to authenticated users: only the service role (sync/steward) writes them.

-- Table-level grants: RLS policies alone are not enough — the anon and
-- authenticated roles also need SELECT on the public-read tables, otherwise
-- the API returns 42501 "permission denied for table". Verified 2026-11-28
-- against the live downforce-2027 project: anon read of drivers_2027
-- returned 401/42501 until these grants were applied.
grant select on public.drivers_2027 to anon, authenticated;
grant select on public.races_2027 to anon, authenticated;
grant select on public.results to anon, authenticated;
grant select on public.scores to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.predictions to authenticated;
grant select, insert, update, delete on public.sprint_predictions to authenticated;
grant select, insert, update, delete on public.reminders to authenticated;
