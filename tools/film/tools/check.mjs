// Measures what can be measured. It cannot tell whether a film is good: the review in STYLE.md does that.
//   node tools/check.mjs media [README.md]
//   PRIVATE="name,mail@example.com" node tools/check.mjs media README.md     also looks for words that must not be public
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [media = 'media', readme] = process.argv.slice(2);
let failed = 0;
const say = (good, text) => { console.log(`${good ? 'ok  ' : 'FAIL'}  ${text}`); if (!good) failed++; };
const mb = (file) => statSync(file).size / 1e6;
const files = readdirSync(media, { recursive: true }).map(String);

const film = join(media, files.find((f) => /film.*\.mp4$/.test(f)) || 'film.mp4');
if (!existsSync(film)) say(false, 'there is a film (film.mp4)');
else {
  const { streams: [v], format } = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_streams', '-show_format', '-of', 'json', film]));
  const seconds = Number(format.duration);
  say(v.width >= 1920 && v.height >= 1080, `film is at least 1920 x 1080 (${v.width} x ${v.height})`);
  say(v.r_frame_rate === '60/1', `film runs at 60 fps (${v.r_frame_rate})`);
  say(v.codec_name === 'h264' && v.pix_fmt === 'yuv420p', `film plays everywhere: H.264, yuv420p (${v.codec_name}, ${v.pix_fmt})`);
  say(seconds >= 18 && seconds <= 36, `film lasts 18 to 36 s (${seconds.toFixed(1)} s)`);
  say(mb(film) <= 25, `film is at most 25 MB (${mb(film).toFixed(1)} MB)`);
  const head = readFileSync(film);
  say(head.indexOf('moov') < head.indexOf('mdat'), 'film starts before it is fully loaded (faststart)');
  // A slower recording saved as 60 fps shows a frozen frame between two moving ones, again and again.
  const log = execFileSync('ffmpeg', ['-v', 'error', '-i', film, '-vf', 'scale=480:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  const moved = [...log.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const frozen = moved.filter((m, i) => i > 0 && i < moved.length - 1 && Math.min(moved[i - 1], moved[i + 1]) > 0.4 && m < Math.min(moved[i - 1], moved[i + 1]) / 4).length;
  const moving = moved.filter((m) => m > 0.4).length;
  say(frozen < moving * 0.1, `motion is really 60 fps (${frozen} frozen frames among ${moving} moving ones)`);
}

const loop = files.find((f) => /loop.*\.webp$/.test(f));
if (loop) {
  const bytes = readFileSync(join(media, loop));
  const times = [];
  for (let i = 12; i < bytes.length - 8;) { // walk the chunks; bytes 12 to 15 of a frame hold its duration
    const size = bytes.readUInt32LE(i + 4);
    if (bytes.toString('latin1', i, i + 4) === 'ANMF') times.push(bytes.readUIntLE(i + 8 + 12, 3));
    i += 8 + size + (size % 2);
  }
  const total = times.reduce((a, b) => a + b, 0) / 1000;
  say(mb(join(media, loop)) <= 10, `loop is at most 10 MB (${mb(join(media, loop)).toFixed(1)} MB)`);
  say(times.every((t) => t === 20), `loop runs at 50 fps, which browsers play as written (${(times.length / total).toFixed(0)} fps, ${total.toFixed(1)} s)`);
} else say(false, 'there is a README loop (loop.webp)');

for (const f of files.filter((f) => /-light\./.test(f))) if (!files.includes(f.replace('-light.', '-dark.'))) say(false, `${f} has a dark version`);
say(files.some((f) => /hero-light\./.test(f)) && files.some((f) => /hero-dark\./.test(f)), 'hero in light and dark');
say(files.filter((f) => /store\/\d+\./.test(f)).length >= 3, 'at least three store panels');

const texts = [];
if (readme) {
  const text = readFileSync(readme, 'utf8');
  texts.push([readme, text]);
  const links = [...text.matchAll(/(?:src|href|srcset)="([^"#]+)"|\]\(([^)#\s]+)\)/g)].map((m) => m[1] || m[2]).filter((l) => !/^(https?:|mailto:)/.test(l));
  const missing = links.filter((l) => !existsSync(join(dirname(readme), l)));
  say(!missing.length, `every link in ${readme} leads somewhere${missing.length ? `: ${missing.join(', ')}` : ''}`);
  const order = ['prefers-color-scheme: dark', '## Why', '## Demo', '## What it does', '## How it works'].map((part) => text.indexOf(part));
  say(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])), 'README order: hero, why, demo, what it does, how it works');
}
for (const word of (process.env.PRIVATE || '').split(',').filter(Boolean)) {
  const found = [...texts.map(([name, text]) => [name, text]), ...files.filter((f) => statSync(join(media, f)).isFile()).map((f) => [f, readFileSync(join(media, f), 'latin1')])]
    .filter(([, text]) => text.toLowerCase().includes(word.toLowerCase())).map(([name]) => name);
  say(!found.length, `a private word is not in the files or their metadata${found.length ? `: ${found.join(', ')}` : ''}`);
}
console.log(failed ? `\n${failed} to fix` : '\nAll measured checks pass. Now do the review by eye.');
process.exitCode = failed ? 1 : 0;
