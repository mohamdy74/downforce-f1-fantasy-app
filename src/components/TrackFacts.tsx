// Info row under a track outline: turns · race laps · length, plus
// race distance. Laps are computed from the official circuit length
// under the 2027 distance rule (290 km, Monaco 260 km; sprint
// 100 km) — official per-race counts were still blank on
// formula1.com when checked 2026-12-24.

import { raceLaps, sprintLaps, type TrackData } from '../data/tracks2027'

export function TrackFacts({ data, circuit, sprint }: { data: TrackData; circuit: string; sprint?: boolean }) {
  const laps = raceLaps(circuit, data)
  const distanceKm = laps * data.lengthKm
  return (
    <>
      <p className="micro-label mt-3">
        {data.turns} turns · {laps} race laps · {data.lengthKm.toFixed(3)} km
      </p>
      <p className="mt-1 text-xs2 text-muted">
        Race distance {distanceKm.toFixed(3)} km ({circuit === 'Monaco' ? '260' : '290'} km rule)
        {sprint ? ` · Sprint ${sprintLaps(data)} laps` : ''}
      </p>
      <p className="mt-1 text-xs2 text-muted">Start/finish: {data.startStraight}</p>
    </>
  )
}
