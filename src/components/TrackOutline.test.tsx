// ARCH-12 smoke test: importing this module runs validateOutlineData()
// (parse + validate all 24 outlines at load, throwing with the circuit
// name on bad data) — so a bad table fails the import instead of
// blowing up mid-render. Pure module scope, node env.
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { TrackOutline, trackOutlinePath, trackOutlineViewBox } from './TrackOutline'

describe('TrackOutline module load (ARCH-12)', () => {
  it('loads without the load-time validation throwing', () => {
    expect(trackOutlinePath('Jeddah')).toMatch(/^M /)
    expect(trackOutlinePath('Sakhir')).toMatch(/^M /)
  })

  it('returns null path / default viewBox for an unknown circuit', () => {
    expect(trackOutlinePath('No Such Circuit')).toBeNull()
    expect(trackOutlineViewBox('No Such Circuit')).toBe('0 0 100 100')
  })

  it('returns a tight numeric viewBox for a known circuit', () => {
    expect(trackOutlineViewBox('Sakhir')).toMatch(/^-?\d+ -?\d+ \d+ \d+$/)
  })
})

describe('TrackOutline sectors-only display (Wave 5)', () => {
  it('detail view shows the 3 sector colours + S1/S2/S3 + START, and no turn numbers', () => {
    const html = renderToString(
      createElement(TrackOutline, { circuit: 'Jeddah', showStart: true, showSectors: true }),
    )
    // Sectors: the three coloured segments + their labels.
    expect(html).toContain('#38bdf8')
    expect(html).toContain('#34d399')
    expect(html).toContain('#a78bfa')
    expect(html).toContain('S1')
    expect(html).toContain('S2')
    expect(html).toContain('S3')
    expect(html).toContain('START')
    // No turn numbers: the old badges carried data-ax/data-ay anchors
    // and single/double-digit number text; exactly 4 <text> nodes
    // remain (START + S1/S2/S3).
    expect(html).not.toContain('data-ax')
    expect(html.match(/<text/g)?.length).toBe(4)
  })

  it('shows sectors only for every circuit (no turn badges anywhere)', () => {
    for (const circuit of ['Sakhir', 'Monaco', 'Madrid', 'Yas Marina', 'Spielberg', 'Spa-Francorchamps']) {
      const html = renderToString(
        createElement(TrackOutline, { circuit, showStart: true, showSectors: true }),
      )
      expect(html).not.toContain('data-ax')
      expect(html.match(/<text/g)?.length).toBe(4)
      expect(html).toContain('S1')
    }
  })

  it('renders smoothed curves, not sharp polyline segments (2026-12-19)', () => {
    // Catmull-Rom→bezier: every circuit path is M + C curves + Z,
    // with no straight L segments left to spike at the corners.
    for (const circuit of ['Sakhir', 'Monaco', 'Jeddah', 'Baku', 'Madrid', 'Suzuka']) {
      const d = trackOutlinePath(circuit)!
      expect(d).toMatch(/^M [\d.]+ [\d.]+ C /)
      expect(d).not.toContain(' L ')
      expect(d.endsWith('Z')).toBe(true)
    }
    const html = renderToString(
      createElement(TrackOutline, { circuit: 'Monaco', showStart: true, showSectors: true }),
    )
    expect(html).toContain(' C ')
    expect(html).not.toContain(' L ')
    expect(html).toContain('stroke-linejoin="round"')
    expect(html).toContain('stroke-linecap="round"')
  })

  it('thumbnail renders sector segments with no text at all', () => {
    const html = renderToString(createElement(TrackOutline, { circuit: 'Jeddah' }))
    expect(html).not.toContain('<text')
    expect(html).toContain('#38bdf8')
  })
})
