// Draws every page in diagrams/ at twice its size, in light and dark, into out/diagrams.
//   node tools/diagrams.mjs [only these] [themes]     e.g. node tools/diagrams.mjs panels light,blueprint
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { overflow } from './overflow.mjs';
import { serve } from './server.mjs';

const [only, themes = 'light,dark'] = process.argv.slice(2);
const names = only?.split(',') ?? readdirSync('diagrams').filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
mkdirSync('out/diagrams', { recursive: true });
const { url, close } = await serve();
const browser = await chromium.launch();
for (const name of names) {
  const [width, height] = readFileSync(`diagrams/${name}.html`, 'utf8').match(/<!--\s*(\d+)x(\d+)/).slice(1).map(Number);
  for (const theme of themes.split(',')) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    page.on('pageerror', (error) => { throw error; });
    // Set before the page's own script runs, which picks its colours by theme.
    await page.addInitScript((t) => new MutationObserver((_, watch) => { if (document.documentElement) { document.documentElement.dataset.theme = t; watch.disconnect(); } }).observe(document, { childList: true }), theme);
    await page.goto(`${url}/diagrams/${name}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await overflow(page, `${name}-${theme}`, 'h1, .lead, .node, .note');
    await page.screenshot({ path: `out/diagrams/${name}-${theme}.png` });
    await page.close();
  }
}
await browser.close();
close();
console.log(`out/diagrams: ${names.join(', ')}`);
