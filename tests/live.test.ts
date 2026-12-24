// node --experimental-transform-types tests/live.test.ts   (see package.json "test")
import assert from 'node:assert/strict';
import { Warehouse } from '../src/lib/warehouse.ts';
import { buildSkillMap } from '../src/data/skillmap.ts';
import { Index, TopK, stem } from '../src/lib/minisearch.ts';

let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);

// robots: never share a cell, never swap, never enter a shelf or page content
let ticks = 0, delivered = 0, replans = 0;
for (let run = 0; run < 150; run++) {
  const cols = 14 + Math.floor(rnd() * 40), rows = 10 + Math.floor(rnd() * 25);
  const wall = new Uint8Array(cols * rows);
  for (let y = 2; y < rows - 6; y++) for (let x = 3; x < cols - 4; x++) wall[y * cols + x] = 1;
  const w = new Warehouse(cols, rows, wall, rnd);
  for (let x = 3; x < cols - 3; x++) if (x % 7 > 1) w.shelf[w.at(x, rows - 3)] = 1;
  w.setDocks([w.at(2, rows - 1), w.at(5, rows - 1), w.at(8, rows - 1)]);
  for (let i = 0; i < 2 + (run % 7); i++) w.addRobot();
  for (let i = 0; i < 3; i++) { // robots visitors add start at or beside a dock
    const r = w.addRobot(true)!;
    assert(w.docks.some((d) => d === w.at(r.x, r.y) || w.neighbors(d).includes(w.at(r.x, r.y))) , 'new robot not at a dock');
  }
  for (let t = 0; t < 1500; t++) {
    if (t % 25 === 0) { if (rnd() < 0.5) w.blockSomeone(); else w.toggleShelf(Math.floor(rnd() * cols * rows)); }
    w.step(); ticks++;
    const cells = new Set(w.robots.map((r) => w.at(r.x, r.y)));
    assert.equal(cells.size, w.robots.length, 'two robots in one cell');
    for (const a of w.robots) {
      assert(!w.blocked(w.at(a.x, a.y)), 'robot inside an obstacle');
      assert(Math.abs(a.x - a.px) + Math.abs(a.y - a.py) <= 1, 'robot jumped');
      for (const b of w.robots) if (a.id < b.id) assert(!(a.x === b.px && a.y === b.py && b.x === a.px && b.y === a.py), 'swap');
    }
  }
  delivered += w.deliveries; replans += w.replans;
  assert(w.deliveries > 5, `run ${run} stalled: ${w.deliveries} deliveries`);
}
// A* is optimal: compare with breadth-first search
for (let i = 0; i < 300; i++) {
  const w = new Warehouse(20, 20, new Uint8Array(400), rnd);
  for (let k = 0; k < 110; k++) w.shelf[Math.floor(rnd() * 400)] = 1;
  const a = Math.floor(rnd() * 400), b = Math.floor(rnd() * 400); w.shelf[a] = w.shelf[b] = 0;
  const dist = new Map([[a, 0]]); const q = [a];
  for (let j = 0; j < q.length; j++) for (const n of w.neighbors(q[j])) if (!w.blocked(n) && !dist.has(n)) { dist.set(n, dist.get(q[j])! + 1); q.push(n); }
  assert.equal(w.route(a, b)?.length ?? null, dist.has(b) ? dist.get(b)! + 1 : null);
}
console.log(`robots: ${ticks} ticks, ${delivered} deliveries, ${replans} re-plans, 0 collisions; A* optimal on 300 grids`);

assert.equal(stem('running'), 'run'); assert.equal(stem('ponies'), 'poni'); assert.equal(stem('relational'), 'relat');
const top = new TopK<string>(2); [['a', 1], ['b', 3], ['c', 3], ['d', 2]].forEach(([n, v]) => top.offer(v as number, n as string));
assert.deepEqual(top.results().map((r) => r[1]), ['b', 'c']);
const ix = new Index([
  { title: 'Server', kind: '', href: '', text: 'A web server in C++ on epoll' },
  { title: 'Search', kind: '', href: '', text: 'BM25 search engine in Python with PostgreSQL' },
]);
assert.equal(ix.search('c++')[0].doc.title, 'Server');
assert.equal(ix.search('postg')[0].doc.title, 'Search');
assert.equal(ix.match('We need strong experience with Postgres and Python')[0].doc.title, 'Search');
assert.equal(ix.search('haskell').length, 0);
console.log('search: ok');

const map = buildSkillMap();
const skillNames = map.nodes.filter((n) => n.kind === 'skill').map((n) => n.name);
map.nodes.forEach((n, i) => assert(map.links.some((l) => l.includes(i)), `${n.name} has nothing behind it`));
for (const s of ['Java', 'Kotlin', 'Scala', 'Redis', 'CrewAI']) assert(!skillNames.includes(s), `${s} is not backed by a project`);
console.log(`skill map: ${skillNames.length} skills, ${map.nodes.length - skillNames.length} projects and jobs, ${map.links.length} links`);
