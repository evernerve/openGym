// Draws the hero, the store panels and the social preview into out/stills.
//   node tools/stills.mjs [only these, e.g. hero-dark,store/2]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { overflow } from './overflow.mjs';
import { serve } from './server.mjs';

const only = process.argv[2]?.split(',');
const panels = 6;
const jobs = [
  ['hero', 'hero-light', 2000, 900, 'light'],
  ['hero', 'hero-dark', 2000, 900, 'dark'],
  ['social', 'social-preview', 1280, 640],
  ...Array.from({ length: panels }, (_, i) => [`store-${i + 1}`, `store/${i + 1}`, 1290, 2796]),
].filter(([, name]) => !only || only.includes(name));

mkdirSync('out/stills/store', { recursive: true });
const { url, close } = await serve();
const browser = await chromium.launch();
await Promise.all(jobs.map(async ([view, name, width, height, theme = 'light']) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`${url}/stills.html?view=${view}&theme=${theme}`);
  await page.waitForFunction(() => window.ready);
  await overflow(page, name, '.big, .small');
  await page.screenshot({ path: `out/stills/${name}.png`, omitBackground: true });
}));
await browser.close();
close();
console.log(`out/stills: ${jobs.length} pictures`);
