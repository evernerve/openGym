// The film: one workout, from the last plate to the next plan. Every picture is a function of the time `t`.
import project from './project.js';
import { clamp, el, Headline, into, loadScreens, mark, mix, out, Phone, ready, setImage, show, span, spring } from './lib/kit.js';

await document.fonts.load('700 100px Inter'); await document.fonts.load('500 40px Inter');
const stage = document.getElementById('stage');
const layer = (style = '') => el(stage, 'div', 'layer', '', style);
await loadScreens(['tick', 'type', 'superset', 'finish', 'charts', 'copy', 'paste'].map((take) => ({ take })));

// ---- when things happen ----
const REMEMBER = 3.25, TICK = 5.25, TYPE = 8.55, SUPER = 12.05, DONE = 14.85, CLIMB = 18.85, CLAUDE = 21.75, SAY = 26.55, END = 28.75;
const LOGO = END + 4.55;

// ---- the barbell, drawn beforehand by 3d/bar.py ----
const draft = new URLSearchParams(location.search).get('draft');
class Shot {
  constructor(parent, name, seconds, style) { Object.assign(this, { name, last: Math.round(seconds * 60) - 1 }); this.img = el(parent, 'img', 'shot', '', style); }
  at(s) {
    const f = clamp(Math.round(s * 60), 0, this.last);
    setImage(this.img, draft ? `content/3d/draft/${this.name}/${String(Math.floor(f / 10) * 10).padStart(4, '0')}.png` : `content/3d/${this.name}/${String(f).padStart(4, '0')}.png`);
  }
}
const full = 'inset:0;width:1920px;height:1080px';

// ---- 1: a little more than last time ----
const open = layer('background:#000');
const bar = new Shot(open, 'open', 3.6, full);
const before = new Headline(open, ['75 last time.'], 'left:1150px;top:128px;font-size:116px;color:#fff');
const today = new Headline(open, ['77.5 today.'], 'left:1150px;top:250px;font-size:116px;color:var(--a)');
function sceneOpen(t) {
  if (!show(open, t < REMEMBER + 0.9)) return;
  bar.at(t);
  before.at(t, 0.9, REMEMBER - 0.15); today.at(t, 1.95, REMEMBER - 0.1);
  const away = span(t, REMEMBER - 0.1, REMEMBER + 0.75);
  bar.img.style.transform = `translateX(${-away * 420}px) scale(${1 + away * 0.12})`;
  bar.img.style.opacity = span(t, 0, 0.5) * (1 - away);
}

// ---- the phone and everything it does ----
const app = layer();
const glow = el(app, 'div', 'layer');
const load = new Shot(app, 'load', 3.2, 'left:900px;top:330px;width:1090px;height:991px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 22%)');
const giant = el(app, 'div', 'at big', 'Done.', 'font-size:400px;color:#fff;letter-spacing:-.06em;top:19%');
const phone = new Phone(app);
const flying = el(app, 'div', 'layer', '', 'perspective:2600px');

const at = (from, side, rest = {}) => ({ from, x: side * 440, y: 0, scale: 0.6, ry: side * -14, rz: 0, ...rest });
const poses = [at(REMEMBER, -1, { scale: 0.66, y: 60 }), at(TICK, 1, { scale: 0.66, y: 60 }), at(TYPE, -1), at(SUPER, 1), at(DONE, 0, { scale: 0.66, y: 400 }), at(CLIMB, 1, { scale: 0.64, y: 30 }), at(CLAUDE, 1, { ry: -18 })];
const plays = [ // from this moment, this screen, from this second of the take
  [REMEMBER, 'tick', 0, true], [TICK + 0.25, 'tick', 0.08], [TYPE + 0.3, 'type', 0.05], [SUPER + 0.3, 'superset', 0.2],
  [DONE + 0.2, 'finish', 0.12], [CLIMB + 0.3, 'charts', 0.12], [CLAUDE + 0.2, 'copy', 0.2], [CLAUDE + 2.85, 'paste', 0.1],
];
function scenePhone(t) {
  if (!show(app, t > REMEMBER - 0.35 && t < SAY + 0.5)) return;
  let i = poses.findLastIndex((p) => t >= p.from); i = Math.max(i, 0);
  const now = poses[i], old = poses[i - 1] ?? { ...now, y: 1250, ry: 32, rz: -7 };
  const go = i ? span(t, now.from - 0.0, now.from + 0.85) : spring(t, REMEMBER - 0.3, 75, 16);
  const leave = span(t, SAY - 0.35, SAY + 0.4, into);
  const drift = clamp(t - now.from, 0, 6);
  const p = Object.fromEntries(['x', 'y', 'scale', 'ry', 'rz'].map((k) => [k, mix(old[k], now[k], go)]));
  // Between two scenes the phone swings through the middle, a little nearer to us.
  const swing = i ? Math.sin(Math.PI * go) : 0;
  const turn = i === 3 ? -360 * (1 - go) : 0;
  const [, take, from, hold] = plays.findLast(([s]) => t >= s) ?? plays[0];
  const since = plays.findLast(([s]) => t >= s)?.[0] ?? REMEMBER;
  phone.play({ take, from }, hold ? 0 : t - since);
  // New screens come in by a wipe from below while the phone moves, never by a jump.
  phone.place({ ...p, y: p.y + leave * 1300 + Math.sin(t * 1.1) * 4, scale: p.scale + drift * 0.004 + swing * 0.02, ry: p.ry + turn + drift * 1.1, rx: i ? swing * 4 : mix(12, 0, go) });
  const warm = span(t, DONE + 1.6, DONE + 2.3) * (1 - span(t, CLIMB - 0.2, CLIMB + 0.4));
  const green = span(t, TICK + 0.7, TICK + 1.0) * (1 - span(t, TICK + 1.7, TICK + 2.5));
  const gx = 960 + p.x;
  glow.style.opacity = span(t, REMEMBER - 0.2, REMEMBER + 0.5);
  glow.style.background = `radial-gradient(900px 780px at ${gx}px 560px, rgb(31 143 255 / ${(0.34 - warm * 0.3 - green * 0.2) * (1 - leave) * go}), transparent), radial-gradient(1200px 900px at ${gx}px 480px, rgb(255 159 28 / ${warm * 0.26}), transparent), radial-gradient(900px 780px at ${gx}px 480px, rgb(48 209 88 / ${green * 0.34}), transparent), radial-gradient(1500px 1100px at 50% 50%, #0b1220, #050709)`;
  sceneLoad(t); sceneDone(t); sceneFlying(t, p);
}

// ---- 2: last time stands beside today ----
const L = 'left:1010px', R = 'left:130px';
const words = (lines, style, colour) => { const w = new Headline(stage, lines, style); return colour ? w.colour(-1, `var(--${colour})`) : w; };
const remember = words(['It remembers.', 'You lift.'], `${L};top:392px;font-size:138px`).fit(800);
const row = el(flying, 'div', 'chip', '<div></div>', 'width:760px;height:104px;margin:-52px 0 0 -380px;overflow:hidden;border-radius:30px');
// The first set of the workout, cut from the recorded screen (393 x 852 points, three pixels each).
Object.assign(row.firstChild.style, { position: 'absolute', inset: '0', background: `url(content/screens/workout.jpg) ${-9 * 2.02}px ${-220.5 * 2.02}px / ${393 * 2.02}px auto` });

// ---- 3: lift, tick, rest ----
const beats = [
  [words(['Lift.'], `${R};top:236px;font-size:210px`), TICK + 0.35],
  [words(['Tick.'], `${R};top:440px;font-size:210px`, 'b'), TICK + 0.72],
  [words(['Rest.'], `${R};top:644px;font-size:210px`, 'a'), TICK + 1.75],
];

// ---- 4: the bar loads itself ----
const typeIt = words(['Type 80.'], `${L};top:96px;font-size:128px`);
const loadIt = words(['Load 25 and 5.'], `${L};top:228px;font-size:128px`, 'a').fit(840);
function sceneLoad(t) {
  if (!show(load.img, t > TYPE + 0.2 && t < SUPER + 0.6)) return;
  load.at(t - TYPE - 1.85);
  const come = spring(t, TYPE + 0.25, 60, 15), gone = span(t, SUPER - 0.15, SUPER + 0.5, into);
  load.img.style.transform = `translateX(${(1 - come) * 700 + gone * 1100}px)`;
  load.img.style.opacity = come;
}

// ---- 5: supersets ----
const back = words(['Back to back?', 'Tick them.'], `${R};top:384px;font-size:138px`, 'a').fit(860);

// ---- 6: done ----
const COLOURS = ['#1F8FFF', '#30D158', '#FFD60A', '#FF9F0A', '#BF5AF2', '#FF375F'];
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const confetti = Array.from({ length: 130 }, (_, i) => ({ x: rnd() * 2100 - 90, y: -60 - rnd() * 900, v: 380 + rnd() * 330, sway: rnd() * 6, spin: rnd() * 9 - 4.5, z: rnd(),
  node: el(app, 'div', '', '', `position:absolute;width:${14 + rnd() * 12}px;height:${i % 3 ? 26 : 16}px;border-radius:5px;background:${COLOURS[i % 6]}`) }));
function sceneDone(t) {
  const from = DONE + 2.0, s = t - from, live = t > from - 0.05 && t < CLIMB + 0.8;
  if (show(giant, live)) {
    const gone = span(t, CLIMB - 0.15, CLIMB + 0.3, into);
    giant.style.transform = `translate(-50%, -50%) scale(${mix(0.6, 1, spring(t, from, 120, 15)) + s * 0.012})`;
    giant.style.opacity = clamp(s / 0.12) * (1 - gone);
  }
  for (const c of confetti) {
    if (!show(c.node, live)) continue;
    c.node.style.transform = `translate(${c.x + Math.sin(s * 1.6 + c.sway) * 46}px, ${c.y + c.v * s}px) rotate(${c.spin * s}rad) rotateX(${s * 5 + c.sway}rad) scale(${0.7 + c.z * 0.9})`;
    c.node.style.opacity = 1 - span(t, CLIMB - 0.1, CLIMB + 0.6);
  }
}

// ---- 7: twelve weeks ----
const climb = words(['Watch it climb.'], `${R};top:96px;font-size:138px`).fit(900);
const chart = el(stage, 'div', '', '', 'position:absolute;left:130px;top:390px;width:860px;height:560px');
const [CW, CH] = [820, 430];
const px = (i) => (i / (project.climb.length - 1)) * CW, py = (kg) => CH - ((kg - 55) / 20) * CH + 40;
const line = project.climb.map((kg, i) => `${px(i)},${py(kg)}`);
chart.innerHTML = `<svg width="900" height="560" style="overflow:visible"><defs><linearGradient id="under" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F8FFF" stop-opacity=".34"/><stop offset="1" stop-color="#1F8FFF" stop-opacity="0"/></linearGradient><clipPath id="so-far"><rect x="-30" y="-200" width="0" height="900"/></clipPath></defs>
<g clip-path="url(#so-far)"><path d="M${line.join('L')}L${CW},${CH + 60}L0,${CH + 60}z" fill="url(#under)"/><path d="M${line.join('L')}" fill="none" stroke="#1F8FFF" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/></g><circle r="17" fill="#fff"/></svg>
<div class="big" style="left:0;top:0;font-size:74px;color:#fff"></div><div class="small" style="left:0;top:512px;font-size:28px;color:#8C949E">Bench press, best set of each week. Sample data.</div>`;
const [grow, dot, kilos] = [chart.querySelector('rect'), chart.querySelector('circle'), chart.querySelector('.big')];
function sceneClimb(t) {
  climb.at(t, CLIMB + 0.4, CLAUDE - 0.1);
  if (!show(chart, t > CLIMB + 0.5 && t < CLAUDE + 0.3)) return;
  const p = span(t, CLIMB + 0.75, CLIMB + 2.2), f = p * (project.climb.length - 1), i = Math.min(Math.floor(f), project.climb.length - 2);
  const kg = mix(project.climb[i], project.climb[i + 1], f - i), x = p * CW;
  grow.setAttribute('width', x + 30); dot.setAttribute('cx', x); dot.setAttribute('cy', py(kg));
  kilos.textContent = `${project.climb[Math.min(Math.round(f), project.climb.length - 1)]} kg`;
  kilos.style.transform = `translate(${Math.min(x - 60, CW - 190)}px, ${py(kg) - 118}px)`;
  chart.style.opacity = span(t, CLIMB + 0.5, CLIMB + 0.85) * (1 - span(t, CLAUDE - 0.1, CLAUDE + 0.25));
  chart.style.transform = `translateY(${-span(t, CLAUDE - 0.1, CLAUDE + 0.3, into) * 60}px)`;
}

// ---- 8: out to Claude, and back ----
const showIt = words(['Show Claude.'], `${R};top:176px;font-size:138px`);
const getIt = words(['Get the next one.'], `${R};top:318px;font-size:138px`, 'a').fit(960);
const note = el(stage, 'div', 'small', 'Sample answer', `left:138px;top:950px;font-size:28px;color:#8C949E`);
const sent = el(flying, 'div', 'chip', `<b style="font-size:38px;letter-spacing:-.03em">Push Day, 9 Nov</b><div style="margin-top:16px;font:500 29px/1.5 Inter;color:#A9B1AB;letter-spacing:-.015em">Bench press: 75x8, 75x8, 75x8, 75x8<br>Incline press: 55x10, 55x10, 55x10</div>`, 'width:640px;padding:36px 40px;margin:-110px 0 0 -320px');
const file = el(flying, 'div', 'chip', `<div style="display:flex;gap:28px;align-items:center"><div style="width:96px;height:96px;flex:none">${project.icon}</div><div><b style="font-size:40px;letter-spacing:-.03em">push-day.colossus</b><div style="margin-top:8px;font:500 29px/1.3 Inter;color:#A9B1AB">Bench press: 77.5x8, four sets</div></div></div>`, 'width:660px;padding:32px 36px;margin:-80px 0 0 -330px');
function sceneFlying(t, p) {
  if (show(row, t > REMEMBER + 0.4 && t < TICK + 0.1)) {
    // The set leaves the screen towards us and goes back into its place.
    const o = spring(t, REMEMBER + 0.45, 90, 15) * (1 - span(t, TICK - 0.35, TICK + 0.05));
    row.style.transform = `translate3d(${p.x + 34 * o}px, ${(248 - 426) * 2 * p.scale + p.y}px, ${1 + o * 190}px) rotateY(${mix(p.ry + 1, 4, o)}deg) scale(${mix(p.scale / 1.01, 1.0, o)})`;
    row.style.opacity = clamp(o * 6);
  }
  if (show(sent, t > CLAUDE + 1.3 && t < CLAUDE + 2.6)) {
    const o = spring(t, CLAUDE + 1.3, 80, 15), gone = span(t, CLAUDE + 1.75, CLAUDE + 2.2, into);
    sent.style.transform = `translate3d(${mix(p.x, -470, o) - gone * 1100}px, ${mix(60, 200, o)}px, ${o * 120}px) rotateZ(${mix(0, -4, o) - gone * 10}deg) rotateY(${mix(p.ry, 6, o)}deg) scale(${mix(0.5, 1, o)})`;
    sent.style.opacity = clamp(o * 5);
  }
  if (show(file, t > CLAUDE + 2.1 && t < CLAUDE + 3.4)) {
    const o = spring(t, CLAUDE + 2.1, 95, 16), in_ = span(t, CLAUDE + 2.8, CLAUDE + 3.25, into);
    file.style.transform = `translate3d(${mix(mix(-1500, -450, o), p.x, in_)}px, ${mix(200, 40, in_)}px, ${(1 - in_) * 120}px) rotateZ(${mix(mix(-14, 3, o), 0, in_)}deg) scale(${mix(1, 0.4, in_)})`;
    file.style.opacity = 1 - clamp((in_ - 0.8) * 5);
  }
}

// ---- 9: the claim ----
const say = project.statement.map((l, i, all) => words([l], `left:0;right:0;text-align:center;top:${540 - all.length * 86 + i * 172}px;font-size:160px`, i === all.length - 1 ? 'a' : ''));

// ---- 10: the end of the bar becomes the mark ----
const end = layer('background:#000');
const around = new Shot(end, 'end', 5.2, full);
const quote = new Headline(end, ['Nobody carved', 'a colossus in', 'one afternoon.'], 'left:1040px;top:120px;font-size:112px;color:#fff');
const logo = mark(end, 'position:absolute;left:50%;top:50%;width:380px;height:380px;margin:-190px 0 0 -190px');
const title = new Headline(end, [project.name], 'left:0;right:0;text-align:center;top:574px;font-size:200px');
const centred = (text, top, size, colour) => el(end, 'div', 'small', text, `left:0;right:0;text-align:center;top:${top}px;font-size:${size}px;color:${colour}`);
const promise = centred(project.promise, 806, 46, '#B9C0C8');
const facts = centred('Based on openGym by Duarte Santos. Open source, AGPL-3.0.', 972, 28, '#858D96');
// Where the mark is in the last picture of the barbell: height in pixels, centre.
const CAP = { size: 720 / 340 * 380, x: 0, y: 0 };
function sceneEnd(t) {
  if (!show(end, t > END - 0.05)) return;
  around.at(t - END);
  quote.at(t, END + 0.3, END + 2.45);
  const gone = span(t, LOGO, LOGO + 0.55);
  around.img.style.opacity = span(t, END - 0.05, END + 0.45) * (1 - gone);
  show(logo, t > LOGO - 0.12);
  const k = span(t, LOGO + 0.05, LOGO + 0.85);
  logo.style.opacity = clamp((t - LOGO + 0.12) / 0.2);
  logo.style.transform = `translate(${mix(CAP.x, 0, k)}px, ${mix(CAP.y, -176, k)}px) scale(${mix(CAP.size / 380, 0.86, k)})`;
  title.at(t, LOGO + 0.5, 99);
  promise.style.opacity = span(t, LOGO + 0.95, LOGO + 1.4);
  promise.style.transform = `translateY(${(1 - spring(t, LOGO + 0.9, 120, 20)) * 30}px)`;
  facts.style.opacity = span(t, LOGO + 1.3, LOGO + 1.8);
}

window.DURATION = LOGO + 2.7;
window.render = async (t) => {
  sceneOpen(t); scenePhone(t);
  remember.at(t, REMEMBER + 0.3, TICK - 0.15);
  for (const [w, from] of beats) w.at(t, from, TYPE - 0.15);
  typeIt.at(t, TYPE + 0.75, SUPER - 0.15); loadIt.at(t, TYPE + 2.0, SUPER - 0.1);
  back.at(t, SUPER + 0.45, DONE - 0.1);
  sceneClimb(t);
  showIt.at(t, CLAUDE + 0.45, SAY - 0.4); getIt.at(t, CLAUDE + 2.2, SAY - 0.35);
  if (show(note, t > CLAUDE + 2.1 && t < SAY)) note.style.opacity = span(t, CLAUDE + 2.2, CLAUDE + 2.5) * (1 - span(t, SAY - 0.4, SAY - 0.1));
  say.forEach((w, i) => w.at(t, SAY + 0.2 + i * 0.4, END - 0.25));
  sceneEnd(t);
  await ready();
};
await window.render(0);
window.ready = true;
