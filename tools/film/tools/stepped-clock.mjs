// Films a web page frame by frame. The page's clock only moves when we say so, which makes every
// frame land on time however long it takes to render. Works for requestAnimationFrame libraries,
// CSS transitions, CSS animations and timers. Only the network stays real.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const clock = () => {
  let now = 0;
  let id = 0;
  let queue = new Map();
  const epoch = Date.now();
  window.requestAnimationFrame = (callback) => (queue.set(++id, callback), id);
  window.cancelAnimationFrame = (handle) => queue.delete(handle);
  performance.now = () => now;
  Date.now = () => epoch + now;
  // Timers run on film time too, so a toast or a countdown stays as long as it does for a person.
  const real = window.setTimeout.bind(window);
  const timers = new Map();
  const timer = (every) => (callback, wait = 0, ...args) => (timers.set(++id, { at: now + Math.max(Number(wait) || 0, 1), every: every && Math.max(wait, 1), run: () => (typeof callback === 'function' ? callback(...args) : 0) }), id);
  window.setTimeout = timer(false);
  window.setInterval = timer(true);
  window.clearTimeout = window.clearInterval = (handle) => { timers.delete(handle); };
  window.__jump = (ms) => { now += ms; };
  const held = new WeakSet();
  window.__step = (ms) => {
    now += ms;
    for (const [handle, entry] of [...timers].sort((a, b) => a[1].at - b[1].at)) {
      if (entry.at > now || !timers.has(handle)) continue;
      if (entry.every) entry.at = now + entry.every; else timers.delete(handle);
      entry.run();
    }
    const due = [...queue.values()];
    queue = new Map();
    for (const callback of due) callback(now);
    for (const animation of document.getAnimations()) {
      if (!held.has(animation)) {
        held.add(animation);
        animation.pause();
        animation.currentTime = 0;
      }
      const end = animation.effect.getComputedTiming().endTime;
      const next = animation.currentTime + ms;
      if (next >= end) animation.finish();
      else animation.currentTime = next;
    }
    // Let React commit what the callbacks asked for before the picture is taken.
    return new Promise((done) => real(() => done(scrollY), 0));
  };
};

export class Camera {
  constructor(page, cdp, fps) {
    Object.assign(this, { page, cdp, fps, frame: 0, dir: null, touch: null, touches: [], follower: null, speed: 1 });
  }

  static async open(context, url, { fps = 60, css = '' } = {}) {
    const page = await context.newPage();
    await page.addInitScript(clock);
    if (css) {
      await page.addInitScript((text) => addEventListener('DOMContentLoaded', () => {
        const style = document.createElement('style');
        style.textContent = text;
        document.head.append(style);
      }), css);
    }
    await page.goto(url);
    const camera = new Camera(page, await context.newCDPSession(page), fps);
    // Asked once: after the first picture the page reports 1.
    camera.scale = await page.evaluate(() => devicePixelRatio);
    return camera;
  }

  /** Move time on without taking pictures. */
  async skip(seconds) {
    for (let i = 0; i < seconds * this.fps; i++) await this.page.evaluate((ms) => window.__step(ms), 1000 / this.fps);
  }

  /** Wait in real time for something from the network; no film time passes. */
  until(predicate, argument) {
    return this.page.waitForFunction(predicate, argument, { polling: 30, timeout: 15000 });
  }

  start(dir) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    Object.assign(this, { dir, frame: 0, touches: [] });
  }

  /** One picture at full device resolution. */
  async picture(format = 'jpeg', y = null) {
    const { width, height } = this.page.viewportSize();
    const top = y ?? (await this.page.evaluate(() => scrollY));
    const quality = format === 'jpeg' ? { quality: 93 } : {};
    // Without `clip` the picture comes back at one pixel per CSS pixel, whatever the device scale is.
    const { data } = await this.cdp.send('Page.captureScreenshot', { format, ...quality, optimizeForSpeed: format === 'jpeg', clip: { x: 0, y: top, width, height, scale: this.scale } });
    return Buffer.from(data, 'base64');
  }

  async shoot() {
    const y = await this.page.evaluate((ms) => window.__step(ms), (this.speed * 1000) / this.fps);
    writeFileSync(`${this.dir}/${String(this.frame++).padStart(4, '0')}.jpg`, await this.picture('jpeg', y));
    this.touches.push(this.touch && [...this.touch]);
    // A second phone that films the same moment stays on the same frame.
    await this.follower?.shoot();
  }

  stop() {
    writeFileSync(`${this.dir}/take.json`, JSON.stringify({ frames: this.frame, touches: this.touches }));
    this.dir = null;
  }

  async hold(seconds) {
    for (let i = 0; i < Math.round(seconds * this.fps); i++) await this.shoot();
  }

  async tap(locator) {
    const box = await locator.boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await this.page.mouse.move(x, y);
    this.touch = [x, y];
    await this.page.mouse.down();
    await this.hold(0.1);
    await this.page.mouse.up();
    this.touch = null;
  }

  /** Drag along a path, `ease` maps 0..1 to 0..1. */
  async drag([x0, y0], [x1, y1], seconds, ease = (t) => t) {
    await this.page.mouse.move(x0, y0);
    this.touch = [x0, y0];
    await this.page.mouse.down();
    const frames = Math.round(seconds * this.fps);
    for (let i = 1; i <= frames; i++) {
      const t = ease(i / frames);
      this.touch = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      await this.page.mouse.move(...this.touch);
      await this.shoot();
    }
    await this.page.mouse.up();
    this.touch = null;
  }
}
