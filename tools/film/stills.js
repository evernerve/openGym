// The pictures: README hero, store panels, social preview. tools/stills.mjs draws them.
import project from './project.js';
import { el, mark, Phone, ready, setImage } from './lib/kit.js';

const stage = document.getElementById('stage');
const { view, theme } = Object.fromEntries(new URLSearchParams(location.search));
const dark = theme === 'dark';
const text = (parent, html, x, y, size, style = '', className = 'small') => el(parent, 'div', className, html, `left:${x}px;top:${y}px;font-size:${size}px;${style}`);
const phone = (parent, screen, place) => { const p = new Phone(parent); p.play(screen); p.place(place); return p; };
const bar = (parent, name, style) => { const img = el(parent, 'img', 'shot', '', style); setImage(img, `content/3d/${name}.png`); return img; };
const icon = (parent, style) => el(parent, 'div', 'mark', project.icon, style);

const panels = [
  (root) => { bar(root, 'panel/0000', 'left:0;top:0;width:1290px;height:2796px'); head(root, ['A little more', 'than last time.'], 'Colossus remembers every set, so the<br>next one can be heavier.'); },
  (root) => { light(root, '#1F8FFF'); head(root, ['Lift. Tick.', 'Rest.'], 'Tick a set and the rest starts right<br>under it.'); phone(root, 'tick', { y: 640, scale: 1.12, ry: 12, rz: -3 }); },
  (root) => { light(root, '#1F8FFF', '80% 30%'); head(root, ['Type 80.', 'Load 25 and 5.'], 'The plates for each side, worked out.'); phone(root, 'type', { x: -120, y: 560, scale: 1.0, ry: 14, rz: -3 }); bar(root, 'load/0150', 'left:300px;top:1690px;width:1240px;height:1127px'); },
  (root) => { light(root, '#30D158'); head(root, ['Five records', 'on a Monday.'], 'Stars, confetti and what you trained.'); phone(root, 'finish', { y: 640, scale: 1.12, ry: -12, rz: 3 }); },
  (root) => { light(root, '#1F8FFF', '20% 40%'); head(root, ['Watch it', 'climb.'], 'Every exercise has its own history,<br>charts and records.'); phone(root, 'charts', { y: 640, scale: 1.12, ry: 14, rz: -3 }); },
  (root) => { el(root, 'div', 'layer', '', 'background:radial-gradient(1100px 1100px at 30% 20%, #0c2747, transparent)'); icon(root, 'position:absolute;left:104px;top:330px;width:330px;height:330px');
    text(root, project.statement.map((l, i, all) => (i === all.length - 1 ? `<span style="color:var(--a)">${l}</span>` : l)).join('<br>'), 96, 880, 212, 'line-height:1', 'big');
    text(root, 'Free and open source for Android.<br>Based on openGym by Duarte Santos.', 108, 1720, 54, 'color:#A9B1BB'); },
];
const head = (root, lines, support) => { text(root, lines.join('<br>'), 100, 190, 160, '', 'big'); text(root, support, 108, 548, 54, 'color:#ffffffc8'); };
const light = (root, colour, place = '50% 62%') => el(root, 'div', 'layer', '', `background:radial-gradient(1300px 1500px at ${place}, color-mix(in srgb, ${colour} 46%, #050709), #050709)`);

const views = {
  hero() { // 2000 x 900
    const root = el(stage, 'div', 'layer', '', `border-radius:44px;background:${dark ? 'radial-gradient(1000px 800px at 76% 60%, #0d2f57, transparent), #07090d' : 'radial-gradient(1000px 800px at 76% 60%, #bcdcff, transparent), #F6F5F1'};color:${dark ? '#F4F3EE' : '#101814'}`);
    icon(root, 'position:absolute;left:104px;top:112px;width:112px;height:112px');
    text(root, project.name, 100, 262, 136, '', 'big');
    text(root, project.promise, 108, 420, 51, 'letter-spacing:-.04em;font-weight:650', 'big');
    text(root, project.support, 108, 506, 33, `color:${dark ? '#A9B1AB' : '#555C56'}`);
    text(root, project.facts, 108, 750, 26, `color:${dark ? '#7d8780' : '#6B716B'}`);
    phone(root, 'charts', { x: 236, y: 330, scale: 0.42, ry: 20, rz: -9 });
    phone(root, 'finish', { x: 850, y: 330, scale: 0.42, ry: -20, rz: 9 });
    phone(root, 'tick', { x: 543, y: 280, scale: 0.5 });
  },
  social() { // 1280 x 640
    const root = el(stage, 'div', 'layer', '', 'color:#fff;background:#04060a');
    bar(root, 'social/0000', 'left:0;top:0;width:1280px;height:640px');
    icon(root, 'position:absolute;left:76px;top:120px;width:92px;height:92px');
    text(root, project.name, 72, 240, 112, '', 'big');
    text(root, project.promise, 78, 368, 38, 'letter-spacing:-.04em;font-weight:620;color:#cfd5dc', 'big');
  },
  store(n) { panels[n](el(stage, 'div', 'layer', '', 'color:#fff;background:#050709')); },
};
await document.fonts.load('700 100px Inter');
const [name, n] = view.split('-');
await views[name](Number(n) - 1);
await ready();
window.ready = true;
