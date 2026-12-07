// Seed drift check (Dec 7 P2-13): supabase/seed.sql is HAND-WRITTEN,
// not generated — its header used to claim otherwise. This script
// counts the drivers/races in the seed against src/data/season2027.ts
// and fails on any mismatch, so the two sources can't drift silently
// again. Run: npm run check:seed. (A count match does not prove
// field-level equality — the Dec 4 drift check found a drifted
// number_note with matching counts; field diffs still need a
// human read of the migration's DRIFT NOTE.)
/* global console, process */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const ts = readFileSync(join(root, 'src/data/season2027.ts'), 'utf8')
const seed = readFileSync(join(root, 'supabase/seed.sql'), 'utf8')

function countBlock(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker)
  const end = src.indexOf(endMarker, start)
  if (start === -1 || end === -1) return -1
  return src.slice(start, end)
}

function fail(msg) {
  console.error(`check:seed FAILED — ${msg}`)
  process.exit(1)
}

// TS side: driver objects start with `{ id: '...'` inside
// DRIVERS_2027; race objects start with `{ round: N` inside RACES_2027.
const tsDrivers = countBlock(ts, 'export const DRIVERS_2027', 'export const TEAMS_2027')
const tsRaces = countBlock(ts, 'export const RACES_2027', 'export const DRIVERS_2027')
const tsDriverCount = (tsDrivers.match(/\{ id: '/g) ?? []).length
const tsRaceCount = (tsRaces.match(/\{ round: /g) ?? []).length
const tsSprintCount = (tsRaces.match(/sprint: true/g) ?? []).length

// Seed side: value rows start with `  ('` for drivers and `  (N,`
// for races, between the INSERT and the ON CONFLICT.
const seedDrivers = countBlock(seed, 'insert into public.drivers_2027', 'on conflict (id)')
const seedRaces = countBlock(seed, 'insert into public.races_2027', 'on conflict (round)')
const seedDriverCount = (seedDrivers.match(/^ {2}\('/gm) ?? []).length
const seedRaceCount = (seedRaces.match(/^ {2}\(\d+,/gm) ?? []).length
const seedSprintCount = (seedRaces.match(/, true, 'confirmed'/g) ?? []).length

console.log(`drivers: TS ${tsDriverCount} / seed ${seedDriverCount}`)
console.log(`races:   TS ${tsRaceCount} / seed ${seedRaceCount}`)
console.log(`sprints: TS ${tsSprintCount} / seed ${seedSprintCount}`)
if (tsDriverCount === 0 || tsRaceCount === 0 || seedDriverCount === 0 || seedRaceCount === 0) {
  fail('a count came back zero — the file markers probably moved; update this script')
}
if (tsDriverCount !== seedDriverCount) fail(`driver count mismatch (TS ${tsDriverCount} vs seed ${seedDriverCount})`)
if (tsRaceCount !== seedRaceCount) fail(`race count mismatch (TS ${tsRaceCount} vs seed ${seedRaceCount})`)
if (tsSprintCount !== seedSprintCount) fail(`sprint count mismatch (TS ${tsSprintCount} vs seed ${seedSprintCount})`)
console.log('check:seed OK')
