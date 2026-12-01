import { renderToStaticMarkup } from 'react-dom/server'
import { TrackOutline, DETAIL_STROKE } from '../src/components/TrackOutline'
import { RACES_2027 } from '../src/data/season2027'
import { TRACK_DATA } from '../src/data/tracks2027'
import { writeFileSync } from 'node:fs'

const DISPLAY: Record<string, string> = { Portimao: 'Portimão', 'Sao Paulo': 'São Paulo' }
const KEY: Record<string, string> = { Portimao: 'Portimão', 'Sao Paulo': 'São Paulo' }

const cards = RACES_2027.map((r) => {
  const key = KEY[r.circuit] ?? r.circuit
  const svg = renderToStaticMarkup(
    <TrackOutline circuit={key} showStart showTurns turns={TRACK_DATA[r.circuit]?.turns ?? 0} strokeWidth={DETAIL_STROKE[key] ?? 2.4} className="map" />
  )
  return { round: r.round, gp: r.gp, circuit: DISPLAY[r.circuit] ?? r.circuit, country: r.country, turns: TRACK_DATA[r.circuit]?.turns ?? 0, svg }
})

writeFileSync('./.poster-tmp/cards.json', JSON.stringify(cards, null, 1))
console.log(cards.length, 'cards')
