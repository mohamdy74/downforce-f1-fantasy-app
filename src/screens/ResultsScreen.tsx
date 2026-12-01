// Results — its first real state is empty: no 2027 results exist yet.
// No demo results are shown and the mockup's 2026 results were not
// copied. Reached from the Weekend detail of a completed round and from
// Home. Once racing starts, the Top 3 and fantasy points per round
// appear here.

import { RACES_2027 } from '../data/season2027'
import { fmtDate } from '../lib/utils'
import { ScreenTitle } from '../components/ScreenTitle'
import { Notice, SquareBullet } from '../components/ui'

export function ResultsScreen() {
  return (
    <div className="space-y-4">
      <ScreenTitle>Results</ScreenTitle>
      <Notice>No 2027 results yet — the season starts {fmtDate(RACES_2027[0]!.date)}. After each race, the Top 3 and your fantasy points will appear here.</Notice>
      <section className="carbon-panel p-4">
        <h3 className="text-base">What you&apos;ll see here</h3>
        <div className="my-3 border-t border-line" aria-hidden="true" />
        <ul className="space-y-3 text-[15px] leading-relaxed text-ink">
          <li className="flex gap-2"><SquareBullet /><span>Top 3 finishers for every Grand Prix, with pole and fastest lap.</span></li>
          <li className="flex gap-2"><SquareBullet /><span>Your fantasy points earned for that round.</span></li>
          <li className="flex gap-2"><SquareBullet /><span>Results come from the official F1 feed once racing starts.</span></li>
        </ul>
      </section>
    </div>
  )
}
