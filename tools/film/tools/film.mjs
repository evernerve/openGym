// Draws film.html frame by frame and joins the frames into one video.
//   node tools/film.mjs out/film.mp4              the whole film
//   node tools/film.mjs --sheet out/look.jpg      20 moments on one sheet: look at this before every full render
//   node tools/film.mjs --at 6,8.5 out/frame      single frames
//   SCALE=1.3334 WORKERS=4 FROM=5 TO=12 CRF=16    optional (SCALE 1.3334 gives 1440p)
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { serve } from './server.mjs';

const { SCALE = 1, WORKERS = 4, FPS = 60, CRF = 16 } = process.env;
const N = Number(process.env.N || 30);
const [W, H] = [1920, 1080];
const { url, close } = await serve();
const browsers = [];
// Every page gets its own browser: pages of one browser share a single drawing process.
async function open() {
  const browser = await chromium.launch();
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(SCALE) });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`${url}/film.html${process.env.DRAFT ? "?draft=1" : ""}`);
  await page.waitForFunction(() => window.ready);
  return page;
}

const args = process.argv.slice(2);
mkdirSync(dirname(args.at(-1)), { recursive: true });
const probe = await open();
const duration = await probe.evaluate(() => window.DURATION);
const draw = async (t, path) => { await probe.evaluate((s) => window.render(s), t); return probe.screenshot(path ? { path } : { type: 'jpeg', quality: 92 }); };

if (args[0] === '--at') {
  for (const t of args[1].split(',')) await draw(Number(t), `${args[2]}-${t}.png`);
} else if (args[0] === '--sheet') {
  const sheet = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=480:-1,tile=5x${N / 5}:padding=6`, '-frames:v', '1', '-q:v', '3', args[1]], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < N; i++) sheet.stdin.write(await draw(((i + 0.5) / N) * duration));
  sheet.stdin.end();
  await new Promise((resolve) => sheet.on('close', resolve));
  console.log(`${args[1]}: ${N} moments of ${duration.toFixed(1)} s, left to right, top to bottom`);
} else {
  const output = args[0];
  await browsers.pop().close();
  const from = Math.round((process.env.FROM || 0) * FPS);
  const to = Math.round((process.env.TO || duration) * FPS);
  const each = Math.ceil((to - from) / WORKERS);
  // Each worker draws one stretch of the film and encodes it almost without loss.
  const parts = await Promise.all(Array.from({ length: Number(WORKERS) }, async (_, w) => {
    const file = `${output}.part${w}.mkv`;
    const page = await open();
    // Pictures come back at 1x unless a scaled clip is asked for.
    const clip = SCALE == 1 ? {} : { clip: { x: 0, y: 0, width: W, height: H, scale: Number(SCALE) } };
    const cdp = await page.context().newCDPSession(page);
    const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-pix_fmt', 'yuvj420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let frame = from + w * each; frame < Math.min(from + (w + 1) * each, to); frame++) {
      await page.evaluate((s) => window.render(s), frame / FPS);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true, ...clip });
      if (!ffmpeg.stdin.write(Buffer.from(data, 'base64'))) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }
    ffmpeg.stdin.end();
    await new Promise((resolve) => ffmpeg.on('close', resolve));
    return file;
  }));
  writeFileSync(`${output}.txt`, parts.map((file) => `file '${file.split('/').pop()}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${output}.txt`,
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(CRF),
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', output], { stdio: 'inherit' });
  for (const file of [...parts, `${output}.txt`]) rmSync(file);
  console.log(`${output}: ${((to - from) / FPS).toFixed(1)} s`);
}
await Promise.all(browsers.map((browser) => browser.close()));
close();
