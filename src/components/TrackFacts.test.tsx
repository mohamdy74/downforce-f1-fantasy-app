// Laps computed from official circuit lengths under the 2027
// distance rule: GP fewest laps > 290 km (Monaco 260), sprint > 100.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { TrackFacts } from './TrackFacts'
import { raceLaps, sprintLaps, trackData, TRACK_DATA } from '../data/tracks2027'
import { RACES_2027 } from '../data/season2027'

const EXPECTED_RACE_LAPS: Record<string, number> = {
  Sakhir: 54, Jeddah: 47, Melbourne: 55, Suzuka: 50, Shanghai: 54,
  Miami: 54, Montréal: 67, Monaco: 78, Portimão: 63, Silverstone: 50,
  Spielberg: 68, 'Spa-Francorchamps': 42, Budapest: 67, Monza: 51,
  Madrid: 54, Baku: 49, Istanbul: 55, Singapore: 59, Austin: 53,
  'Mexico City': 68, 'São Paulo': 68, 'Las Vegas': 47, Lusail: 54,
  'Yas Marina': 55,
}

describe('TrackFacts laps (2027 distance rule)', () => {
  it('shows turns, computed laps, length and distance for Sakhir', () => {
    const html = renderToString(
      createElement(TrackFacts, { data: trackData('Sakhir')!, circuit: 'Sakhir', sprint: true }),
    ).replace(/<!-- -->/g, '')
    expect(html).toContain('15 turns · 54 race laps · 5.412 km')
    expect(html).toContain('Race distance 292.248 km (290 km rule)')
    expect(html).toContain('Sprint 19 laps')
  })

  it('computes the expected race laps for all 24 circuits', () => {
    expect(Object.keys(EXPECTED_RACE_LAPS)).toHaveLength(24)
    for (const [circuit, laps] of Object.entries(EXPECTED_RACE_LAPS)) {
      expect(raceLaps(circuit, trackData(circuit)!), circuit).toBe(laps)
    }
  })

  it('every race distance exceeds its base and one lap less would not', () => {
    for (const race of RACES_2027) {
      const data = trackData(race.circuit)!
      const base = race.circuit === 'Monaco' ? 260 : 290
      const laps = raceLaps(race.circuit, data)
      expect(laps * data.lengthKm).toBeGreaterThan(base)
      expect((laps - 1) * data.lengthKm).toBeLessThanOrEqual(base)
      if (race.sprint) {
        const s = sprintLaps(data)
        expect(s * data.lengthKm).toBeGreaterThan(100)
        expect((s - 1) * data.lengthKm).toBeLessThanOrEqual(100)
      }
    }
  })

  it('shows Monaco under the 260 km rule', () => {
    const html = renderToString(
      createElement(TrackFacts, { data: trackData('Monaco')!, circuit: 'Monaco', sprint: true }),
    ).replace(/<!-- -->/g, '')
    expect(html).toContain('78 race laps')
    expect(html).toContain('260.286 km (260 km rule)')
    expect(html).toContain('Sprint 30 laps')
  })

  it('keeps verified lengths sane for every circuit', () => {
    for (const [circuit, data] of Object.entries(TRACK_DATA)) {
      expect(data.lengthKm).toBeGreaterThan(3)
      expect(data.lengthKm).toBeLessThan(8)
      expect(data.turns).toBeGreaterThan(0)
      expect(circuit).toBeTruthy()
    }
    expect(trackData('Jeddah')!.lengthKm).toBe(6.175)
  })
})
