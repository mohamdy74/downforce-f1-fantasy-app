// Unit tests for the update-integrity logic in updates.ts (SEC-01).
// Vitest only — no network, no Capacitor, no DOM: every function under
// test is pure (or WebCrypto-only). Run with `npm test` / `npx vitest run`.
import { describe, expect, it } from 'vitest'
import { isAllowedUpdateUrl, parseSha256File, parseTagBuild, sha256Hex, verifyApkHash } from './updates'

const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
const ABC_SHA256 = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
const HELLO_SHA256 = 'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9'

function bytes(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer as ArrayBuffer
}

describe('parseTagBuild', () => {
  it('takes the integer after the last dash', () => {
    expect(parseTagBuild('v0.2.0-7')).toBe(7)
    expect(parseTagBuild('v1.0-123')).toBe(123)
  })

  it('returns null when there is no usable build number', () => {
    expect(parseTagBuild('v0.2.0')).toBeNull()
    expect(parseTagBuild('v0.2.0-abc')).toBeNull()
    expect(parseTagBuild('')).toBeNull()
  })
})

describe('parseSha256File', () => {
  it('accepts a bare 64-hex-digit hash', () => {
    expect(parseSha256File(ABC_SHA256)).toBe(ABC_SHA256)
  })

  it('accepts a sha256sum line ("<hex>  <filename>")', () => {
    expect(parseSha256File(`${ABC_SHA256}  Downforce-2027-v0.2.0-15.apk\n`)).toBe(ABC_SHA256)
  })

  it('accepts the binary-mode marker ("<hex> *<filename>")', () => {
    expect(parseSha256File(`${ABC_SHA256} *Downforce-2027-v0.2.0-15.apk`)).toBe(ABC_SHA256)
  })

  it('normalises uppercase hex to lowercase', () => {
    expect(parseSha256File(ABC_SHA256.toUpperCase())).toBe(ABC_SHA256)
  })

  it('rejects garbage, short hashes, and empty text', () => {
    expect(parseSha256File('not a hash')).toBeNull()
    expect(parseSha256File('abc123')).toBeNull()
    expect(parseSha256File('')).toBeNull()
    expect(parseSha256File('g'.repeat(64))).toBeNull()
    // 63 hex digits — one short.
    expect(parseSha256File(ABC_SHA256.slice(1))).toBeNull()
  })
})

describe('sha256Hex', () => {
  it('matches the standard SHA-256 test vectors', async () => {
    await expect(sha256Hex(bytes(''))).resolves.toBe(EMPTY_SHA256)
    await expect(sha256Hex(bytes('abc'))).resolves.toBe(ABC_SHA256)
    await expect(sha256Hex(bytes('hello world'))).resolves.toBe(HELLO_SHA256)
  })
})

describe('verifyApkHash', () => {
  it('accepts bytes that hash to the expected value', async () => {
    await expect(verifyApkHash(bytes('abc'), ABC_SHA256)).resolves.toBe(true)
  })

  it('accepts an uppercase expected hash', async () => {
    await expect(verifyApkHash(bytes('abc'), ABC_SHA256.toUpperCase())).resolves.toBe(true)
  })

  it('refuses tampered bytes — one changed byte fails verification', async () => {
    // The tampered-release case (SEC-01): same length, different content.
    await expect(verifyApkHash(bytes('abd'), ABC_SHA256)).resolves.toBe(false)
    await expect(verifyApkHash(bytes('abc '), ABC_SHA256)).resolves.toBe(false)
    await expect(verifyApkHash(bytes(''), ABC_SHA256)).resolves.toBe(false)
  })

  it('refuses a malformed expected hash instead of comparing', async () => {
    await expect(verifyApkHash(bytes('abc'), 'not-a-hash')).resolves.toBe(false)
    await expect(verifyApkHash(bytes('abc'), 'abc123')).resolves.toBe(false)
    await expect(verifyApkHash(bytes('abc'), '')).resolves.toBe(false)
  })
})

describe('isAllowedUpdateUrl', () => {
  it('allows HTTPS GitHub release URLs', () => {
    expect(isAllowedUpdateUrl('https://github.com/mohamdy74/downforce-f1-fantasy-app/releases/download/v0.2.0-10/Downforce.apk')).toBe(true)
    expect(isAllowedUpdateUrl('https://objects.githubusercontent.com/github-production-release-asset/123/app.apk')).toBe(true)
    expect(isAllowedUpdateUrl('https://release-assets.githubusercontent.com/123/app.apk')).toBe(true)
  })

  it('rejects HTTP and non-GitHub hosts', () => {
    expect(isAllowedUpdateUrl('http://github.com/mohamdy74/downforce-f1-fantasy-app/releases/download/v1/app.apk')).toBe(false)
    expect(isAllowedUpdateUrl('https://evil.example.com/app.apk')).toBe(false)
    expect(isAllowedUpdateUrl('https://github.com.evil.com/app.apk')).toBe(false)
    expect(isAllowedUpdateUrl('not-a-url')).toBe(false)
  })
})
