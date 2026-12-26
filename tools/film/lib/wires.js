// Right-angled lines with round corners for diagrams.
// wire([[x, y], ...], { c: 'a' | 'b' | 'faint', arrow: true })
import project from '../project.js';
const root = document.documentElement;
const light = root.dataset.theme !== 'dark';
root.style.setProperty('--fill', project.a);
root.style.setProperty('--a', root.dataset.theme === 'blueprint' ? '#FFD166' : light ? project.aOnLight : project.a);
root.style.setProperty('--b', root.dataset.theme === 'blueprint' ? '#FF8A75' : light ? project.bOnLight : project.b);

const NS = 'http://www.w3.org/2000/svg';
const svg = document.body.appendChild(document.createElementNS(NS, 'svg'));
svg.setAttribute('class', 'wires'); svg.setAttribute('width', 1600); svg.setAttribute('height', innerHeight);
const add = (tag, attrs) => { const e = svg.appendChild(document.createElementNS(NS, tag)); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
export function wire(p, { c = '', arrow = true, r = 16 } = {}) {
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, e] = [p[i - 1], p[i], p[i + 1]];
    const toward = (q) => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(r, l / 2) / l; return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k]; };
    d += `L${toward(a)}Q${b} ${toward(e)}`;
  }
  const [x, y] = p.at(-1), [px, py] = p.at(-2);
  const angle = Math.atan2(y - py, x - px);
  const end = arrow ? [x - 10 * Math.cos(angle), y - 10 * Math.sin(angle)] : [x, y];
  add('path', { d: `${d}L${end}`, class: `wire ${c}` });
  if (arrow) add('path', { d: 'M0 0L-14 -6.5L-14 6.5Z', transform: `translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`, style: `fill: var(--${c || 'ink'})` });
}
