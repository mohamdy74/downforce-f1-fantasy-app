// ARCH-05: the tables moved verbatim out of TrackOutline.tsx —
// this test pins the move (counts, keys and the P1B light palette)
// so a dropped circuit or a mistyped colour fails loudly instead
// of rendering a wrong track. Pure data, node env.
import { describe, expect, it } from 'vitest'
import {
  DETAIL_STROKE,
  FALLBACK,
  OUTLINES,
  REVERSED_TRACE,
  SECTOR_COLORS,
  SECTOR_COLORS_LIGHT,
  SECTOR_ENDS,
  START_FRAC,
} from './trackOutlines'

const CIRCUITS = Object.keys(OUTLINES)

describe('trackOutlines data (ARCH-05)', () => {
  it('covers all 24 circuits in every per-circuit table', () => {
    expect(CIRCUITS).toHaveLength(24)
    for (const table of [SECTOR_ENDS, START_FRAC, DETAIL_STROKE]) {
      expect(Object.keys(table).sort()).toEqual([...CIRCUITS].sort())
    }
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
    expect(SECTOR_COLORS).toEqual(['#38bdf8', '#34d399', '#a78bfa'])
    expect(SECTOR_COLORS_LIGHT).toEqual(['#0369a1', '#047857', '#6d28d9'])
  })

  it('keeps the special cases: Las Vegas reversed, fallback loop', () => {
    expect([...REVERSED_TRACE]).toEqual(['Las Vegas'])
    expect(FALLBACK).toContain('A34 34')
  })
})
