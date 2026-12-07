-- Downforce 2027 seed — HAND-WRITTEN from src/data/season2027.ts (28 Nov 2026).
-- NOT generated: keep the two in sync by hand, and run `npm run check:seed`
-- (scripts/check-seed.mjs) after any driver/race edit — it fails on a count drift.
-- Run in Supabase SQL Editor AFTER schema.sql + GRANT fix. Idempotent: ON CONFLICT DO NOTHING.
-- Counts: 24 races, 22 drivers. Verify with the SELECTs at the end.

insert into public.drivers_2027 (id, name, team, power_unit, number, status, number_note, rookie) values
  ('norris', 'Lando Norris', 'McLaren', 'Mercedes', 4, 'confirmed', null, false),
  ('piastri', 'Oscar Piastri', 'McLaren', 'Mercedes', 81, 'confirmed', null, false),
  ('leclerc', 'Charles Leclerc', 'Ferrari', 'Ferrari', 16, 'confirmed', null, false),
  ('hamilton', 'Lewis Hamilton', 'Ferrari', 'Ferrari', 44, 'confirmed', null, false),
  ('verstappen', 'Max Verstappen', 'Red Bull', 'Red Bull Ford', 3, 'confirmed', null, false),
  ('hadjar', 'Isack Hadjar', 'Red Bull', 'Red Bull Ford', 6, 'confirmed', null, false),
  ('russell', 'George Russell', 'Mercedes', 'Mercedes', 63, 'confirmed', null, false),
  ('antonelli', 'Kimi Antonelli', 'Mercedes', 'Mercedes', 12, 'confirmed', '#12 vs #1 TBD — pending 2026 title outcome', false),
  ('alonso', 'Fernando Alonso', 'Aston Martin', 'Honda', 14, 'confirmed', null, false),
  ('stroll', 'Lance Stroll', 'Aston Martin', 'Honda', 18, 'confirmed', null, false),
  ('gasly', 'Pierre Gasly', 'Alpine', 'Mercedes', 10, 'confirmed', null, false),
  ('colapinto', 'Franco Colapinto', 'Alpine', 'Mercedes', 43, 'confirmed', null, false),
  ('bearman', 'Oliver Bearman', 'Haas', 'Ferrari', 87, 'confirmed', null, false),
  ('camara', 'Rafael Câmara', 'Haas', 'Ferrari', 50, 'confirmed', '#50 per driver announcement; some databases list #51 — verify vs FIA entry list', true),
  ('lawson', 'Liam Lawson', 'Racing Bulls', 'Red Bull Ford', 30, 'confirmed', null, false),
  ('lindblad', 'Arvid Lindblad', 'Racing Bulls', 'Red Bull Ford', 41, 'confirmed', null, false),
  ('albon', 'Alex Albon', 'Williams', 'Mercedes', 23, 'confirmed', null, false),
  ('sainz', 'Carlos Sainz', 'Williams', 'Mercedes', 55, 'confirmed', null, false),
  ('hulkenberg', 'Nico Hülkenberg', 'Audi', 'Audi', 27, 'confirmed', null, false),
  ('bortoleto', 'Gabriel Bortoleto', 'Audi', 'Audi', 5, 'confirmed', null, false),
  ('perez', 'Sergio Pérez', 'Cadillac', 'Ferrari', 11, 'confirmed', null, false),
  ('bottas', 'Valtteri Bottas', 'Cadillac', 'Ferrari', 77, 'confirmed', null, false)
on conflict (id) do nothing;

insert into public.races_2027 (round, gp, circuit, country, race_date, weekend_start, weekend_end, sprint, status, note, middle_east_contingency) values
  (1, 'Bahrain Grand Prix', 'Sakhir', 'Bahrain', '2027-03-14', '2027-03-12', '2027-03-14', true, 'confirmed', null, true),
  (2, 'Saudi Arabian Grand Prix', 'Jeddah', 'Saudi Arabia', '2027-03-21', '2027-03-19', '2027-03-21', false, 'confirmed', null, true),
  (3, 'Australian Grand Prix', 'Melbourne', 'Australia', '2027-04-04', '2027-04-02', '2027-04-04', true, 'confirmed', null, false),
  (4, 'Japanese Grand Prix', 'Suzuka', 'Japan', '2027-04-11', '2027-04-09', '2027-04-11', true, 'confirmed', null, false),
  (5, 'Chinese Grand Prix', 'Shanghai', 'China', '2027-04-18', '2027-04-16', '2027-04-18', false, 'confirmed', null, false),
  (6, 'Miami Grand Prix', 'Miami', 'USA', '2027-05-02', '2027-04-30', '2027-05-02', false, 'confirmed', null, false),
  (7, 'Canadian Grand Prix', 'Montréal', 'Canada', '2027-05-23', '2027-05-21', '2027-05-23', true, 'confirmed', null, false),
  (8, 'Monaco Grand Prix', 'Monaco', 'Monaco', '2027-06-06', '2027-06-04', '2027-06-06', true, 'confirmed', null, false),
  (9, 'Portuguese Grand Prix', 'Portimão', 'Portugal', '2027-06-20', '2027-06-18', '2027-06-20', false, 'confirmed', null, false),
  (10, 'British Grand Prix', 'Silverstone', 'United Kingdom', '2027-07-04', '2027-07-02', '2027-07-04', true, 'confirmed', null, false),
  (11, 'Austrian Grand Prix', 'Spielberg', 'Austria', '2027-07-11', '2027-07-09', '2027-07-11', false, 'confirmed', null, false),
  (12, 'Belgian Grand Prix', 'Spa-Francorchamps', 'Belgium', '2027-07-25', '2027-07-23', '2027-07-25', false, 'confirmed', null, false),
  (13, 'Hungarian Grand Prix', 'Budapest', 'Hungary', '2027-08-01', '2027-07-30', '2027-08-01', false, 'confirmed', null, false),
  (14, 'Italian Grand Prix', 'Monza', 'Italy', '2027-09-05', '2027-09-03', '2027-09-05', true, 'confirmed', null, false),
  (15, 'Spanish Grand Prix', 'Madrid', 'Spain', '2027-09-12', '2027-09-10', '2027-09-12', false, 'confirmed', null, false),
  (16, 'Azerbaijan Grand Prix', 'Baku', 'Azerbaijan', '2027-09-26', '2027-09-24', '2027-09-26', false, 'confirmed', null, false),
  (17, 'Turkish Grand Prix', 'Istanbul', 'Türkiye', '2027-10-03', '2027-10-01', '2027-10-03', false, 'confirmed', 'Subject to FIA circuit homologation', false),
  (18, 'Singapore Grand Prix', 'Singapore', 'Singapore', '2027-10-10', '2027-10-08', '2027-10-10', false, 'confirmed', null, false),
  (19, 'United States Grand Prix', 'Austin', 'USA', '2027-10-24', '2027-10-22', '2027-10-24', false, 'confirmed', null, false),
  (20, 'Mexico City Grand Prix', 'Mexico City', 'Mexico', '2027-10-31', '2027-10-29', '2027-10-31', false, 'confirmed', null, false),
  (21, 'São Paulo Grand Prix', 'São Paulo', 'Brazil', '2027-11-07', '2027-11-05', '2027-11-07', true, 'confirmed', null, false),
  (22, 'Las Vegas Grand Prix', 'Las Vegas', 'USA', '2027-11-20', '2027-11-18', '2027-11-20', false, 'confirmed', null, false),
  (23, 'Qatar Grand Prix', 'Lusail', 'Qatar', '2027-12-05', '2027-12-03', '2027-12-05', true, 'confirmed', null, true),
  (24, 'Abu Dhabi Grand Prix', 'Yas Marina', 'United Arab Emirates', '2027-12-12', '2027-12-10', '2027-12-12', true, 'confirmed', null, true)
on conflict (round) do nothing;

select count(*) as drivers_count from public.drivers_2027;
select count(*) as races_count from public.races_2027;
select count(*) as sprint_count from public.races_2027 where sprint = true;
