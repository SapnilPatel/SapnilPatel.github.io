import type { SkillMap, MapNode } from '../data/skillmap';
import { go } from './go';

const { nodes, links }: SkillMap = JSON.parse(document.getElementById('skill-data')!.textContent!);
const canvas = document.getElementById('skill-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const panel = document.getElementById('skill-panel')!;
const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-skill]')];
const INK = { skill: '#f0cf6a', project: '#b4552d', job: '#2f5d7c' };
const near = nodes.map((_, i) => links.filter((l) => l.includes(i)).map(([a, b]) => (a === i ? b : a)));

let active = nodes.findIndex((n) => n.name === 'Python');
let turn = 0.5, tilt = 0.3;
let spinning = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = 0, H = 0, visible = false, running = false, last = 0;
let seen: { i: number; x: number; y: number; r: number; z: number }[] = [];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const e = document.createElement(tag);
  e.className = cls; e.textContent = text;
  return e;
}
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

function show(i: number) {
  active = i;
  const n = nodes[i];
  chips.forEach((c) => c.setAttribute('aria-pressed', String(Number(c.dataset.skill) === i)));
  panel.replaceChildren(el('h3', 'font-serif text-2xl font-bold text-ink2', n.name));
  const link = (m: MapNode, text: string, cls: string) => {
    const a = el('a', cls, text); a.href = m.href;
    a.addEventListener('click', (e) => { e.preventDefault(); go(m.href); });
    return a;
  };
  if (n.kind === 'skill') {
    const work = near[i].map((k) => nodes[k]);
    const p = work.filter((w) => w.kind === 'project').length, j = work.length - p;
    panel.append(el('p', 'mt-1 text-sm text-mute', `Used in ${[p && plural(p, 'project'), j && plural(j, 'job')].filter(Boolean).join(' and ')}`));
    const ul = el('ul', 'mt-3 max-h-[430px] overflow-y-auto');
    for (const w of work) {
      const li = el('li', 'border-t border-line py-2.5');
      li.append(link(w, w.name, 'text-[15px] font-semibold text-accent-deep hover:underline'), el('p', 'mt-0.5 text-[13.5px] leading-snug text-mute', w.line));
      ul.append(li);
    }
    panel.append(ul);
  } else {
    panel.append(el('p', 'mt-1 text-sm leading-relaxed text-mute', n.line));
    const row = el('div', 'mt-4 flex flex-wrap gap-2');
    for (const k of near[i]) {
      const b = el('button', 'chip', nodes[k].name); b.type = 'button';
      b.addEventListener('click', () => { spinning = false; show(k); });
      row.append(b);
    }
    panel.append(row, link(n, n.kind === 'job' ? 'See this job' : 'See this project', 'mt-5 inline-block text-sm font-semibold text-accent underline underline-offset-2'));
  }
  draw();
}

function draw() {
  if (!W) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const lit = new Set([active, ...near[active]]);
  const R = Math.min(W / 2.3, H / 1.9), eye = 2.9;
  const sin = Math.sin(turn), cos = Math.cos(turn), st = Math.sin(tilt), ct = Math.cos(tilt);
  seen = nodes.map((n, i) => {
    const [x, y, z] = n.at;
    const x1 = x * cos + z * sin, z1 = z * cos - x * sin;
    const y2 = y * ct - z1 * st, z2 = z1 * ct + y * st;
    const p = eye / (eye - z2);
    return { i, x: W / 2 + x1 * p * R * 1.12, y: H / 2 - 6 + y2 * p * R * 0.88, z: z2, r: (n.kind === 'skill' ? 8.5 : 12) * p * (i === active ? 1.6 : 1) };
  });
  for (const [a, b] of links) {
    const on = a === active || b === active;
    ctx.globalAlpha = on ? 0.95 : 0.22; ctx.strokeStyle = on ? '#b4552d' : '#a3957f'; ctx.lineWidth = on ? 2.2 : 1;
    ctx.beginPath(); ctx.moveTo(seen[a].x, seen[a].y); ctx.lineTo(seen[b].x, seen[b].y); ctx.stroke();
  }
  for (const s of [...seen].sort((a, b) => a.z - b.z)) {
    const on = lit.has(s.i), ink = INK[nodes[s.i].kind];
    // a paper disc underneath keeps lines from showing through faded balls
    ctx.globalAlpha = 1; ctx.fillStyle = '#faf5ec'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    ctx.globalAlpha = on ? 1 : 0.45;
    const g = ctx.createRadialGradient(s.x - s.r * 0.35, s.y - s.r * 0.4, s.r * 0.1, s.x, s.y, s.r);
    g.addColorStop(0, '#fff6e6'); g.addColorStop(0.4, ink); g.addColorStop(1, ink);
    ctx.fillStyle = g; ctx.strokeStyle = '#2e2820'; ctx.lineWidth = s.i === active ? 2.5 : 1;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.stroke();
  }
  // labels: the chosen one, then its neighbours, then whatever still fits without overlapping
  const boxes = seen.map((s) => ({ i: s.i, l: s.x - s.r, t: s.y - s.r, r: s.x + s.r, b: s.y + s.r }));
  const rank = (i: number) => (i === active ? 2 : lit.has(i) ? 1 : 0);
  for (const s of [...seen].sort((a, b) => rank(b.i) - rank(a.i) || b.z - a.z)) {
    const text = nodes[s.i].short, on = lit.has(s.i);
    ctx.font = `${on ? 600 : 500} ${s.i === active ? 17 : 13}px "Inter Variable", sans-serif`;
    const w = ctx.measureText(text).width;
    const spots = [[s.x - w / 2, s.y + s.r + 15], [s.x - w / 2, s.y - s.r - 6], [s.x + s.r + 5, s.y + 4], [s.x - s.r - 5 - w, s.y + 4]]
      .filter(([l, t]) => l > 2 && l + w < W - 2 && t > 12 && t < H - 4);
    // lit labels may cover faded balls; the chosen one is always drawn
    const spot = spots.find(([l, t]) => !boxes.some((b) => b.i !== s.i && !(on && b.i >= 0 && !lit.has(b.i)) && l < b.r + 3 && l + w > b.l - 3 && t - 12 < b.b && t + 4 > b.t)) ?? (s.i === active ? spots[0] : undefined);
    if (!spot) continue;
    boxes.push({ i: -1, l: spot[0], t: spot[1] - 12, r: spot[0] + w, b: spot[1] + 4 });
    ctx.globalAlpha = on ? 1 : 0.8; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#faf5ec';
    ctx.strokeText(text, spot[0], spot[1]); ctx.fillStyle = on ? '#2e2820' : '#6e6353'; ctx.fillText(text, spot[0], spot[1]);
  }
  ctx.globalAlpha = 1;
}

function frame(t: number) {
  const dt = Math.min(t - last, 60); last = t;
  if (!spinning || !visible || document.hidden) { running = false; return; }
  if (!document.documentElement.hasAttribute('data-paused')) { turn += dt * 0.00016; draw(); }
  requestAnimationFrame(frame);
}
function wake() { if (!running && spinning && visible && !document.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

const hit = (e: PointerEvent) => {
  const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  return seen.filter((s) => Math.hypot(s.x - x, s.y - y) < s.r + 7).sort((a, b) => b.z - a.z)[0]?.i ?? -1;
};
let drag: { x: number; y: number; moved: number } | null = null;
canvas.style.touchAction = 'pan-y';
canvas.addEventListener('pointerdown', (e) => { spinning = false; drag = { x: e.clientX, y: e.clientY, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) { canvas.style.cursor = hit(e) >= 0 ? 'pointer' : ''; return; }
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
  turn += dx * 0.008; tilt = Math.max(-1.1, Math.min(1.1, tilt + dy * 0.006));
  draw();
});
canvas.addEventListener('pointerup', (e) => { if (drag && drag.moved < 6) { const i = hit(e); if (i >= 0) show(i); } drag = null; });
canvas.addEventListener('pointercancel', () => (drag = null));
chips.forEach((c) => c.addEventListener('click', () => { spinning = false; show(Number(c.dataset.skill)); }));

new ResizeObserver(() => {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  draw();
}).observe(canvas);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
document.addEventListener('visibilitychange', wake);
document.fonts.ready.then(draw);
show(active);
