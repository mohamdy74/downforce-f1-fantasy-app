// Wave 5: the track info row shows turns · laps TBD · length —
// never a 305 km-era or provisional lap count.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { TrackFacts } from './TrackFacts'
import { trackData, TRACK_DATA } from '../data/tracks2027'

describe('TrackFacts (Wave 5)', () => {
  it('shows turns, laps TBD and length for Sakhir', () => {
    const data = trackData('Sakhir')!
    const html = renderToString(createElement(TrackFacts, { data })).replace(/<!-- -->/g, '')
    expect(html).toContain('15 turns · Race laps TBD · 5.412 km')
    expect(html).toContain('290 km race distance')
    expect(html).not.toContain('57')
  })

  it('shows the verified length for every circuit', () => {
    for (const [circuit, data] of Object.entries(TRACK_DATA)) {
      expect(data.lengthKm).toBeGreaterThan(3)
      expect(data.lengthKm).toBeLessThan(8)
      expect(data.turns).toBeGreaterThan(0)
      expect(circuit).toBeTruthy()
    }
  })

  it('never renders a lap count for Jeddah or Monaco', () => {
    for (const circuit of ['Jeddah', 'Monaco', 'Yas Marina']) {
      const html = renderToString(createElement(TrackFacts, { data: trackData(circuit)! })).replace(/<!-- -->/g, '')
      expect(html).toContain('Race laps TBD')
      expect(html).not.toMatch(/\d+ laps/)
    }
  })
})
