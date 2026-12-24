-- Downforce 2027 — official session times + per-session locks.
-- FIA/F1 published the 2027 session start times on 2026-12-09
-- (formula1.com per-round pages). Lock rule (Rules screen): each
-- pick group closes when its session starts — pole at qualifying,
-- Top 10 + bonuses at the race, sprint pole at sprint qualifying,
-- sprint Top 8 at the sprint. All timestamps UTC. Sprint locks are
-- NULL on standard weekends. Legacy lock_at stays NULL (the guard
-- coalesces per-session columns first). Idempotent: plain UPDATEs.
-- Source table: session-times-2027.md (repo root).

update public.races_2027 set pole_lock_at = '2027-03-13T16:00:00Z', race_lock_at = '2027-03-14T15:00:00Z', sprint_pole_lock_at = '2027-03-12T15:30:00Z', sprint_lock_at = '2027-03-13T12:00:00Z' where round = 1;
update public.races_2027 set pole_lock_at = '2027-03-20T17:00:00Z', race_lock_at = '2027-03-21T18:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 2;
update public.races_2027 set pole_lock_at = '2027-04-03T05:00:00Z', race_lock_at = '2027-04-04T05:00:00Z', sprint_pole_lock_at = '2027-04-02T05:30:00Z', sprint_lock_at = '2027-04-03T01:00:00Z' where round = 3;
update public.races_2027 set pole_lock_at = '2027-04-10T06:00:00Z', race_lock_at = '2027-04-11T06:00:00Z', sprint_pole_lock_at = '2027-04-09T06:30:00Z', sprint_lock_at = '2027-04-10T02:00:00Z' where round = 4;
update public.races_2027 set pole_lock_at = '2027-04-17T08:00:00Z', race_lock_at = '2027-04-18T07:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 5;
update public.races_2027 set pole_lock_at = '2027-05-01T20:00:00Z', race_lock_at = '2027-05-02T20:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 6;
update public.races_2027 set pole_lock_at = '2027-05-22T20:00:00Z', race_lock_at = '2027-05-23T19:00:00Z', sprint_pole_lock_at = '2027-05-21T20:30:00Z', sprint_lock_at = '2027-05-22T16:00:00Z' where round = 7;
update public.races_2027 set pole_lock_at = '2027-06-05T14:00:00Z', race_lock_at = '2027-06-06T13:00:00Z', sprint_pole_lock_at = '2027-06-04T14:30:00Z', sprint_lock_at = '2027-06-05T10:00:00Z' where round = 8;
update public.races_2027 set pole_lock_at = '2027-06-19T15:00:00Z', race_lock_at = '2027-06-20T14:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 9;
update public.races_2027 set pole_lock_at = '2027-07-03T15:00:00Z', race_lock_at = '2027-07-04T14:00:00Z', sprint_pole_lock_at = '2027-07-02T15:30:00Z', sprint_lock_at = '2027-07-03T11:00:00Z' where round = 10;
update public.races_2027 set pole_lock_at = '2027-07-10T14:00:00Z', race_lock_at = '2027-07-11T13:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 11;
update public.races_2027 set pole_lock_at = '2027-07-24T14:00:00Z', race_lock_at = '2027-07-25T13:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 12;
update public.races_2027 set pole_lock_at = '2027-07-31T14:00:00Z', race_lock_at = '2027-08-01T13:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 13;
update public.races_2027 set pole_lock_at = '2027-09-04T14:00:00Z', race_lock_at = '2027-09-05T13:00:00Z', sprint_pole_lock_at = '2027-09-03T14:30:00Z', sprint_lock_at = '2027-09-04T10:00:00Z' where round = 14;
update public.races_2027 set pole_lock_at = '2027-09-11T14:00:00Z', race_lock_at = '2027-09-12T13:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 15;
update public.races_2027 set pole_lock_at = '2027-09-25T12:00:00Z', race_lock_at = '2027-09-26T11:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 16;
update public.races_2027 set pole_lock_at = '2027-10-02T13:00:00Z', race_lock_at = '2027-10-03T12:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 17;
update public.races_2027 set pole_lock_at = '2027-10-09T13:00:00Z', race_lock_at = '2027-10-10T12:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 18;
update public.races_2027 set pole_lock_at = '2027-10-23T21:00:00Z', race_lock_at = '2027-10-24T20:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 19;
update public.races_2027 set pole_lock_at = '2027-10-30T21:00:00Z', race_lock_at = '2027-10-31T20:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 20;
update public.races_2027 set pole_lock_at = '2027-11-06T18:00:00Z', race_lock_at = '2027-11-07T17:00:00Z', sprint_pole_lock_at = '2027-11-05T18:30:00Z', sprint_lock_at = '2027-11-06T14:00:00Z' where round = 21;
update public.races_2027 set pole_lock_at = '2027-11-20T04:00:00Z', race_lock_at = '2027-11-21T04:00:00Z', sprint_pole_lock_at = null, sprint_lock_at = null where round = 22;
update public.races_2027 set pole_lock_at = '2027-12-04T18:00:00Z', race_lock_at = '2027-12-05T16:00:00Z', sprint_pole_lock_at = '2027-12-03T17:30:00Z', sprint_lock_at = '2027-12-04T14:00:00Z' where round = 23;
update public.races_2027 set pole_lock_at = '2027-12-11T14:00:00Z', race_lock_at = '2027-12-12T13:00:00Z', sprint_pole_lock_at = '2027-12-10T13:30:00Z', sprint_lock_at = '2027-12-11T10:00:00Z' where round = 24;

comment on column public.races_2027.pole_lock_at is
  'GP pole pick deadline = qualifying start (UTC, official 2027 times).';
comment on column public.races_2027.race_lock_at is
  'Top 10 + bonuses deadline = race start (UTC, official 2027 times).';
comment on column public.races_2027.sprint_pole_lock_at is
  'Sprint pole deadline = sprint qualifying start (UTC); NULL on standard weekends.';
comment on column public.races_2027.sprint_lock_at is
  'Sprint Top 8 deadline = sprint start (UTC); NULL on standard weekends.';

-- Verify: 24 race locks, 10 sprint lock pairs, none in the past.
select count(*) filter (where race_lock_at is not null) as race_locks,
       count(*) filter (where sprint_lock_at is not null) as sprint_locks,
       count(*) filter (where pole_lock_at is null) as missing_pole_locks
from public.races_2027;
