// RoundPicker label split: the "— next race" / "— locked" suffix was
// truncated to "— next ra…" in the sheet and the trigger (preview
// defect). splitRoundLabel is pure, so it is tested here without a
// render harness (same pattern as motion.test.ts).
import { describe, expect, it } from 'vitest'
import { splitRoundLabel } from './RoundPicker'

describe('splitRoundLabel', () => {
  it('splits name / date + next-race suffix', () => {
    expect(splitRoundLabel('R1 · Bahrain Grand Prix · 2027-03-14 — next race')).toEqual({
      title: 'R1 · Bahrain Grand Prix',
      meta: '2027-03-14 — next race',
    })
  })

  it('splits name / date + locked suffix', () => {
    expect(splitRoundLabel('R7 · Canadian Grand Prix · 2027-05-23 — locked')).toEqual({
      title: 'R7 · Canadian Grand Prix',
      meta: '2027-05-23 — locked',
    })
  })

  it('keeps the date as the meta line when there is no suffix', () => {
    expect(splitRoundLabel('R2 · Saudi Arabian Grand Prix · 2027-03-21')).toEqual({
      title: 'R2 · Saudi Arabian Grand Prix',
      meta: '2027-03-21',
    })
  })

  it('falls back to the whole label when the format is unexpected', () => {
    expect(splitRoundLabel('hello')).toEqual({ title: 'hello', meta: '' })
    expect(splitRoundLabel('R1 · Bahrain')).toEqual({ title: 'R1 · Bahrain', meta: '' })
  })
})
