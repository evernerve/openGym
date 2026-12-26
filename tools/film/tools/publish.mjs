// Turns out/ into the small files a README shows, in docs/media/.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import project from '../project.js';

const M = process.env.MEDIA || '../../docs/media';
const ff = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' });
const webp = (from, to, ...how) => ff('-i', from, '-c:v', 'libwebp', ...how, to);
mkdirSync(`${M}/store`, { recursive: true });
mkdirSync(`${M}/diagrams`, { recursive: true });

if (existsSync('out/film.mp4')) {
  ff('-i', 'out/film.mp4', '-vf', 'scale=1920:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', '-an', `${M}/film.mp4`);
  // 50 fps is the fastest rate browsers play as written. Plain libwebp stores every frame whole:
  // libwebp_anim leaves blocky patches in soft backgrounds.
  const cuts = project.loop.map(([from, to], i) => `[0]trim=${from}:${to},setpts=PTS-STARTPTS[v${i}]`).join(';');
  const joined = `${project.loop.map((_, i) => `[v${i}]`).join('')}concat=n=${project.loop.length},fps=50,scale=900:-2:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601`;
  ff('-i', 'out/film.mp4', '-filter_complex', `${cuts};${joined}`, '-c:v', 'libwebp', '-quality', '64', '-compression_level', '5', '-loop', '0', '-an', `${M}/loop.webp`);
}
for (const name of ['hero-light', 'hero-dark']) webp(`out/stills/${name}.png`, `${M}/${name}.webp`, '-quality', '90');
for (const file of readdirSync('out/stills/store')) webp(`out/stills/store/${file}`, `${M}/store/${file.replace('.png', '.webp')}`, '-vf', 'scale=860:-2:flags=lanczos', '-quality', '88');
for (const file of existsSync('out/diagrams') ? readdirSync('out/diagrams') : []) webp(`out/diagrams/${file}`, `${M}/diagrams/${file.replace('.png', '.webp')}`, '-lossless', '1');
ff('-i', 'out/stills/social-preview.png', '-q:v', '2', `${M}/social-preview.jpg`); // GitHub's upload takes no WebP
