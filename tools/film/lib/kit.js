// Building blocks for the film and the stills. Nothing in here knows the project: that is project.js.
import project from '../project.js';

document.documentElement.style.setProperty('--a', project.a);
document.documentElement.style.setProperty('--b', project.b);

// ---- time ----
export const FPS = 60;
export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;
export const inOut = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
export const out = (t) => 1 - (1 - t) ** 4;
export const into = (t) => t ** 3;
/** 0 to 1 between two moments. */
export const span = (t, from, to, ease = inOut) => ease(clamp((t - from) / (to - from)));
/** A spring that starts at `from` and settles at 1. For things that arrive. */
export const spring = (t, from, stiffness = 190, damping = 19) => {
  const s = t - from;
  if (s <= 0) return 0;
  const w = Math.sqrt(stiffness);
  const z = damping / (2 * w);
  if (z >= 1) return 1 - Math.exp(-w * s) * (1 + w * s);
  const d = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * s) * (Math.cos(d * s) + ((z * w) / d) * Math.sin(d * s));
};

// ---- elements ----
export const el = (parent, tag, className = '', html = '', style = '') => {
  const node = document.createElement(tag);
  node.className = className;
  if (html) node.innerHTML = html;
  node.style.cssText = style;
  parent.append(node);
  return node;
};
export const show = (node, visible) => ((node.style.display = visible ? '' : 'none'), visible);
export const mark = (parent, style) => el(parent, 'div', 'mark', project.mark, style);

const decoding = [];
export const setImage = (img, src) => {
  if (img.dataset.src === src) return;
  img.dataset.src = src;
  img.src = src;
  decoding.push(img.decode().catch(() => { throw new Error(`missing picture: ${src}`); }));
};
/** Resolves once every picture asked for so far is ready to be drawn. */
export const ready = () => Promise.all(decoding.splice(0));

export const photo = (parent, name, w, h) => {
  const img = el(parent, 'img', 'photo', '', `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`);
  setImage(img, `content/photos/${name}.jpg`);
  return img;
};

/** A photo as light: blurred until only its colours are left, dark towards the edges. Blurred once, small. */
export const ambient = async (parent, name, { strength = 1, place = '50% 45%', edge = 0.82, size: [w, h] = [480, 270], blur = 34 } = {}) => {
  const image = new Image();
  image.src = `content/photos/${name}.jpg`;
  await image.decode();
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w, h];
  const pen = canvas.getContext('2d');
  pen.filter = `blur(${blur}px) saturate(1.5)`;
  // Drawn larger than the canvas, so that the blur does not fade out at the edges.
  const zoom = Math.max((w + blur * 5) / image.width, (h + blur * 5) / image.height);
  pen.drawImage(image, (w - image.width * zoom) / 2, (h - image.height * zoom) / 2, image.width * zoom, image.height * zoom);
  return el(parent, 'div', 'layer', '', `background:radial-gradient(80% 105% at ${place}, rgb(8 12 10 / ${1 - strength}), rgb(8 12 10 / ${edge})), url(${canvas.toDataURL()}) center / cover`);
};

const STATUS = `<span>9:41</span><svg width="118" height="26" viewBox="0 0 118 26" fill="#fff"><rect x="0" y="16" width="6" height="9" rx="2"/><rect x="9" y="11" width="6" height="14" rx="2"/><rect x="18" y="6" width="6" height="19" rx="2"/><rect x="27" y="1" width="6" height="24" rx="2"/><rect x="62" y="2" width="46" height="22" rx="7" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4"/><rect x="66" y="6" width="38" height="14" rx="4"/><rect x="111" y="9" width="4" height="8" rx="2" fill-opacity=".5"/></svg>`;
const takes = {};
/** Screens are pictures (`'today'`) or moments of a recorded take (`{ take: 'swipe', from: 0.5 }`). */
export async function loadScreens(screens) {
  for (const { take } of screens) if (take) takes[take] ??= await fetch(`content/takes/${take}/take.json`).then((r) => r.json());
}

export class Phone {
  constructor(parent) {
    this.node = el(parent, 'div', 'phone');
    this.screen = el(this.node, 'div', 'screen');
    this.image = el(this.screen, 'img');
    el(this.screen, 'div', 'home', '', 'color:#ffffffc0');
    el(this.screen, 'div', 'status', STATUS);
    this.dot = el(this.screen, 'div', 'touch', '', 'opacity:0');
    el(this.screen, 'div', 'island');
    this.back = el(this.node, 'div', 'back');
    el(this.back, 'div', 'mark', project.icon);
    this.cards = {};
    show(this.back, false);
  }
  /** Show a screen, `seconds` after it came up. */
  play(screen, seconds = 0) {
    if (!screen.take) return setImage(this.image, `content/screens/${screen}.jpg`);
    const take = takes[screen.take];
    const frame = clamp(Math.round((seconds + (screen.from || 0)) * FPS), 0, take.frames - 1);
    setImage(this.image, `content/takes/${screen.take}/${String(frame).padStart(4, '0')}.jpg`);
    // The finger fades in and out over a few frames instead of blinking.
    let strength = 0;
    let where = null;
    for (let d = -7; d <= 7; d++) {
      const touch = take.touches[frame + d];
      if (touch && 1 - Math.abs(d) / 8 > strength) [strength, where] = [1 - Math.abs(d) / 8, touch];
    }
    this.dot.style.opacity = strength;
    if (where) this.dot.style.transform = `translate(${where[0] * 2}px, ${where[1] * 2}px) scale(${mix(1.5, 1, strength)})`;
  }
  /** A card that is not held by the screen. `away` 0 sits in its place, 1 has left the picture. */
  card({ photo: name, rect: [x, y, w, h] }, away, side = 1) {
    const key = `${name}${x},${y}`;
    const card = (this.cards[key] ??= el(this.node, 'img', 'flying', '', `left:${26 + x * 2}px;top:${26 + y * 2}px;width:${w * 2}px;height:${h * 2}px`));
    setImage(card, `content/photos/${name}.jpg`);
    if (!show(card, away < 1)) return;
    card.style.transform = `translate(${side * away * 2900}px, ${-Math.sin(away * 2.4) * 150}px) rotate(${side * Math.min(away * 40, 26)}deg) scale(${1 + Math.min(away, 0.3) * 0.5})`;
    card.style.boxShadow = `0 60px 100px -30px rgb(0 0 0 / ${clamp(away * 6) * 0.7})`;
  }
  place({ x = 0, y = 0, scale = 0.5, rx = 0, ry = 0, rz = 0 }) {
    this.node.style.transform = `perspective(2600px) translate3d(${x}px, ${y}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${scale})`;
    const turned = ((ry % 360) + 360) % 360;
    const behind = show(this.back, turned > 90 && turned < 270);
    for (const card of Object.values(this.cards)) card.style.visibility = behind ? 'hidden' : '';
  }
}

/** Words that rise into place one after the other, then leave together. */
export class Headline {
  constructor(parent, lines, style) {
    this.node = el(parent, 'div', 'big', '', style);
    this.rows = lines.map((line) => {
      const row = el(this.node, 'div');
      return line.split(' ').map((word) => el(row, 'span', '', word, 'display:inline-block;margin-right:.23em'));
    });
    this.words = this.rows.flat();
  }
  /** Make the type smaller until it is no wider than `width`. Needs the font to be loaded. */
  fit(width) {
    const wide = Math.max(...this.words.map((w) => w.offsetLeft + w.offsetWidth));
    if (wide > width) this.node.style.fontSize = `${Math.floor((parseFloat(this.node.style.fontSize) * width) / wide)}px`;
    return this;
  }
  colour(row, value) { for (const word of this.rows.at(row)) word.style.color = value; return this; }
  at(t, from, to) {
    if (!show(this.node, t >= from && t < to + 0.35)) return;
    const leave = span(t, to, to + 0.3, into);
    this.words.forEach((word, i) => {
      word.style.opacity = clamp((t - from - i * 0.055) / 0.22) * (1 - leave);
      word.style.transform = `translateY(${(1 - spring(t, from + i * 0.055, 150, 22)) * 70 - leave * 46}px)`;
    });
  }
}
