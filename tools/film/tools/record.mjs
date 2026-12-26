// Plays the real app and saves each take as numbered frames: node tools/record.mjs [only these]
import { openApp } from './app.mjs';
import { seed } from './seed.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const DPR = Number(process.env.DPR || 3), OUT = process.env.OUT || 'content/takes', PIC = process.env.PIC || 'content/screens';
// Every number on screen comes from the app's own demo profile. The "answer from Claude" is a sample.
mkdirSync(OUT, { recursive: true }); mkdirSync(PIC, { recursive: true });
const PLAN = '{"gymplan":1,"template":"Push Day","unit":"kg","note":"All four sets reached 8, so 2.5 kg more.","exercises":[{"id":"0025","rest":150,"sets":["40x5w","77.5x8","77.5x8","77.5x8","77.5x8"]},{"id":"0047","sets":["57.5x10","57.5x10","57.5x10"]}]}';
const takes = {
  async tick(c, P) {
    await start(c, P); await still(c, 'workout');
    c.start(`${OUT}/tick`); await c.hold(0.5);
    await c.tap(P.locator('.chk').first()); await c.hold(1.05); await still(c, 'tick');
    c.speed = 51.5; await c.hold(1.7); c.speed = 1; await c.hold(1.8); c.stop();
  },
  async type(c, P) {
    await start(c, P); c.start(`${OUT}/type`); await c.hold(0.45);
    await c.tap(P.locator('input').first()); await c.hold(0.5);
    await c.tap(key(P, '8')); await c.hold(0.22); await c.tap(key(P, '0')); await c.hold(0.4); await still(c, 'type'); await c.hold(2.2); c.stop();
  },
  async superset(c, P) {
    await start(c, P); c.start(`${OUT}/superset`); await c.hold(0.35);
    await c.tap(P.getByRole('button', { name: 'More, Barbell Bench Press' })); await c.hold(0.55);
    await c.tap(P.getByText('Superset', { exact: true })); await c.hold(0.6);
    await c.tap(P.getByText('Dumbbell Lateral Raise').last()); await c.hold(0.4); await still(c, 'superset-pick');
    await c.tap(P.getByRole('button', { name: 'Done' })); await c.hold(1.7); c.stop(); await still(c, 'superset');
  },
  async finish(c, P) {
    await start(c, P); await c.skip(1);
    for (let i = 0; i < 18; i++) { await P.evaluate(() => [...document.querySelectorAll('.chk')].find((e) => !/\bon\b/.test(e.className))?.click()); await c.skip(0.3); }
    await P.evaluate(() => window.__jump(58 * 60000)); await c.settle(4); await P.getByRole('button', { name: 'Dismiss' }).click().catch(() => {}); await c.settle();
    await P.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await c.settle();
    c.start(`${OUT}/finish`); await c.hold(0.35);
    await c.tap(P.locator('.chk').last()); await c.hold(0.75);
    await c.tap(P.getByRole('button', { name: 'Finish workout' }).last()); await c.hold(0.5);
    
    await c.hold(4.5); c.stop(); await still(c, 'finish');
  },
  async charts(c, P) {
    await start(c, P); await P.locator('.exname').first().click(); await c.settle(); await tab(P, 'History').click(); await c.settle(); await still(c, 'ex-history');
    c.start(`${OUT}/charts`); await c.hold(0.4); await c.tap(tab(P, 'Charts')); await c.hold(2); c.stop(); await still(c, 'charts');
    await tab(P, 'Records').click(); await c.settle(); await still(c, 'records'); await tab(P, 'About').click(); await c.settle();
  },
  async claude(c, P) {
    await P.locator('[data-tour="tab-history"]').click(); await c.settle(); await still(c, 'history');
    await P.evaluate(() => scrollTo(0, 612)); await c.settle();
    c.start(`${OUT}/copy`); await c.hold(0.4); await c.tap(P.locator('.iconbtn').nth(4)); await c.hold(0.6);
    await c.tap(P.getByText('Copy for Claude')); await c.hold(1.6); c.stop();
    writeFileSync(`${PIC}/copied.txt`, await P.evaluate(() => window.__copied || ''));
    await c.skip(4); await P.locator('[data-tour="tab-workout"]').click(); await c.settle();
    await P.getByRole('button', { name: /claude/i }).first().click(); await c.settle();
    c.start(`${OUT}/paste`); await c.hold(0.3); await P.locator('textarea').evaluate((e) => e.blur()); await P.locator('textarea').fill(PLAN); await P.locator('textarea').evaluate((e) => { e.blur(); e.scrollTop = 0; });
    await c.hold(1.2); await still(c, 'paste'); await c.tap(P.getByRole('button', { name: 'Start workout' }).last()); await c.hold(1.6); c.stop();
  },
  async tabs(c, P) {
    await still(c, 'home');
    for (const n of ['profile', 'library', 'stats']) { await P.locator(`[data-tour="tab-${n}"]`).click(); await c.settle(); await still(c, n); }
  },
};
const key = (P, n) => P.locator('button:visible', { hasText: new RegExp(`^${n}$`) }).last();
const tab = (P, n) => P.getByText(n, { exact: true }).last();
const start = async (c, P) => { await P.getByText('Push Day').first().click(); await c.settle(); };
const still = async (c, name) => writeFileSync(`${PIC}/${name}.jpg`, await c.picture('jpeg'));
const only = process.argv[2]?.split(',') ?? Object.keys(takes);
const work = [...only];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let name; (name = work.shift());) {
    const c = await openApp({ dpr: DPR, now: '2026-11-16T17:40:00', patch: seed });
    c.page.setDefaultTimeout(8000); c.page.on('pageerror', (e) => console.log(name, 'page error', e.message));
    try { await c.settle(); await takes[name](c, c.page); console.log('ok', name); } catch (e) { console.log('FAIL', name, String(e).slice(0, 400)); writeFileSync(`/tmp/ex/fail-${name}.png`, await c.picture('png')); }
    await c.close();
  }
}));
