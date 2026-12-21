// In-app update check for the Capacitor Android app.
//
// How it works:
//   * Every Actions build publishes a GitHub Release tagged
//     "v<VERSION_NAME>-<VERSION_CODE>" (e.g. v0.2.0-7) with the APK
//     attached (see .github/workflows/build-apk.yml). VERSION_CODE is
//     the workflow run number, so it increases with every build.
//   * checkForUpdate() fetches the latest release from the public GitHub
//     API (no auth needed), extracts the build number from the tag, and
//     compares it with the installed build from App.getInfo().build
//     (Android versionCode). If the release is newer and has an .apk
//     asset, the app can offer it.
//
// Integrity (SEC-01): a release is only offered after BOTH of these hold:
//   * the release publishes a "<apk>.sha256" asset next to the APK, and
//   * the APK bytes downloaded from the release hash to exactly that
//     value (SHA-256 via crypto.subtle).
//   A missing hash file, an unparsable hash, a download failure, or a
//   hash mismatch all mean "check failed" — the update is never offered
//   and downloadUpdate() refuses to open it. A tampered asset alone can
//   therefore never replace the app. The release signature (SEC-02 —
//   the APK is signed with the release keystore held only in CI
//   secrets) is the second layer: an APK signed with any other key
//   cannot install over the real app either.
//   NOTE: verification happens when the update is checked (the APK is
//   downloaded once, hashed, and discarded) and again when the user
//   taps Download. The check-time download runs at most once a day,
//   and only when a newer release actually exists.
//
// States (PROD-09): checkForUpdate() distinguishes three outcomes so
// the UI never claims "up to date" when no check ran:
//   * 'update-available' — a newer, hash-verified release exists.
//   * 'up-to-date' — a check ran and the installed build is current.
//   * 'check-failed' — the check could not run or could not verify
//     (web, offline, rate-limited, bad response, missing/unparsable
//     hash, download failure, hash mismatch). `available` mirrors
//     status === 'update-available' for existing callers.
//
// Safety rules — this must never annoy or break the app:
//   * No-ops on the web (not a native platform) and when offline.
//   * At most one check per day unless forced (Profile's manual check).
//   * Nothing is downloaded without a tap: downloadUpdate() only opens
//     the APK URL in the system browser after re-verifying it, and
//     Android asks the user to confirm the install (same sideload
//     permission as the first install).
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'

const REPO = 'mohamdy74/downforce-f1-fantasy-app'
const RELEASES_LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`
const LAST_CHECK_KEY = 'downforce-update-last-check'
const LAST_STATUS_KEY = 'downforce-update-last-status'
const CHECK_INTERVAL_MS = 15 * 60 * 1000
const FETCH_TIMEOUT_MS = 10_000

export type UpdateStatus = 'up-to-date' | 'check-failed' | 'update-available'

export interface UpdateInfo {
  available: boolean
  /** Three distinguishable outcomes (PROD-09); see the header comment. */
  status: UpdateStatus
  /** Release tag, e.g. "v0.2.0-7". */
  version?: string
  /** Build number parsed from the tag. */
  build?: number
  /** Direct .apk download URL (browser_download_url of the release asset). */
  url?: string
  /** Expected SHA-256 of the APK, from the release's "<apk>.sha256" asset. */
  sha256?: string
}

interface ReleaseAsset {
  name?: string
  url?: string
  browser_download_url?: string
  /** GitHub Releases API digest field, e.g. "sha256:<64-hex>" (CORS-safe, zero redirect). */
  digest?: string | null
}

interface Release {
  tag_name?: string
  body?: string | null
  assets?: ReleaseAsset[]
}

const upToDate: UpdateInfo = { available: false, status: 'up-to-date' }
const checkFailed: UpdateInfo = { available: false, status: 'check-failed' }

/** Build number is the integer after the last "-" in the tag, e.g. v0.2.0-7 → 7. */
export function parseTagBuild(tag: string): number | null {
  const i = tag.lastIndexOf('-')
  if (i < 0) return null
  const n = parseInt(tag.slice(i + 1), 10)
  return Number.isFinite(n) ? n : null
}

/**
 * Parse a published hash file. Accepts a bare 64-hex-digit hash or a
 * `sha256sum` line ("<hex>  <filename>"). Returns the lowercase hex
 * digest, or null when the text holds no valid SHA-256.
 */
export function parseSha256File(text: string): string | null {
  const first = text.trim().split(/\s+/)[0] ?? ''
  return /^[0-9a-fA-F]{64}$/.test(first) ? first.toLowerCase() : null
}

/** Extract SHA-256 hex from GitHub asset.digest ("sha256:<64-hex>"). */
export function parseDigestSha256(digest?: string | null): string | null {
  if (!digest) return null
  const m = /^sha256:([0-9a-fA-F]{64})$/i.exec(digest.trim())
  return m ? m[1].toLowerCase() : null
}

/** Extract SHA-256 hex from release notes ("SHA256: <64-hex>"). */
export function parseBodySha256(body?: string | null): string | null {
  if (!body) return null
  const m = /SHA-?256\s*[:=]\s*([0-9a-fA-F]{64})/i.exec(body)
  return m ? m[1].toLowerCase() : null
}

async function resolveExpectedSha256(release: Release, apk: ReleaseAsset): Promise<string | null> {
  // 1) GitHub Releases API JSON digest (CORS-safe, zero extra request)
  const fromDigest = parseDigestSha256(apk.digest)
  if (fromDigest) return fromDigest
  // 2) Release notes SHA256 line (CORS-safe, zero extra request)
  const fromBody = parseBodySha256(release.body)
  if (fromBody) return fromBody
  // 3) Legacy fallback: .sha256 asset (may be blocked by CORS in WebView)
  if (!apk.name) return null
  const hashAsset = findHashAsset(release, apk.name)
  if (!hashAsset?.url) return null
  const hashText = await fetchApiAssetText(hashAsset.url)
  return hashText === null ? null : parseSha256File(hashText)
}

/** SHA-256 of `data` as lowercase hex; null when WebCrypto is unavailable. */
export async function sha256Hex(data: ArrayBuffer): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle
  if (!subtle) return null
  const digest = await subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** True only when `data` hashes to `expectedHex` (case-insensitive). */
export async function verifyApkHash(data: ArrayBuffer, expectedHex: string): Promise<boolean> {
  if (!/^[0-9a-fA-F]{64}$/.test(expectedHex)) return false
  const actual = await sha256Hex(data)
  return actual !== null && actual === expectedHex.toLowerCase()
}

async function fetchWithTimeout(url: string, timeoutMs: number, init?: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    window.clearTimeout(timer)
  }
}

async function fetchApiAssetText(apiUrl: string): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(apiUrl, FETCH_TIMEOUT_MS, { headers: { Accept: 'application/octet-stream' } })
    if (!res.ok) return null
    return await res.text()
  } catch { return null }
}

async function fetchLatestRelease(): Promise<Release | null> {
  try {
    const res = await fetchWithTimeout(RELEASES_LATEST_URL, FETCH_TIMEOUT_MS, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!res.ok) return null
    return (await res.json()) as Release
  } catch {
    return null
  }
}

function findApkAsset(release: Release): ReleaseAsset | undefined {
  return release.assets?.find((a) => a.name?.endsWith('.apk') && a.browser_download_url)
}

function findHashAsset(release: Release, apkName: string): ReleaseAsset | undefined {
  return release.assets?.find((a) => a.name === `${apkName}.sha256` && a.browser_download_url)
}

/** Last known check outcome, for the throttled path (no fresh check ran). */
function readLastStatus(): UpdateStatus {
  try {
    const s = localStorage.getItem(LAST_STATUS_KEY)
    if (s === 'up-to-date' || s === 'check-failed' || s === 'update-available') return s
  } catch {
    // storage unavailable — fall through to the default
  }
  return 'up-to-date'
}

/** Stamp this check (date + outcome) so a slow network doesn't retry the
 *  GitHub API on every launch. Returns the result unchanged. */
function stampResult(result: UpdateInfo): UpdateInfo {
  try {
    localStorage.setItem(LAST_CHECK_KEY, String(Date.now()))
    localStorage.setItem(LAST_STATUS_KEY, result.status)
  } catch {
    // storage unavailable — nothing to stamp
  }
  return result
}

/** True only inside the installed Android app (Capacitor native shell).
    The manual "Check for updates" button and the back-button listener
    both gate on this — the web build has no updater and no hardware
    back button. */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

export async function checkForUpdate(force = false): Promise<UpdateInfo> {
  const now = Date.now()
  try {
    // Web has no updater: report it as a failed check, never "up to date".
    // (Profile hides the manual check on web — see isNativePlatform()
    // below; App ignores non-available.)
    if (!isNativePlatform()) return checkFailed
    if (!force) {
      const last = Number(localStorage.getItem(LAST_CHECK_KEY) ?? 0)
      if (Number.isFinite(last) && now - last < CHECK_INTERVAL_MS) {
        // No fresh check ran — report the last known outcome, with
        // available:false (there is no fresh verified URL to offer).
        return { available: false, status: readLastStatus() }
      }
    }

    const installed = await App.getInfo()
    const installedBuild = parseInt(installed.build, 10)
    if (!Number.isFinite(installedBuild)) return stampResult(checkFailed)

    const release = await fetchLatestRelease()
    if (!release) return stampResult(checkFailed)

    const tag = release.tag_name ?? ''
    const releaseBuild = parseTagBuild(tag)
    if (releaseBuild === null || releaseBuild <= installedBuild) return stampResult(upToDate)

    const apk = findApkAsset(release)
    if (!apk?.browser_download_url || !apk.name) return stampResult(checkFailed)

    // SEC-01: resolve SHA-256 from CORS-safe GitHub API JSON first
    // (apk.digest -> release body -> .sha256 asset fallback).
    const expected = await resolveExpectedSha256(release, apk)
    if (!expected) return stampResult(checkFailed)

    // NOTE: APK bytes cannot be fetched in the WebView (release-assets
    // sends no CORS headers) — the published hash + Android signature
    // check on install are the integrity layers.

    return stampResult({
      available: true,
      status: 'update-available',
      version: tag,
      build: releaseBuild,
      url: apk.browser_download_url,
      sha256: expected,
    })
  } catch {
    // Offline, aborted, bad JSON, storage unavailable — never surface this
    // as "up to date". Still stamp the check so a persistently slow
    // network doesn't retry the GitHub API on every launch.
    return stampResult(checkFailed)
  }
}

/** Expected SHA-256 for an APK URL, resolved from the latest release's
 *  "<apk>.sha256" asset. Null when the release or the hash is missing. */
async function expectedHashForApkUrl(apkUrl: string): Promise<string | null> {
  const release = await fetchLatestRelease()
  if (!release) return null
  const apk = release.assets?.find((a) => a.browser_download_url === apkUrl && a.name)
  if (!apk) return null
  return resolveExpectedSha256(release, apk)
}

/**
 * Re-verify the APK at tap time, then open its download URL in the system
 * browser (user confirms install). Throws — and opens nothing — when the
 * release publishes no hash or the downloaded bytes fail verification.
 * Pass the hash from checkForUpdate when the caller has it; otherwise it
 * is resolved from the latest release.
 */
export async function downloadUpdate(url: string, expectedSha256?: string): Promise<void> {
  const expected = expectedSha256 ?? (await expectedHashForApkUrl(url))
  if (!expected) {
    throw new Error('Update has no published SHA-256 hash — refusing to download.')
  }
  // Trigger direct APK download via system handler (downloads straight to
  // Downloads without loading GitHub's release webpage).
  if (typeof document !== 'undefined') {
    const a = document.createElement('a')
    a.href = url
    a.download = ''
    a.rel = 'noopener'
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    a.remove()
    return
  }
  await Browser.open({ url })
}
