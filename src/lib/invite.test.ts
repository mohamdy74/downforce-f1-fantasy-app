// Arena B-01 — league invite code: stable per identity key,
// share text carries the code.
import { describe, expect, it } from 'vitest'
import { inviteCodeFor, inviteShareText, shareInvite } from './invite'

describe('inviteCodeFor (B-01)', () => {
  it('is stable for the same identity key', () => {
    expect(inviteCodeFor('user-abc')).toBe(inviteCodeFor('user-abc'))
  })

  it('has the DF27-XXXXXX shape', () => {
    expect(inviteCodeFor('user-abc')).toMatch(/^DF27-[0-9A-Z]{6}$/)
    expect(inviteCodeFor('Momo')).toMatch(/^DF27-[0-9A-Z]{6}$/)
  })

  it('differs between different identity keys', () => {
    expect(inviteCodeFor('user-abc')).not.toBe(inviteCodeFor('user-def'))
  })
})

describe('inviteShareText (B-01)', () => {
  it('carries the code', () => {
    expect(inviteShareText('DF27-ABC123')).toContain('DF27-ABC123')
  })
})

describe('shareInvite (B-01)', () => {
  it('returns unavailable with no share sheet and no clipboard', async () => {
    expect(await shareInvite('DF27-ABC123')).toBe('unavailable')
  })
})
