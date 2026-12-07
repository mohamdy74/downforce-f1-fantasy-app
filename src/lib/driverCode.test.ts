// driverCode — the full 22-driver mapping is pinned here, so a
// derivation change (or a surname collision) fails loudly.
import { describe, expect, it } from 'vitest'
import { DRIVERS_2027 } from '../data/season2027'
import { driverCode } from './driverCode'

describe('driverCode', () => {
  it('maps every 2027 driver to a distinct 3-letter code', () => {
    const expected: Record<string, string> = {
      norris: 'NOR',
      piastri: 'PIA',
      leclerc: 'LEC',
      hamilton: 'HAM',
      verstappen: 'VER',
      hadjar: 'HAD',
      russell: 'RUS',
      antonelli: 'ANT',
      alonso: 'ALO',
      stroll: 'STR',
      gasly: 'GAS',
      colapinto: 'COL',
      bearman: 'BEA',
      camara: 'CAM',
      lawson: 'LAW',
      lindblad: 'LIN',
      albon: 'ALB',
      sainz: 'SAI',
      hulkenberg: 'HUL',
      bortoleto: 'BOR',
      perez: 'PER',
      bottas: 'BOT',
    }
    expect(DRIVERS_2027).toHaveLength(22)
    const codes = DRIVERS_2027.map((d) => driverCode(d))
    expect(new Set(codes).size).toBe(22)
    for (const d of DRIVERS_2027) {
      expect(driverCode(d)).toBe(expected[d.id])
    }
  })

  it('strips diacritics instead of truncating them (Câmara → CAM)', () => {
    expect(driverCode({ name: 'Rafael Câmara' })).toBe('CAM')
    expect(driverCode({ name: 'Nico Hülkenberg' })).toBe('HUL')
    expect(driverCode({ name: 'Sergio Pérez' })).toBe('PER')
  })
})
