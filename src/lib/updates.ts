// In-app update check + native Android installer for DOWNFORCE.
//
// How it works:
//   * Every Actions build publishes a GitHub Release tagged
//     "v<VERSION_NAME>-<VERSION_CODE>" (e.g. v0.2.0-7) with the APK
//     attached (see .github/workflows/build-apk.yml). VERSION_CODE is
//     the workflow run number, so it increases with every build.
//   * checkForUpdate() fetches the latest release from the public GitHub
//     API (no auth needed), extracts the build number from the tag, and
//     compares it with the installed build from App.getInfo().build
//     (Android versionCode).
//   * On Android, downloadUpdate() uses the native ApkUpdaterPlugin to:
//       1. Download the APK directly into the app's private cache dir
//          (emitting live downloadProgress events — never opening a
//          browser or GitHub webpage),
//       2. Compute and verify its SHA-256 checksum natively in Java
//          (avoiding WebView CORS restrictions), and
//       3. Launch the Android system package installer via FileProvider.
//
// Integrity (SEC-01 & SEC-02):
//   * A release is only offered when a valid 64-hex SHA-256 digest is
//     resolved (from GitHub asset.digest, release body, or .sha256 asset).
//   * ApkUpdaterPlugin verifies the downloaded APK bytes match that
//     SHA-256 before launching the installer (constant-time compare).
//   * Release APKs are signed with the CI release keystore, so Android
//     also rejects any APK signed with a different key.
//
// States (PROD-09):
//   * 'update-available' — a newer release with a verified SHA-256 exists.
//   * 'up-to-date' — a check ran and the installed build is current.
//   * 'check-failed' — the check could not run or verify (web, offline,
//     rate-limited, bad response, missing/unparsable hash).

import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

const REPO = 'mohamdy74/downforce-f1-fantasy-app'
const RELEASES_LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`
const LAST_CHECK_KEY = 'downforce-update-last-check'
const LAST_STATUS_KEY = 'downforce-update-last-status'
const LAST_UPDATE_INFO_KEY = 'downforce-update-last-info'
const LAST_ETAG_KEY = 'downforce-update-etag'
const CHECK_INTERVAL_MS = 15 * 60 * 1000
const FETCH_TIMEOUT_MS = 10_000

export type UpdateStatus = 'up-to-date' | 'check-failed' | 'update-available'
export type UpdateDownloadPhase = 'downloading' | 'verifying' | 'installing'

export interface UpdateProgress {
  phase: UpdateDownloadPhase
  /** 0..100, or -1 when Content-Length is unknown. */
  percent: number
  downloadedBytes: number
  totalBytes: number
}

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
  /** Expected SHA-256 of the APK, from GitHub API digest / notes / .sha256 asset. */
  sha256?: string
}

interface ApkUpdaterPlugin {
  canInstallPackages(): Promise<{ allowed: boolean }>
  openInstallPermissionSettings(): Promise<{ opened: boolean }>
  downloadAndInstall(options: { url: string; sha256: string }): Promise<{ ok: boolean }>
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (progress: UpdateProgress) => void,
  ): Promise<PluginListenerHandle>
}

const ApkUpdater = registerPlugin<ApkUpdaterPlugin>('ApkUpdater')

export class UpdateDownloadError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.name = 'UpdateDownloadError'
    this.code = code
  }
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

/** Allow only HTTPS URLs hosted on GitHub release domains. */
export function isAllowedUpdateUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return (
      host === 'github.com' ||
      host === 'objects.githubusercontent.com' ||
      host === 'release-assets.githubusercontent.com' ||
      host.endsWith('.githubusercontent.com')
    )
  } catch {
    return false
  }
}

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
  } catch {
    return null
  }
}

type ReleaseFetchResult =
  | { kind: 'ok'; release: Release }
  | { kind: 'not-modified' }
  | { kind: 'error' }

async function fetchLatestRelease(useEtag = true): Promise<ReleaseFetchResult> {
  try {
    const headers: Record<string, string> = { Accept: 'application/vnd.github+json' }
    if (useEtag) {
      try {
        const etag = localStorage.getItem(LAST_ETAG_KEY)
        if (etag) headers['If-None-Match'] = etag
      } catch {
        // storage unavailable — fetch normally
      }
    }
    const res = await fetchWithTimeout(RELEASES_LATEST_URL, FETCH_TIMEOUT_MS, { headers })
    if (res.status === 304) return { kind: 'not-modified' }
    if (!res.ok) return { kind: 'error' }
    const nextEtag = res.headers.get('ETag')
    if (nextEtag && useEtag) {
      try { localStorage.setItem(LAST_ETAG_KEY, nextEtag) } catch { /* ignore */ }
    }
    return { kind: 'ok', release: (await res.json()) as Release }
  } catch {
    return { kind: 'error' }
  }
}

function findApkAsset(release: Release): ReleaseAsset | undefined {
  return release.assets?.find(
    (a) => a.name?.endsWith('.apk') && a.browser_download_url && isAllowedUpdateUrl(a.browser_download_url),
  )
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

function readCachedUpdateInfo(): UpdateInfo | null {
  try {
    const raw = localStorage.getItem(LAST_UPDATE_INFO_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<UpdateInfo>
    if (
      parsed.available &&
      parsed.status === 'update-available' &&
      typeof parsed.version === 'string' &&
      typeof parsed.build === 'number' &&
      typeof parsed.url === 'string' &&
      isAllowedUpdateUrl(parsed.url) &&
      typeof parsed.sha256 === 'string' &&
      /^[0-9a-fA-F]{64}$/.test(parsed.sha256)
    ) {
      return parsed as UpdateInfo
    }
    return null
  } catch {
    return null
  }
}

/** Stamp this check (date + outcome + cached update metadata) so a slow
 *  network doesn't retry the GitHub API on every launch, and reopening
 *  within the throttle window still surfaces a known update. */
function stampResult(result: UpdateInfo): UpdateInfo {
  try {
    localStorage.setItem(LAST_CHECK_KEY, String(Date.now()))
    localStorage.setItem(LAST_STATUS_KEY, result.status)
    if (result.available) {
      localStorage.setItem(LAST_UPDATE_INFO_KEY, JSON.stringify(result))
    } else {
      localStorage.removeItem(LAST_UPDATE_INFO_KEY)
    }
  } catch {
    // storage unavailable — nothing to stamp
  }
  return result
}

/** True only inside the installed Android app (Capacitor native shell). */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform()
}

export async function checkForUpdate(force = false): Promise<UpdateInfo> {
  const now = Date.now()
  try {
    if (!isNativePlatform()) return checkFailed

    const installed = await App.getInfo()
    const installedBuild = parseInt(installed.build, 10)
    if (!Number.isFinite(installedBuild)) return stampResult(checkFailed)

    if (!force) {
      const last = Number(localStorage.getItem(LAST_CHECK_KEY) ?? 0)
      if (Number.isFinite(last) && now - last < CHECK_INTERVAL_MS) {
        const cached = readCachedUpdateInfo()
        if (cached && cached.build !== undefined && cached.build > installedBuild) {
          return cached
        }
        const lastStatus = readLastStatus()
        if (lastStatus === 'update-available') {
          return upToDate
        }
        return { available: false, status: lastStatus }
      }
    }

    const fetched = await fetchLatestRelease(true)
    if (fetched.kind === 'not-modified') {
      const cached = readCachedUpdateInfo()
      if (cached && cached.build !== undefined && cached.build > installedBuild) {
        return stampResult(cached)
      }
      return stampResult(upToDate)
    }
    if (fetched.kind === 'error') return stampResult(checkFailed)
    const release = fetched.release

    const tag = release.tag_name ?? ''
    const releaseBuild = parseTagBuild(tag)
    if (releaseBuild === null || releaseBuild <= installedBuild) return stampResult(upToDate)

    const apk = findApkAsset(release)
    if (!apk?.browser_download_url || !apk.name) return stampResult(checkFailed)

    // SEC-01: resolve SHA-256 from CORS-safe GitHub API JSON first
    // (apk.digest -> release body -> .sha256 asset fallback).
    const expected = await resolveExpectedSha256(release, apk)
    if (!expected) return stampResult(checkFailed)

    return stampResult({
      available: true,
      status: 'update-available',
      version: tag,
      build: releaseBuild,
      url: apk.browser_download_url,
      sha256: expected,
    })
  } catch {
    return stampResult(checkFailed)
  }
}

/** Expected SHA-256 for an APK URL, resolved from the latest release. */
async function expectedHashForApkUrl(apkUrl: string): Promise<string | null> {
  const fetched = await fetchLatestRelease(false)
  if (fetched.kind !== 'ok') return null
  const release = fetched.release
  const apk = release.assets?.find((a) => a.browser_download_url === apkUrl && a.name)
  if (!apk) return null
  return resolveExpectedSha256(release, apk)
}

/** Open Android's "Install unknown apps" settings screen for DOWNFORCE. */
export async function openInstallPermissionSettings(): Promise<boolean> {
  if (!isNativePlatform()) return false
  try {
    const res = await ApkUpdater.openInstallPermissionSettings()
    return Boolean(res.opened)
  } catch {
    return false
  }
}

/**
 * Download the APK natively inside the app, verify its SHA-256 checksum
 * before installation, and launch the Android package installer directly.
 * Throws `UpdateDownloadError` on failure (including
 * `INSTALL_PERMISSION_REQUIRED` when Android needs unknown-apps permission).
 */
export async function downloadUpdate(
  url: string,
  expectedSha256?: string,
  onProgress?: (progress: UpdateProgress) => void,
): Promise<void> {
  if (!isAllowedUpdateUrl(url)) {
    throw new UpdateDownloadError('Update URL is not a trusted GitHub release link.', 'INVALID_URL')
  }
  const expected = expectedSha256 ?? (await expectedHashForApkUrl(url))
  if (!expected || !/^[0-9a-fA-F]{64}$/.test(expected)) {
    throw new UpdateDownloadError('Update has no published SHA-256 hash — refusing to download.', 'INVALID_HASH')
  }

  if (isNativePlatform()) {
    let listener: PluginListenerHandle | undefined
    try {
      if (onProgress) {
        listener = await ApkUpdater.addListener('downloadProgress', onProgress)
      }
      await ApkUpdater.downloadAndInstall({ url, sha256: expected.toLowerCase() })
      return
    } catch (err) {
      const e = err as { message?: string; code?: string }
      throw new UpdateDownloadError(
        e?.message || 'Could not download or install the update.',
        e?.code,
      )
    } finally {
      if (listener) {
        void listener.remove().catch(() => {})
      }
    }
  }

  // Non-native fallback (web / preview only).
  await Browser.open({ url })
}
