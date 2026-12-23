// TypeScript port of github.com/SapnilPatel/minisearch: Porter stemming, a
// positional inverted index, BM25 (k1 1.5, b 0.75) and bounded min-heap top-K.
// It indexes this website's own content in the visitor's browser. No DOM here.

export interface Doc { title: string; kind: string; text: string; href: string }
export interface Hit { doc: Doc; score: number; terms: string[] }

const STOP = new Set(`a about above after again all am an and any are as at be because been before being below
between both but by can could did do does doing down during each few for from further had has have having he her
here hers him his how i if in into is it its itself just me more most my no nor not now of off on once only or
other our ours out over own same she should so some such than that the their theirs them then there these they
this those through to too under until up very was we were what when where which while who whom why will with
would you your yours`.split(/\s+/));

// ── Porter stemmer (1980), same rules as minisearch/analyze/porter.py ─────
function cons(w: string, i: number): boolean {
  if ('aeiou'.includes(w[i])) return false;
  return w[i] === 'y' ? i === 0 || !cons(w, i - 1) : true;
}
function measure(s: string) {
  let m = 0, v = false;
  for (let i = 0; i < s.length; i++) if (cons(s, i)) { if (v) m++; v = false; } else v = true;
  return m;
}
const hasVowel = (s: string) => [...s].some((_, i) => !cons(s, i));
const dbl = (w: string) => w.length >= 2 && w.at(-1) === w.at(-2) && cons(w, w.length - 1);
const cvc = (w: string) => w.length >= 3 && cons(w, w.length - 3) && !cons(w, w.length - 2) && cons(w, w.length - 1) && !'wxy'.includes(w.at(-1)!);

function rules(s: string): [string, string][] { return s.split(' ').map((r) => r.split('>') as [string, string]); }
const S2 = rules('ational>ate tional>tion enci>ence anci>ance izer>ize abli>able alli>al entli>ent eli>e ousli>ous ization>ize ation>ate ator>ate alism>al iveness>ive fulness>ful ousness>ous aliti>al iviti>ive biliti>ble');
const S3 = rules('icate>ic ative> alize>al iciti>ic ical>ic ful> ness>');
const S4 = rules('al> ance> ence> er> ic> able> ible> ant> ement> ment> ent> ion> ou> ism> ate> iti> ous> ive> ize>');
const longest = (w: string, rs: [string, string][]) => rs.filter(([s]) => w.endsWith(s)).sort((a, b) => b[0].length - a[0].length)[0];


// Words every job posting uses; matching on them says nothing about fit.
const POSTING_NOISE = new Set(`ability able across apply applicant benefit best bonus build building candidate career
collaborate collaborative collaboration company communication competitive customer day deliver degree design develop
developer developing development drive employee engineer engineering ensure environment equal etc excellent experience
experienced fast field full good great grow growth feature training train measure page growth handle handling help high highly hire hiring impact include including insurance
job join knowledge large lead learn level looking love make must need new offer office opportunity own ownership
part people plus position prefer preferred problem product project provide qualification quality related remote
require required requirement responsibility role salary self senior similar skill software solution solve solving
start startup strong support team technical technology time tool understand understanding use user using value want
way well work working world write writing written year real one two run running ship shipping code coding science
computer based live scale first end every take keep data system service application app model process result show
set small say number test single track record`.split(/\s+/).map((w) => stem(w)));

const TOKEN = /c\+\+|c#|[a-z]+\.js\b|ci\/cd|[a-z0-9]+/gi;
const ALIAS: Record<string, string> = { 'c++': 'cpp', 'c#': 'csharp', 'ci/cd': 'cicd', k8s: 'kubernetes', postgres: 'postgresql', golang: 'go' };

export function tokens(text: string): { raw: string; term: string | null }[] {
  return (text.match(TOKEN) ?? []).map((raw) => {
    const low = raw.toLowerCase();
    if (STOP.has(low)) return { raw, term: null };
    return { raw, term: stem(ALIAS[low] ?? low.replace('.', '')) };
  });
}

interface Posting { id: number; tf: number; positions: number[] }

export class Index {
  private postings = new Map<string, Posting[]>();
  private lengths: number[] = [];
  private total = 0;
  private surface = new Map<string, string>();

  constructor(readonly docs: Doc[]) {
    docs.forEach((d, id) => {
      const seen = new Map<string, Posting>();
      let length = 0;
      tokens(`${d.title} ${d.text}`).forEach(({ raw, term }, pos) => {
        if (!term) return;
        length++;
        // remember how the word is written on the site, preferring capitals (PyTorch over pytorch)
        const s = this.surface.get(term);
        if (!s || (s === s.toLowerCase() && raw !== raw.toLowerCase())) this.surface.set(term, raw);
        const p = seen.get(term);
        if (p) { p.tf++; p.positions.push(pos); } else seen.set(term, { id, tf: 1, positions: [pos] });
      });
      for (const [t, p] of seen) {
        const list = this.postings.get(t);
        if (list) list.push(p); else this.postings.set(t, [p]); // ids ascend, so lists stay sorted
      }
      this.lengths[id] = length;
      this.total += length;
    });
  }

  get termCount() { return this.postings.size; }
  idf(term: string) {
    const n = this.docs.length, df = this.postings.get(term)?.length ?? 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }
  score(term: string, p: Posting) {
    const k1 = 1.5, b = 0.75;
    const norm = k1 * (1 - b + (b * this.lengths[p.id]) / (this.total / this.docs.length));
    return (this.idf(term) * p.tf * (k1 + 1)) / (p.tf + norm);
  }

  /** Short queries: every word must match; the last word may be unfinished. */
  search(q: string, k = 6): Hit[] {
    const terms = [...new Set(tokens(q).map((t) => t.term).filter((t): t is string => !!t))];
    if (!terms.length) return [];
    const last = tokens(q).at(-1)!.raw.toLowerCase();
    const groups = terms.map((t, i) => {
      if (i < terms.length - 1 || last.length < 2) return [t];
      const more = [...this.postings.keys()].filter((v) => v !== t && v.startsWith(last));
      return [t, ...more];
    });
    return this.rank(groups, true, k);
  }

  /** Job postings: any word may match, minus the words every posting uses. */
  match(posting: string, k = 4, skip?: (d: Doc) => boolean): Hit[] {
    const terms = new Set<string>();
    for (const { term } of tokens(posting)) {
      if (term && term.length > 1 && !/^\d+$/.test(term) && !POSTING_NOISE.has(term) && this.postings.has(term)) terms.add(term);
    }
    const hits = this.rank([...terms].map((t) => [t]), false, k, skip);
    return hits.filter((h) => h.score > hits[0].score * 0.35); // a weak match is not a match
  }

  private rank(groups: string[][], all: boolean, k: number, skip?: (d: Doc) => boolean): Hit[] {
    const acc = new Map<number, { score: number; groups: number; terms: [string, number][] }>();
    for (const g of groups) {
      const inGroup = new Set<number>();
      for (const t of g) for (const p of this.postings.get(t) ?? []) {
        const a = acc.get(p.id) ?? { score: 0, groups: 0, terms: [] };
        const s = this.score(t, p);
        a.score += s;
        a.terms.push([t, s]);
        if (!inGroup.has(p.id)) { a.groups++; inGroup.add(p.id); }
        acc.set(p.id, a);
      }
    }
    const top = new TopK<number>(k);
    for (const [id, a] of acc) if ((!all || a.groups === groups.length) && !skip?.(this.docs[id])) top.offer(a.score, id);
    return top.results().map(([score, id]) => ({
      doc: this.docs[id],
      score,
      terms: acc.get(id)!.terms.sort((x, y) => y[1] - x[1]).map(([t]) => t),
    }));
  }

  label(term: string) { return this.surface.get(term) ?? term; }
}

/** Bounded min-heap: keeps the k best without sorting everything. */
export class TopK<T> {
  private heap: [number, number, T][] = [];
  private seq = 0;
  constructor(private k: number) {}
  private less(a: [number, number, T], b: [number, number, T]) { return a[0] !== b[0] ? a[0] < b[0] : a[1] < b[1]; }
  offer(score: number, item: T) {
    const e: [number, number, T] = [score, -this.seq++, item];
    const h = this.heap;
    if (h.length < this.k) {
      h.push(e);
      for (let i = h.length - 1; i > 0;) {
        const p = (i - 1) >> 1;
        if (!this.less(h[i], h[p])) break;
        [h[p], h[i]] = [h[i], h[p]]; i = p;
      }
    } else if (this.less(h[0], e)) {
      h[0] = e;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < h.length && this.less(h[l], h[m])) m = l;
        if (r < h.length && this.less(h[r], h[m])) m = r;
        if (m === i) break;
        [h[m], h[i]] = [h[i], h[m]]; i = m;
      }
    }
  }
  results(): [number, T][] {
    return [...this.heap].sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(([s, , t]) => [s, t]);
  }
}

export function stem(w: string): string {
  if (w.length <= 2) return w;
  // 1a
  if (w.endsWith('sses') || w.endsWith('ies')) w = w.slice(0, -2);
  else if (!w.endsWith('ss') && w.endsWith('s')) w = w.slice(0, -1);
  // 1b
  if (w.endsWith('eed')) { if (measure(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
  else {
    const cut = w.endsWith('ed') && hasVowel(w.slice(0, -2)) ? 2 : w.endsWith('ing') && hasVowel(w.slice(0, -3)) ? 3 : 0;
    if (cut) {
      w = w.slice(0, -cut);
      if (/(at|bl|iz)$/.test(w)) w += 'e';
      else if (dbl(w) && !'lsz'.includes(w.at(-1)!)) w = w.slice(0, -1);
      else if (measure(w) === 1 && cvc(w)) w += 'e';
    }
  }
  // 1c
  if (w.endsWith('y') && hasVowel(w.slice(0, -1))) w = w.slice(0, -1) + 'i';
  // 2, 3
  for (const rs of [S2, S3]) {
    const r = longest(w, rs);
    if (r && measure(w.slice(0, -r[0].length)) > 0) w = w.slice(0, -r[0].length) + r[1];
  }
  // 4
  const r4 = longest(w, S4);
  if (r4) {
    const s = w.slice(0, -r4[0].length);
    if (measure(s) > 1 && !(r4[0] === 'ion' && !/[st]$/.test(s))) w = s;
  }
  // 5
  if (w.endsWith('e')) {
    const s = w.slice(0, -1), m = measure(s);
    if (m > 1 || (m === 1 && !cvc(s))) w = s;
  }
  if (measure(w) > 1 && dbl(w) && w.endsWith('l')) w = w.slice(0, -1);
  return w;
}
