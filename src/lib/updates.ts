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
// Safety rules — this must never annoy or break the app:
//   * No-ops on the web (not a native platform) and when offline.
//   * At most one check per day unless forced (Profile's manual check).
//   * Any failure (network, rate limit, bad response) returns
//     { available: false } silently — no error is ever shown for a
//     failed check, and the UI is never blocked.
//   * Nothing is downloaded without a tap: downloadUpdate() only opens
//     the APK URL in the system browser, and Android asks the user to
//     confirm the install (same sideload permission as the first install).
import { App } from '@capacitor/app'
import { Browser } from '@capacitor/browser'
import { Capacitor } from '@capacitor/core'

const REPO = 'mohamdy74/downforce-f1-fantasy-app'
const RELEASES_LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`
const LAST_CHECK_KEY = 'downforce-update-last-check'
const CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 10_000

export interface UpdateInfo {
  available: boolean
  /** Release tag, e.g. "v0.2.0-7". */
  version?: string
  /** Build number parsed from the tag. */
  build?: number
  /** Direct .apk download URL (browser_download_url of the release asset). */
  url?: string
}

const unavailable: UpdateInfo = { available: false }

/** Build number is the integer after the last "-" in the tag, e.g. v0.2.0-7 → 7. */
function parseTagBuild(tag: string): number | null {
  const i = tag.lastIndexOf('-')
  if (i < 0) return null
  const n = parseInt(tag.slice(i + 1), 10)
  return Number.isFinite(n) ? n : null
}

export async function checkForUpdate(force = false): Promise<UpdateInfo> {
  const now = Date.now()
  try {
    if (!Capacitor.isNativePlatform()) return unavailable
    if (!force) {
      const last = Number(localStorage.getItem(LAST_CHECK_KEY) ?? 0)
      if (Number.isFinite(last) && now - last < CHECK_INTERVAL_MS) return unavailable
    }

    const installed = await App.getInfo()
    const installedBuild = parseInt(installed.build, 10)
    if (!Number.isFinite(installedBuild)) return unavailable

    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    let res: Response
    try {
      res = await fetch(RELEASES_LATEST_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller.signal,
      })
    } finally {
      window.clearTimeout(timer)
    }
    // We got a response (even an error one, e.g. rate-limited): count this
    // as the check for today so we don't hammer the API on every launch.
    localStorage.setItem(LAST_CHECK_KEY, String(now))
    if (!res.ok) return unavailable

    const release = (await res.json()) as {
      tag_name?: string
      assets?: { name?: string; browser_download_url?: string }[]
    }
    const tag = release.tag_name ?? ''
    const releaseBuild = parseTagBuild(tag)
    if (releaseBuild === null || releaseBuild <= installedBuild) return unavailable
    const apk = release.assets?.find(
      (a) => a.name?.endsWith('.apk') && a.browser_download_url,
    )
    if (!apk?.browser_download_url) return unavailable
    return { available: true, version: tag, build: releaseBuild, url: apk.browser_download_url }
  } catch {
    // Offline, aborted, bad JSON, storage unavailable — never surface this.
    // Still stamp the check so a persistently slow network doesn't retry
    // the GitHub API on every launch (the stamp used to be written only
    // after a response arrived).
    try {
      localStorage.setItem(LAST_CHECK_KEY, String(Date.now()))
    } catch {
      // storage unavailable — nothing to stamp
    }
    return unavailable
  }
}

/** Open the APK download URL in the system browser (user confirms install). */
export async function downloadUpdate(url: string): Promise<void> {
  await Browser.open({ url })
}
