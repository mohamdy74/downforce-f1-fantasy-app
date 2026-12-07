// ARCH-05: the tables moved verbatim out of TrackOutline.tsx —
// this test pins the move (counts, keys and the P1B light palette)
// so a dropped circuit or a mistyped colour fails loudly instead
// of rendering a wrong track. Pure data, node env.
import { describe, expect, it } from 'vitest'
import {
  DETAIL_STROKE,
  FALLBACK,
  LABEL_DIR,
  OUTLINES,
  REVERSED_TRACE,
  SECTOR_COLORS,
  SECTOR_COLORS_LIGHT,
  SECTOR_ENDS,
  START_FRAC,
  SUB_TURNS,
  TURN_FRACS,
} from './trackOutlines'

const CIRCUITS = Object.keys(OUTLINES)

describe('trackOutlines data (ARCH-05)', () => {
  it('covers all 24 circuits in every per-circuit table', () => {
    expect(CIRCUITS).toHaveLength(24)
    for (const table of [TURN_FRACS, SECTOR_ENDS, START_FRAC, DETAIL_STROKE, LABEL_DIR]) {
      expect(Object.keys(table).sort()).toEqual([...CIRCUITS].sort())
    }
  })

  it('turn counts match the label directions per circuit', () => {
    for (const c of CIRCUITS) {
      expect(Object.keys(LABEL_DIR[c] ?? {}).length).toBe(TURN_FRACS[c]?.length)
    }
    // Jeddah is the biggest map; Madrid has 22 turns + 2 sub-markers.
    expect(TURN_FRACS['Jeddah']).toHaveLength(27)
    expect(TURN_FRACS['Madrid']).toHaveLength(22)
  })

  it('sector ends and start fractions are in (0, 1)', () => {
    for (const c of CIRCUITS) {
      const [s1, s2] = SECTOR_ENDS[c]!
      expect(s1).toBeGreaterThan(0)
      expect(s1).toBeLessThan(s2)
      expect(s2).toBeLessThan(1)
      expect(START_FRAC[c]).toBeGreaterThanOrEqual(0)
      expect(START_FRAC[c]).toBeLessThan(1)
    }
  })

  it('keeps the sector palettes (incl. the P1B light palette)', () => {
    expect(SECTOR_COLORS).toEqual(['#0099e0', '#20c45f', '#ff8918'])
    expect(SECTOR_COLORS_LIGHT).toEqual(['#006a99', '#157a3a', '#a34d00'])
  })

  it('keeps the special cases: Las Vegas reversed, Madrid sub-turns, fallback loop', () => {
    expect([...REVERSED_TRACE]).toEqual(['Las Vegas'])
    expect(Object.keys(SUB_TURNS)).toEqual(['Madrid'])
    expect(SUB_TURNS['Madrid']?.map((s) => s.text)).toEqual(['5A', '20A'])
    expect(FALLBACK).toContain('A34 34')
  })
})
