// Dec 7 P1-4: the dark team-text tokens must pass AA (4.5:1) on the
// picker-sheet surface #232739 — the lightest dark surface the
// numbers sit on. The old values failed (Ferrari 4.32, Williams 4.33,
// Aston Martin 4.48). This test reads the tokens straight out of
// index.css, so a future token edit that drops below 4.5:1 fails
// here instead of shipping invisible numbers.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const css = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'index.css'),
  'utf8',
)

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function ratio(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (la! + 0.05) / (lb! + 0.05)
}

describe('team text tokens (Dec 7 P1-4)', () => {
  it('every dark team-text token is >= 4.5:1 on the sheet surface #232739', () => {
    // Dark values live in the :root block (the html.light block above
    // it holds the light values).
    const rootBlock = css.slice(css.indexOf(':root {'))
    const vars = [...rootBlock.matchAll(/--team-([a-z-]+)-text:\s*(#[0-9a-f]{6})/g)]
    expect(vars.length).toBe(11)
    for (const [, slug, hex] of vars) {
      const r = ratio(hex!, '#232739')
      expect(r, `${slug} ${hex} vs #232739`).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('the four bumped tokens keep their fixed values', () => {
    const rootBlock = css.slice(css.indexOf(':root {'))
    expect(rootBlock).toContain('--team-ferrari-text: #ed666f')
    expect(rootBlock).toContain('--team-williams-text: #4993e6')
    expect(rootBlock).toContain('--team-aston-martin-text: #4aa289')
    expect(rootBlock).toContain('--team-red-bull-text: #7792d6')
  })
})
