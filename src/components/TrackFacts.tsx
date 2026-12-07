// Info row under a track outline (Wave 5 track redesign, 2026-12-05):
// turns · race laps · length. Race laps show as TBD — the 2027
// standard GP distance is 290 km (FIA 2027 Sporting Regs
// Art. B2.5.2), so the familiar 305 km-era lap counts are wrong for
// 2027 and the official per-race 2027 counts are not published yet
// (user decision 2026-12-04 23:20). Never show a 305 km-era or
// provisional count as confirmed here.

import type { TrackData } from '../data/tracks2027'

export function TrackFacts({ data }: { data: TrackData }) {
  return (
    <>
      <p className="micro-label mt-3">
        {data.turns} turns · Race laps TBD · {data.lengthKm.toFixed(3)} km
      </p>
      <p className="mt-1 text-xs2 text-muted">
        Race laps TBD — the FIA publishes official 2027 counts under the 290 km race distance.
      </p>
      <p className="mt-1 text-xs2 text-muted">Start/finish: {data.startStraight}</p>
    </>
  )
}
