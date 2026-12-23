// Update check — compares the installed version (__APP_VERSION__) against
// the latest release on GitHub and optionally downloads + installs the APK.
//
// The GitHub releases API is public, so no token is needed (60 requests an hour per address,
// and the check runs once per app session). GitHub is openGym's home since v1.4.0; the GitLab
// mirror stopped getting releases, so a phone that asked it saw no update.
// On Android (Capacitor) the APK is downloaded natively into the cache directory (an APK with
// the animations is ~300 MB: read into the WebView's memory it ran phones out of it, and
// github.com's download redirect has no CORS headers for a WebView fetch anyway), checked
// against its SHA-256 by the native Install plugin and handed to the system installer.

import { logRequest } from './net-log.js'
import { MOBILE } from './mobile.js'
import { updaterBuild } from './build-caps.js'
import { APK_VARIANTS, APK_VARIANT } from './apk-variant.js'

// Which repository's releases update this build: Colossus's own, never openGym's, whose app is another one.
// VITE_UPDATE_REPO names a different repository.
export const updateRepo = (env = import.meta.env || {}) => env.VITE_UPDATE_REPO || 'evernerve/openGym'
const REPO = updateRepo()
const LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`
export const RELEASES_PAGE = `https://github.com/${REPO}/releases/latest`

/**
 * Compares two semver strings (e.g. "1.2.11" vs "1.3.0").
 * Returns  1 if a > b, -1 if a < b, 0 if equal.
 *
 * Build metadata is dropped first. A version that says which build it came from carries it as
 * semver build metadata ("1.3.8+2026-09-18.2"), and splitting that on "." makes the patch NaN —
 * which read as 0, so a release tagged that way compared as 1.3.0 and a real update went
 * unnoticed. Semver says the metadata plays no part in precedence, so "1.3.7+anything" and
 * "1.3.7" are the same version here. Dropped on both operands, so it holds whichever side
 * carries it.
 */
export function compareSemver(a, b) {
  const pa = a.replace(/^v/, '').split('+')[0].split('.').map(Number)
  const pb = b.replace(/^v/, '').split('+')[0].split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff > 0) return 1
    if (diff < 0) return -1
  }
  return 0
}

/**
 * Checks GitHub for a newer version. `releases/latest` is the newest release that is neither a
 * draft nor a pre-release, so a beta never offers itself as an update.
 * Returns { hasUpdate, latestVersion, apkUrl, hashUrl, apkApiUrl, hashApiUrl, apkName, sumsUrl,
 * sumsApiUrl } or throws on network failure.
 *   - hasUpdate: true if the latest release tag is newer than the running build
 *   - latestVersion: the semver string of the latest release (without "v" prefix)
 *   - apkUrl: direct download URL of this build's kind of .apk asset, or null
 *   - hashUrl: direct download URL of the .apk.sha256 hash file, or null
 *   - apkName: the chosen APK's file name, or null
 *   - sumsUrl: direct download URL of the combined SHA256SUMS file when the release has no
 *     per-APK .sha256 (v1.4.5 shipped only that), or null; sumsApiUrl is its API link
 */
// One request per app session: Settings is opened often, GitHub does not need to hear
// about it every time. The promise is cached, a failure is not.
// `fresh` asks again all the same: someone tapped "Check for updates".
let cached = null
export function resetUpdateCheck() { cached = null }
export async function checkForUpdate({ fresh = false } = {}) {
  if (fresh) cached = null
  if (!cached) cached = fetchLatest().catch(e => { cached = null; throw e })
  return cached
}

// Colossus releases (docs/COLOSSUS_UPDATES.md) are tagged colossus-<openGym version>-<number>, and
// only the number counts: it goes up with every release while the version stays openGym's. An app
// built from one knows its number as build metadata, "1.4.7+3"; any other build is number 0.
const BUILD_TAG = /^colossus-(\d+\.\d+\.\d+)-(\d+)$/
export function colossusUpdate(tag, installed = __APP_VERSION__) {
  const m = BUILD_TAG.exec(tag || '')
  if (!m) return null
  const have = /\+(\d+)$/.exec(installed)
  return { latestVersion: `${m[1]}+${m[2]}`, hasUpdate: Number(m[2]) > (have ? Number(have[1]) : 0) }
}
// What changed, as the release says it: its "- " lines, without Markdown's marks.
export const releaseNotes = body => String(body || '').split(/\r?\n/).map(l => /^\s*[-*]\s+(.+)$/.exec(l)?.[1].replace(/[*`]/g, '').trim()).filter(Boolean).slice(0, 8)

// Raef's Colossus gets its releases from a private repository through GitHubReleasesPlugin, which
// keeps the GitHub token and is the only thing in that build that reaches the network. It rejects
// with the code 'token' when there is none or GitHub does not take it.
const releases = async () => {
  const { registerPlugin } = await import('@capacitor/core')
  return { GitHubReleases: registerPlugin('GitHubReleases') }   // in an object: see installPlugin
}
async function privateLatest() {
  const { GitHubReleases } = await releases()
  logRequest('https://api.github.com/repos/evernerve/colossus-releases/releases/latest', { via: 'native' })
  const { body } = await GitHubReleases.latest()
  return { ok: true, status: 200, json: async () => JSON.parse(body) }
}
/** Whether a GitHub token is kept on this phone. */
export async function hasUpdateToken() { return !!(await (await releases()).GitHubReleases.hasToken()).set }
/** Opens the phone's own dialog for the token (the page never sees it); whether one is kept now. */
export async function askUpdateToken(texts) { return !!(await (await releases()).GitHubReleases.askToken(texts)).set }

async function fetchLatest() {
  const personal = updaterBuild()
  const res = personal ? await privateLatest() : await fetch(LATEST_URL, { headers: { Accept: 'application/vnd.github+json' } })
  // 404: the repository has no published release yet
  if (res.status === 404) return { hasUpdate: false, latestVersion: __APP_VERSION__, apkUrl: null, hashUrl: null }
  if (!res.ok) throw new Error(`GitHub API ${res.status}`)
  const latest = await res.json()
  const latestVersion = String(latest.tag_name || '').replace(/^v/, '')
  if (!latestVersion) return { hasUpdate: false, latestVersion: __APP_VERSION__, apkUrl: null, hashUrl: null }
  const hasUpdate = compareSemver(latestVersion, __APP_VERSION__) > 0
  // A private repository's files have only their API link.
  const { apk, hash, sums } = pickApk((latest.assets || []).map(a => personal ? { name: a.name, browser_download_url: a.url } : a))
  const own = personal ? colossusUpdate(latest.tag_name) || { hasUpdate: false, latestVersion: __APP_VERSION__ } : { hasUpdate, latestVersion }
  return { ...own, notes: releaseNotes(latest.body), apkUrl: apk?.browser_download_url || null, hashUrl: hash?.browser_download_url || null,
    apkApiUrl: apk?.url || null, hashApiUrl: hash?.url || null,
    apkName: apk?.name || null, sumsUrl: sums?.browser_download_url || null, sumsApiUrl: sums?.url || null }
}
// The API's link to an asset (assets[].url) answers with the file itself when asked for
// octet-stream. It is the fallback for when github.com's download link fails: on 2026-11-09 the
// 1.4.x checksum's github.com link answered 504 for hours while the API link served the file.
const API_ASSET = { Accept: 'application/octet-stream' }

/**
 * Since v1.4.2 a release carries three sideloaded APKs, the same app with different animations
 * built in: Standard (180 px, openGym-<v>.apk), Plus (240 px, openGym-Plus-<v>.apk) and HD
 * (360 px, openGym-HD-<v>.apk). Each installed APK only ever updates to its own kind, so a phone
 * that picked HD keeps HD, and nobody is handed a download twice the size they never asked for.
 * The build says which kind it is (lib/apk-variant.js).
 * The checksum is the one named after the chosen APK, never just the first .sha256 in the list.
 * A release without an APK of this kind: no direct download (the update row then opens the
 * releases page), rather than quietly swapping it for another kind.
 * Phones from before v1.4.2 take the first .apk of the list, and GitHub sorts assets by name:
 * "openGym-1…" comes before "openGym-HD-…" and "openGym-Plus-…", so they land on Standard.
 */
export { APK_VARIANTS, APK_VARIANT }
const tagged = (name, tag) => new RegExp(`(^|[-_.])${tag}([-_.]|$)`, 'i').test(name)
/** Which kind an APK file name is: 'hd', 'plus' or 'standard'. */
export const apkKind = name => tagged(name, 'hd') ? 'hd' : tagged(name, 'plus') ? 'plus' : 'standard'
// APKs no phone updates to: the Wear OS watch app (same applicationId; up to 1.4.6 a higher versionCode, so it
// would replace the phone app, #1359), openGym Offline and the F-Droid build. Their names read as
// Standard otherwise, and only the order GitHub lists them in kept the phone off them.
const NOT_A_PHONE_UPDATE = /(^|[-_.])(offline|fdroid|wear|wearos)([-_.]|$)/i
export function pickApk(assets, variant = APK_VARIANT) {
  const apk = assets.find(a => /\.apk$/i.test(a.name) && !NOT_A_PHONE_UPDATE.test(a.name) && apkKind(a.name) === variant) || null
  const hash = apk ? assets.find(a => a.name === `${apk.name}.sha256`) || null : null
  // The combined coreutils checksum file, read only when the release ships no per-APK .sha256
  // (v1.4.5 didn't, and every older app answered "checksum not available").
  const sums = apk && !hash ? assets.find(a => /^sha256sums$/i.test(a.name)) || null : null
  return { apk, hash, sums }
}

/**
 * The SHA-256 the release publishes next to its APK, as 64 hex characters, or null. In the app it
 * comes down natively like the APK itself (github.com answers a WebView fetch without CORS).
 */
// The browser link first, then the API link (`hashApiUrl`) when that one throws, answers an
// error, or gives no hash (a 504 page the native download wrote to the file). When the release
// carries no per-APK .sha256 at all, the combined SHA256SUMS (`sumsUrl`, its API link
// `sumsApiUrl`) is read instead, and the line naming `apkName` gives the hash.
export async function fetchChecksum(hashUrl, hashApiUrl = null, sumsUrl = null, sumsApiUrl = null, apkName = null) {
  if (!hashApiUrl && !sumsUrl && !sumsApiUrl) return readChecksum(hashUrl)
  const hex = (hashUrl ? await readChecksum(hashUrl).catch(() => null) : null)
    || (hashApiUrl ? await readChecksum(hashApiUrl, API_ASSET).catch(() => null) : null)
  if (hex || !apkName) return hex
  // Each response is parsed before the next link is tried: an error page is text too (a 504 the
  // native download wrote to the file), and the API link may still hold the real file.
  for (const [url, headers] of [[sumsUrl], [sumsApiUrl, API_ASSET]]) {
    const text = url ? await downloadText(url, headers).catch(() => null) : null
    const found = text && hashFromSums(text, apkName)
    if (found) return found
  }
  return null
}

// The combined file has one "<hash>  <name>" line per asset (coreutils sha256sum format, a "*"
// marks binary mode). The name must match exactly: another APK's hash is not a near miss, it is
// the wrong file — the install would be refused, or worse.
function hashFromSums(text, apkName) {
  for (const line of String(text).split('\n')) {
    const m = line.match(/^([0-9a-fA-F]{64})\s+\*?(\S.*?)\s*$/)
    if (m && m[2] === apkName) return m[1].toLowerCase()
  }
  return null
}

async function readChecksum(hashUrl, headers) {
  const text = await downloadText(hashUrl, headers)
  if (text == null) return null
  const hex = String(text).trim().split(/\s/)[0]
  return /^[0-9a-f]{64}$/i.test(hex) ? hex.toLowerCase() : null
}
async function downloadText(url, headers) {
  if (!url) return null
  if (updaterBuild()) {
    logRequest(url, { via: 'native' })
    return (await (await releases()).GitHubReleases.text({ url })).text
  }
  if (MOBILE) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
    logRequest(url, { via: 'native' })
    await Filesystem.downloadFile({ url, path: 'opengym-update.apk.sha256', directory: Directory.Cache, ...(headers && { headers }) })
    return (await Filesystem.readFile({ path: 'opengym-update.apk.sha256', directory: Directory.Cache, encoding: Encoding.UTF8 })).data
  }
  const res = await (headers ? fetch(url, { headers }) : fetch(url))
  if (!res.ok) return null
  return await res.text()
}

/**
 * Computes the SHA-256 hash of an ArrayBuffer using the Web Crypto API.
 * Returns the hex-encoded digest string.
 */
export async function sha256(buffer) {
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
}

const UPDATE_FILE = 'opengym-update.apk'

/**
 * Resolves once openGym is the app in front. The package installer is an activity, and Android
 * (10 and later) does not let an app start one from the background: it refuses without a word.
 * The APK is 300 to 760 MB, plenty of time to switch to another app while it comes down, and then
 * the download finished, the installer never opened and the progress sheet just closed. So the
 * installer waits for the person to come back. `app` is @capacitor/app (injected in tests).
 */
export async function whenInForeground(app) {
  const App = app || (await import('@capacitor/app')).App
  try { if ((await App.getState())?.isActive !== false) return } catch { return }
  await new Promise(resolve => {
    let handle = null, done = false
    const finish = () => { if (done) return; done = true; Promise.resolve(handle).then(h => h?.remove?.()).catch(() => {}); resolve() }
    // The listener first, then a second look: the app may have come back in between.
    handle = Promise.resolve(App.addListener('appStateChange', st => { if (st?.isActive) finish() })).catch(() => { finish(); return null })
    Promise.resolve(App.getState()).then(st => { if (st?.isActive) finish() }).catch(() => {})
  })
}

const installPlugin = async () => {
  const { registerPlugin } = await import('@capacitor/core')
  // Handed out inside an object: a plugin proxy answers `then`, and a promise resolved with
  // the bare proxy never settles (#42).
  return { Install: registerPlugin('Install') }
}

/**
 * Downloads the APK from `url` into the cache directory, natively and straight to disk, and
 * hands it to the Install plugin, which checks it against `expectedHash` before the installer
 * opens. Only works on the MOBILE (Capacitor) build with Android.
 *
 * An APK that already came down and matches the hash (the installer did not show the last time,
 * or was dismissed) is installed again without downloading it twice. One that does not match is
 * deleted by the plugin and downloaded afresh.
 *
 * @param {string} url - Direct download URL for the APK
 * @param {string} expectedHash - Expected SHA-256 hex string (from the .sha256 asset)
 * @param {function|null} onProgress - Called with (received, total) bytes during download, or null
 * @param {string|null} apiUrl - The API's link to the same APK, used once when the
 *   download from `url` fails or the file it gave is refused (an error page saved as the APK)
 */
export async function downloadAndInstall(url, expectedHash, onProgress = null, apiUrl = null) {
  if (!MOBILE) {
    window.open(RELEASES_PAGE, '_blank', 'noopener')
    return
  }
  if (!/^[0-9a-f]{64}$/i.test(expectedHash || '')) throw new Error('no checksum to verify the download against')
  const sha256 = expectedHash.toLowerCase()
  const { Install } = await installPlugin()
  // The Install plugin streams the file through SHA-256 natively (300 MB never enter the
  // WebView) and refuses a mismatch, or a missing file, before the installer opens.
  try {
    await Install.installApk({ fileName: UPDATE_FILE, sha256 })
    return
  } catch { /* nothing usable in the cache yet: download it */ }
  const { Filesystem, Directory } = await import('@capacitor/filesystem')
  const download = async (from, headers) => {
    if (updaterBuild()) {
      const { GitHubReleases } = await releases()
      const heard = onProgress ? await GitHubReleases.addListener('progress', p => onProgress(p.bytes, p.contentLength)) : null
      logRequest(from, { via: 'native' })
      try { await GitHubReleases.download({ url: from, fileName: UPDATE_FILE }) } finally { await heard?.remove() }
      return
    }
    const listener = onProgress
      ? await Filesystem.addListener('progress', p => onProgress(p.bytes, p.contentLength))
      : null
    try {
      logRequest(from, { via: 'native' })
      await Filesystem.downloadFile({ url: from, path: UPDATE_FILE, directory: Directory.Cache, progress: !!onProgress, ...(headers && { headers }) })
    } finally {
      await listener?.remove()
    }
  }
  // One fallback to the API link, when the download fails or the installer refuses its file
  let fromApi = false
  try { await download(url) } catch (e) {
    if (!apiUrl) throw e
    await download(apiUrl, API_ASSET)
    fromApi = true
  }
  await whenInForeground()
  try { await Install.installApk({ fileName: UPDATE_FILE, sha256 }) } catch (e) {
    if (!apiUrl || fromApi) throw e
    await download(apiUrl, API_ASSET)
    await whenInForeground()
    await Install.installApk({ fileName: UPDATE_FILE, sha256 })
  }
}

/**
 * Deletes a downloaded update once there is nothing newer to install: the APK stays in the cache
 * after the update went in (the new app keeps the old cache), 300 to 760 MB of it.
 */
export async function forgetDownloadedUpdate() {
  if (!MOBILE) return
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    await Filesystem.deleteFile({ path: UPDATE_FILE, directory: Directory.Cache })
  } catch { /* none there */ }
}
