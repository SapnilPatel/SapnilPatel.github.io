// Draws the warehouse on the hero's graph paper. The page's own text and photo
// are walls: any element marked data-solid is measured and routed around.
import { Warehouse, type Robot } from '../lib/warehouse';

const CELL = 28;
const TICK = 300; // ms per step
const INKS = ['#b4552d', '#4f6335', '#2f5d7c', '#94431f', '#7a4a63', '#8a6a14', '#c2397a', '#1f8a78', '#6a4fc4', '#d07a12'];

const floor = document.getElementById('floor')!;
const canvas = floor.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (id: string) => document.getElementById(id)!;

let w: Warehouse;
let W = 0, H = 0, ox = 0, dpr = 1;
let base = document.createElement('canvas'); // grid, shelves and docks
let playing = !still.matches;
let visible = true;
let since = 0, last = 0;
let hover = -1;
let dropped = new Map<number, number>(); // cell → time, for the drop animation
let wanted = 0; // 0 = as many as the floor suits
let note = '';
const arrivals = new Map<Robot, number>(); // robots added by the visitor → time, for the name tag
const limit = () => (W < 700 ? 6 : 10);

function build() {
  const box = floor.getBoundingClientRect();
  W = box.width; H = box.height; dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [canvas, base]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const cols = Math.floor(W / CELL), rows = Math.floor(H / CELL);
  ox = Math.round((W - cols * CELL) / 2);

  const wall = new Uint8Array(cols * rows);
  floor.querySelectorAll('[data-solid]').forEach((el) => {
    const r = el.getBoundingClientRect();
    const x0 = Math.floor((r.left - box.left - ox - 3) / CELL), x1 = Math.floor((r.right - box.left - ox + 3) / CELL);
    const y0 = Math.floor((r.top - box.top - 3) / CELL), y1 = Math.floor((r.bottom - box.top + 3) / CELL);
    for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) wall[y * cols + x] = 1;
  });

  const kept = w ? w.deliveries : 0;
  w = new Warehouse(cols, rows, wall);
  w.deliveries = kept;
  // shelf rows with aisle gaps, wherever the page leaves room for an aisle around them
  for (let y = 2; y < rows - 2; y += 3) for (let x = 1; x < cols - 1; x++) {
    if (x % 7 < 2) continue;
    let clear = true;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (wall[(y + dy) * cols + x + dx]) clear = false;
    if (clear) w.shelf[y * cols + x] = 1;
  }
  // docks go along the bottom of the largest open area (on phones that is above the photo)
  const seen = new Set<number>();
  let area: number[] = [];
  for (let c = 0; c < cols * rows; c++) {
    if (seen.has(c) || w.blocked(c)) continue;
    const region = w.reachable(c);
    region.forEach((n) => seen.add(n));
    if (region.length > area.length) area = region;
  }
  const bottom = Math.max(...area.map((c) => w.xy(c)[1]));
  const row = new Set(area.filter((c) => w.xy(c)[1] === bottom));
  const mid = Math.floor(cols / 2);
  const docks = [mid - 4, mid, mid + 4].map((x) => w.at(x, bottom)).filter((c) => row.has(c));
  w.setDocks(docks.length ? docks : [...row].slice(0, 1));
  dropped.clear(); arrivals.clear();
  const crew = wanted || (W < 700 ? 3 : 6);
  for (let i = 0; i < crew; i++) w.addRobot();
  for (let i = 0; i < 14; i++) w.step(); // start mid-shift, not from a standstill
  drawBase(); stats(); draw(0);
}

const cx = (x: number) => ox + x * CELL + CELL / 2;
const cy = (y: number) => y * CELL + CELL / 2;

function drawBase() {
  const b = base.getContext('2d')!;
  b.setTransform(dpr, 0, 0, dpr, 0, 0);
  b.clearRect(0, 0, W, H);
  b.strokeStyle = 'rgb(46 40 32 / 0.06)'; b.lineWidth = 1;
  b.beginPath();
  for (let x = (ox % CELL) + 0.5; x < W; x += CELL) { b.moveTo(x, 0); b.lineTo(x, H); }
  for (let y = 0.5; y < H; y += CELL) { b.moveTo(0, y); b.lineTo(W, y); }
  b.stroke();

  const hatch = (x: number, y: number) => {
    b.save();
    b.beginPath(); b.rect(x, y, CELL, CELL); b.clip();
    b.fillStyle = '#efe3cb'; b.fill();
    b.strokeStyle = '#cdb98f'; b.lineWidth = 1;
    b.beginPath();
    for (let d = -CELL; d < CELL; d += 7) { b.moveTo(x + d, y + CELL); b.lineTo(x + d + CELL, y); }
    b.stroke(); b.restore();
  };
  for (let c = 0; c < w.shelf.length; c++) {
    if (!w.shelf[c]) continue;
    const [gx, gy] = w.xy(c), x = ox + gx * CELL, y = gy * CELL;
    hatch(x, y);
    // outline only where the shelf ends, so neighbours join into one unit
    b.strokeStyle = '#8d7a55'; b.lineWidth = 1.5; b.beginPath();
    if (gy === 0 || !w.shelf[c - w.cols]) { b.moveTo(x, y); b.lineTo(x + CELL, y); }
    if (gy === w.rows - 1 || !w.shelf[c + w.cols]) { b.moveTo(x, y + CELL); b.lineTo(x + CELL, y + CELL); }
    if (gx === 0 || !w.shelf[c - 1]) { b.moveTo(x, y); b.lineTo(x, y + CELL); }
    if (gx === w.cols - 1 || !w.shelf[c + 1]) { b.moveTo(x + CELL, y); b.lineTo(x + CELL, y + CELL); }
    b.stroke();
  }
  w.docks.forEach((c) => {
    const [gx, gy] = w.xy(c), x = ox + gx * CELL, y = gy * CELL;
    b.fillStyle = '#f7e7ae'; b.fillRect(x + 1, y + 1, CELL - 1, CELL - 1);
    b.strokeStyle = '#2e2820'; b.lineWidth = 2;
    b.beginPath(); b.moveTo(x + 2, y + 6); b.lineTo(x + 2, y + CELL - 2); b.lineTo(x + CELL - 2, y + CELL - 2); b.lineTo(x + CELL - 2, y + 6); b.stroke();
  });
}

function parcel(x: number, y: number, s: number, ink: string) {
  ctx.fillStyle = '#d9b27c'; ctx.strokeStyle = ink; ctx.lineWidth = 1.5;
  ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.strokeRect(x - s / 2, y - s / 2, s, s);
  ctx.beginPath(); ctx.moveTo(x, y - s / 2); ctx.lineTo(x, y + s / 2); ctx.stroke();
}

const heading = new Map<Robot, number>();
function draw(f: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(base, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const e = f < 0.5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2;
  const now = performance.now();

  if (hover >= 0 && !w.wall[hover] && !w.docks.includes(hover)) {
    const [gx, gy] = w.xy(hover);
    ctx.strokeStyle = '#b4552d'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.strokeRect(ox + gx * CELL + 1, gy * CELL + 1, CELL - 2, CELL - 2); ctx.setLineDash([]);
  }
  for (const [c, t] of dropped) {
    const k = (now - t) / 450;
    if (k >= 1) { dropped.delete(c); continue; }
    const [gx, gy] = w.xy(c), s = CELL + 26 * k;
    ctx.strokeStyle = `rgb(180 85 45 / ${1 - k})`; ctx.lineWidth = 2;
    ctx.strokeRect(cx(gx) - s / 2, cy(gy) - s / 2, s, s);
  }

  // routes under robots
  for (const r of w.robots) {
    const ink = INKS[r.id % INKS.length];
    const x = cx(r.px + (r.x - r.px) * e), y = cy(r.py + (r.y - r.py) * e);
    const fresh = Math.max(0, 1 - (w.tick - r.replannedAt) / 6);
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.5 + 0.5 * fresh; ctx.lineWidth = 1.5 + 2 * fresh; ctx.lineJoin = 'round';
    ctx.setLineDash([2, 5]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y);
    if (e < 1) ctx.lineTo(cx(r.x), cy(r.y));
    for (let i = r.i + 1; i < r.path.length; i++) { const [gx, gy] = w.xy(r.path[i]); ctx.lineTo(cx(gx), cy(gy)); }
    ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (!r.carrying && !r.stuck) { const [gx, gy] = w.xy(r.goal); parcel(cx(gx), cy(gy), 11, ink); }
  }
  for (const r of w.robots) {
    const ink = INKS[r.id % INKS.length];
    const x = cx(r.px + (r.x - r.px) * e), y = cy(r.py + (r.y - r.py) * e);
    const nxt = r.x !== r.px || r.y !== r.py ? [r.x - r.px, r.y - r.py] : null;
    let a = heading.get(r) ?? 0;
    if (nxt) {
      const to = Math.atan2(nxt[1], nxt[0]);
      a += Math.atan2(Math.sin(to - a), Math.cos(to - a)) * 0.25;
      heading.set(r, a);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#2e2820';
    for (const sy of [-11, 7]) { ctx.fillRect(-8, sy, 6, 4); ctx.fillRect(3, sy, 6, 4); }
    ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(-11, -9, 22, 18, 4); ctx.fill();
    ctx.fillStyle = '#fffdf8'; ctx.fillRect(6, -5, 2.5, 3); ctx.fillRect(6, 2, 2.5, 3);
    if (r.carrying) parcel(-3, 0, 10, '#2e2820');
    ctx.restore();
  }
  drawArrivals(e, now);
}

/** A name tag and a pulse on a robot the visitor just added. */
function drawArrivals(e: number, now: number) {
  for (const [r, t] of arrivals) {
    const age = now - t;
    if (age > 4000) { arrivals.delete(r); continue; }
    const x = cx(r.px + (r.x - r.px) * e), y = cy(r.py + (r.y - r.py) * e), ink = INKS[r.id % INKS.length];
    if (!still.matches) {
      const k = (age % 1000) / 1000;
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 14 + 22 * k, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, (4000 - age) / 500);
    ctx.font = '600 13px "Inter Variable", sans-serif';
    const text = 'New robot', w2 = ctx.measureText(text).width + 16;
    const lx = Math.max(4, Math.min(W - w2 - 4, x - w2 / 2)), ly = y < 50 ? y + 20 : y - 44;
    ctx.fillStyle = ink; ctx.beginPath(); ctx.roundRect(lx, ly, w2, 24, 5); ctx.fill();
    ctx.fillStyle = '#fffdf8'; ctx.fillText(text, lx + 8, ly + 16.5);
    ctx.globalAlpha = 1;
  }
}

function stats() {
  const ms = w.plans ? w.planMs / w.plans : 0;
  $('s-robots').textContent = String(w.robots.length);
  $('s-deliveries').textContent = String(w.deliveries);
  $('s-replans').textContent = String(w.replans);
  $('s-ms').textContent = ms < 0.01 ? '<0.01 ms' : `${ms.toFixed(2)} ms`;
  const boxed = w.robots.some((r) => r.stuck && w.neighbors(w.at(r.x, r.y)).every((n) => w.blocked(n)));
  const text = boxed ? 'A robot is boxed in. Click a shelf next to it to let it out.' : note;
  if ($('floor-note').textContent !== text) $('floor-note').textContent = text;
}

function frame(t: number) {
  const dt = Math.min(t - last, 100); last = t;
  if (playing) {
    since += dt;
    while (since >= TICK) { since -= TICK; w.step(); stats(); }
  }
  draw(playing ? since / TICK : 1);
  if (visible && !document.hidden && (playing || dropped.size || arrivals.size)) requestAnimationFrame(frame);
  else running = false;
}
let running = false;
function wake() {
  if (!w || running || !visible || document.hidden) return;
  running = true; last = performance.now(); requestAnimationFrame(frame);
}

function changed(cell?: number) {
  if (cell !== undefined && w.shelf[cell] && !still.matches) dropped.set(cell, performance.now());
  drawBase(); stats(); wake();
  if (!playing) draw(1);
}
const cellAt = (e: MouseEvent) => {
  const b = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - b.left - ox) / CELL), y = Math.floor((e.clientY - b.top) / CELL);
  return x >= 0 && y >= 0 && x < w.cols && y < w.rows ? w.at(x, y) : -1;
};
canvas.addEventListener('click', (e) => { const c = cellAt(e); if (c >= 0 && w.toggleShelf(c)) changed(c); });
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  hover = cellAt(e);
  canvas.style.cursor = hover >= 0 && !w.wall[hover] ? 'pointer' : '';
  if (!playing) draw(1);
});
canvas.addEventListener('pointerleave', () => { hover = -1; if (!playing) draw(1); });

$('b-block').addEventListener('click', () => {
  const before = w.shelf.slice();
  if (!w.blockSomeone()) { note = 'Every robot is nearly there. Try again in a moment.'; stats(); return; }
  note = '';
  changed(w.shelf.findIndex((v, i) => v !== before[i]));
});
$('b-add').addEventListener('click', () => {
  const r = w.robots.length < limit() ? w.addRobot(true) : null;
  if (!r) { note = `The floor is full at ${w.robots.length} robots. Reset to start over.`; stats(); return; }
  arrivals.set(r, performance.now());
  wanted = w.robots.length;
  note = `Robot ${wanted} just started from a yellow dock. The small brown box is the parcel it's going to pick up.`;
  changed();
});
const play = $('b-play');
function label() {
  play.textContent = playing ? 'Pause' : 'Play';
  document.documentElement.toggleAttribute('data-paused', !playing); // also stops the showcase panel
}
play.addEventListener('click', () => { playing = !playing; label(); wake(); });
$('b-reset').addEventListener('click', () => { wanted = 0; note = ''; build(); wake(); });

new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(floor);
document.addEventListener('visibilitychange', wake);
let timer = 0;
new ResizeObserver(([e]) => {
  if (Math.abs(e.contentRect.width - W) < 1 && Math.abs(e.contentRect.height - H) < 1) return;
  clearTimeout(timer); timer = window.setTimeout(() => { build(); wake(); }, 150);
}).observe(floor);
document.fonts.ready.then(() => { build(); label(); wake(); });
