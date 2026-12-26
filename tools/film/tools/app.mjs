// Opens the real app (demo build) with invented data and a clock that only we move.
// The exercise pictures are licensed for the app alone, so they are blocked here and never drawn.
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { Camera } from './stepped-clock.mjs';
const DIST = process.env.APP_DIST || new URL('../../../frontend/dist', import.meta.url).pathname;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.woff2': 'font/woff2' };
export const css = ':root{--safe-top:54px!important;--safe-bottom:22px!important;--sat:54px;--sab:22px}';
export async function openApp({ now = '2026-12-21T18:04:00', dpr = 3, patch, theme } = {}) {
  const server = http.createServer(async (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    try { const b = await readFile(DIST + p); r.setHeader('content-type', T[extname(p)] || 'application/octet-stream'); r.end(b); } catch { if (extname(p)) { r.statusCode = 404; r.end(); } else { r.setHeader('content-type', 'text/html'); r.end(await readFile(DIST + '/index.html')); } }
  }).listen(0);
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, serviceWorkers: 'block', colorScheme: theme || 'dark', locale: 'en-GB', timezoneId: 'Europe/Berlin' });
  await context.route(/exercise-media/, (r) => r.abort());
  await context.addInitScript((iso) => {
    const Real = Date, base = Real.parse(iso);
    let t0 = 0; window.__date0 = base;
    const nowMs = () => base + performance.now() - t0;
    window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(nowMs()); } static now() { return nowMs(); } };
    navigator.clipboard && (navigator.clipboard.writeText = async (t) => { window.__copied = t; });
  }, now);
  const camera = await Camera.open(context, url, { css });
  camera.browser = browser; camera.url = url;
  camera.close = async () => { await browser.close(); server.close(); };
  camera.text = () => camera.page.evaluate(() => document.body.innerText);
  // Real time for code that loads on demand, film time for everything that moves.
  camera.settle = async (n = 3) => { for (let i = 0; i < n; i++) { await camera.page.waitForTimeout(120); await camera.skip(0.35); } };
  if (patch) {
    await camera.settle(); await camera.page.evaluate(patch); await camera.page.waitForTimeout(400); await camera.settle();
  }
  return camera;
}
