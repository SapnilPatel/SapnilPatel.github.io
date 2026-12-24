// TypeScript port of github.com/SapnilPatel/Multi-Robot-Warehouse-Navigation-Simulator
// (A* routing, priority collision rules, wait-or-replan), adapted to run forever:
// a robot that finishes a trip is given the next one. No DOM in this file.

export interface Robot {
  id: number;
  x: number; y: number;        // current cell
  px: number; py: number;      // previous cell, for drawing between ticks
  goal: number;                // cell index
  dock: number;
  carrying: boolean;
  path: number[];
  i: number;                   // index of the current cell in path
  waits: number;
  stuck: boolean;
  replannedAt: number;         // tick of the last re-plan, for drawing
}

export class Warehouse {
  readonly wall: Uint8Array;   // page content: never enterable
  readonly shelf: Uint8Array;  // shelves: visitors add and remove these
  robots: Robot[] = [];
  docks: number[] = [];
  tick = 0;
  deliveries = 0;
  replans = 0;
  plans = 0;
  planMs = 0;
  private open: number[] = []; // cells reachable from the docks when empty

  constructor(readonly cols: number, readonly rows: number, wall: Uint8Array, private rnd: () => number = Math.random) {
    this.wall = wall;
    this.shelf = new Uint8Array(cols * rows);
  }

  at(x: number, y: number) { return y * this.cols + x; }
  xy(c: number): [number, number] { return [c % this.cols, Math.floor(c / this.cols)]; }
  blocked(c: number) { return this.wall[c] === 1 || this.shelf[c] === 1; }

  neighbors(c: number): number[] {
    const [x, y] = this.xy(c);
    const out: number[] = [];
    if (x + 1 < this.cols) out.push(c + 1);
    if (x > 0) out.push(c - 1);
    if (y + 1 < this.rows) out.push(c + this.cols);
    if (y > 0) out.push(c - this.cols);
    return out;
  }

  /** Flood fill: every cell a robot could reach from `from`. */
  reachable(from: number): number[] {
    const seen = new Uint8Array(this.cols * this.rows);
    const queue = [from];
    seen[from] = 1;
    for (let q = 0; q < queue.length; q++) {
      for (const n of this.neighbors(queue[q])) {
        if (!seen[n] && !this.blocked(n)) { seen[n] = 1; queue.push(n); }
      }
    }
    return queue;
  }

  setDocks(docks: number[]) {
    this.docks = docks;
    this.open = docks.length ? this.reachable(docks[0]) : [];
  }

  /** A* with a Manhattan heuristic and a binary min-heap. */
  route(start: number, goal: number, avoid?: Set<number>): number[] | null {
    const t0 = performance.now();
    const [gx, gy] = this.xy(goal);
    const h = (c: number) => Math.abs((c % this.cols) - gx) + Math.abs(Math.floor(c / this.cols) - gy);
    const g = new Map<number, number>([[start, 0]]);
    const from = new Map<number, number>();
    const closed = new Set<number>();
    const heap: [number, number][] = [[h(start), start]];
    let found: number[] | null = null;

    while (heap.length) {
      const [, cur] = pop(heap);
      if (closed.has(cur)) continue;
      closed.add(cur);
      if (cur === goal) {
        found = [cur];
        let c = cur;
        while (from.has(c)) { c = from.get(c)!; found.push(c); }
        found.reverse();
        break;
      }
      const next = g.get(cur)! + 1;
      for (const n of this.neighbors(cur)) {
        if (this.blocked(n) || (avoid?.has(n) && n !== goal)) continue;
        if (next < (g.get(n) ?? Infinity)) {
          g.set(n, next);
          from.set(n, cur);
          push(heap, [next + h(n), n]);
        }
      }
    }
    this.planMs += performance.now() - t0;
    this.plans++;
    return found;
  }

  private others(r: Robot) {
    return new Set(this.robots.filter((o) => o !== r).map((o) => this.at(o.x, o.y)));
  }

  /** `atDock` starts it at a dock (or right beside one), so visitors see it arrive. */
  addRobot(atDock = false): Robot | null {
    const taken = new Set(this.robots.map((r) => this.at(r.x, r.y)));
    let free = this.open.filter((c) => !taken.has(c) && !this.blocked(c));
    if (!free.length) return null;
    if (atDock) {
      const near = [this.docks, this.docks.flatMap((d) => this.neighbors(d))]
        .map((cells) => cells.filter((c) => free.includes(c))).find((cells) => cells.length);
      if (near) free = near;
    }
    const [x, y] = this.xy(free[Math.floor(this.rnd() * free.length)]);
    const id = this.robots.length;
    const r: Robot = {
      id, x, y, px: x, py: y, goal: this.at(x, y), dock: this.docks[id % this.docks.length],
      carrying: false, path: [], i: 0, waits: 0, stuck: false, replannedAt: -99,
    };
    this.robots.push(r);
    this.assign(r);
    return r;
  }

  /** Give a robot its next trip: fetch a parcel, or bring the one it holds to its dock. */
  private assign(r: Robot) {
    const here = this.at(r.x, r.y);
    r.waits = 0;
    if (r.carrying) {
      r.goal = r.dock;
      const p = this.route(here, r.goal);
      r.path = p ?? [here]; r.i = 0; r.stuck = !p;
      return;
    }
    const goals = new Set(this.robots.map((o) => o.goal));
    for (let tries = 0; tries < 12; tries++) {
      const c = this.open[Math.floor(this.rnd() * this.open.length)];
      if (c === undefined || this.blocked(c) || this.docks.includes(c) || goals.has(c) || c === here) continue;
      const [x, y] = this.xy(c);
      if (tries < 8 && Math.abs(x - r.x) + Math.abs(y - r.y) < 9) continue; // prefer longer trips
      const p = this.route(here, c);
      if (p) { r.goal = c; r.path = p; r.i = 0; r.stuck = false; return; }
    }
    r.goal = here; r.path = [here]; r.i = 0; r.stuck = true;
  }

  private replan(r: Robot, avoid?: Set<number>): boolean {
    const p = this.route(this.at(r.x, r.y), r.goal, avoid);
    if (!p) return false;
    r.path = p; r.i = 0; r.stuck = false; r.replannedAt = this.tick;
    this.replans++;
    return true;
  }

  /** Add or remove a shelf. Returns false when the cell can't hold one. */
  toggleShelf(c: number): boolean {
    if (this.wall[c] || this.docks.includes(c)) return false;
    if (this.shelf[c]) {
      this.shelf[c] = 0;
      for (const r of this.robots) if (r.stuck) this.retry(r);
      return true;
    }
    if (this.robots.some((r) => this.at(r.x, r.y) === c)) return false;
    this.shelf[c] = 1;
    for (const r of this.robots) {
      if (r.goal === c) { if (!r.carrying) this.assign(r); }
      else if (r.path.indexOf(c, r.i) !== -1 && !this.replan(r)) this.giveUp(r);
    }
    return true;
  }

  private retry(r: Robot) {
    if (r.goal === this.at(r.x, r.y) || !this.replan(r)) this.assign(r);
  }
  private giveUp(r: Robot) {
    if (r.carrying) { r.path = [this.at(r.x, r.y)]; r.i = 0; r.stuck = true; }
    else this.assign(r);
  }

  /** Drop a shelf a few cells ahead of a moving robot. */
  blockSomeone(): boolean {
    const busy = this.robots
      .filter((r) => r.path.length - r.i > 7)
      .sort((a, b) => b.path.length - b.i - (a.path.length - a.i));
    for (const r of busy) {
      for (const ahead of [3, 4, 5]) {
        const c = r.path[r.i + ahead];
        if (this.docks.includes(c) || this.blocked(c) || this.robots.some((o) => this.at(o.x, o.y) === c)) continue;
        this.shelf[c] = 1;
        const ok = this.route(this.at(r.x, r.y), r.goal) !== null;
        this.shelf[c] = 0;
        if (ok) return this.toggleShelf(c);
      }
    }
    return false;
  }

  /** One time step. Lower id has priority; losers wait, then re-plan. */
  step() {
    this.tick++;
    const want = new Map<Robot, number>();
    const now = new Map<Robot, number>();
    for (const r of this.robots) {
      r.px = r.x; r.py = r.y;
      const here = this.at(r.x, r.y);
      now.set(r, here);
      want.set(r, r.i + 1 < r.path.length ? r.path[r.i + 1] : here);
    }

    const held = new Set<Robot>();
    // two robots, one cell: the lowest id takes it
    const claims = new Map<number, Robot>();
    for (const r of this.robots) {
      const w = want.get(r)!;
      if (w === now.get(r)) continue;
      if (claims.has(w)) held.add(r); else claims.set(w, r);
    }
    // swapping places is a collision too
    for (const a of this.robots) for (const b of this.robots) {
      if (a.id < b.id && want.get(a) === now.get(b) && want.get(b) === now.get(a)) held.add(b);
    }
    // nobody enters a cell whose occupant is staying put; repeat until stable
    for (let changed = true; changed;) {
      changed = false;
      const staying = new Set<number>();
      for (const r of this.robots) if (held.has(r) || want.get(r) === now.get(r)) staying.add(now.get(r)!);
      for (const r of this.robots) {
        if (!held.has(r) && want.get(r) !== now.get(r) && staying.has(want.get(r)!)) { held.add(r); changed = true; }
      }
    }

    for (const r of this.robots) {
      if (held.has(r)) {
        r.waits++;
        // staggered by id: two robots facing off must not take mirrored detours at once
        const patience = 3 + (r.id % 4);
        if (r.waits % patience === 0 && !this.replan(r, this.others(r)) && r.waits % (3 * patience) === 0 && !r.carrying) this.assign(r);
        continue;
      }
      const w = want.get(r)!;
      if (w !== now.get(r)) { [r.x, r.y] = this.xy(w); r.i++; r.waits = 0; }
    }
    for (const r of this.robots) {
      if (this.at(r.x, r.y) === r.goal && !r.stuck) {
        if (r.carrying) this.deliveries++;
        r.carrying = !r.carrying;
        this.assign(r);
      } else if (r.stuck && this.tick % 8 === 0) this.retry(r);
    }
  }
}

function push(h: [number, number][], v: [number, number]) {
  h.push(v);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p][0] <= h[i][0]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}
function pop(h: [number, number][]): [number, number] {
  const top = h[0];
  const last = h.pop()!;
  if (h.length) {
    h[0] = last;
    for (let i = 0; ;) {
      const l = 2 * i + 1, r = l + 1;
      let m = i;
      if (l < h.length && h[l][0] < h[m][0]) m = l;
      if (r < h.length && h[r][0] < h[m][0]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}
