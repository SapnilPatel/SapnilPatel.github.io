import { Index, tokens, type Doc, type Hit } from '../lib/minisearch';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const docs: Doc[] = JSON.parse($('searchable').textContent!);
const index = new Index(docs);

/** Mean of repeated runs, because browsers round their clocks. */
function timed<T>(fn: () => T): [T, string] {
  const out = fn();
  const t0 = performance.now();
  for (let i = 0; i < 40; i++) fn();
  const ms = (performance.now() - t0) / 40;
  return [out, ms < 0.01 ? 'under 0.01 ms' : `${ms.toFixed(2)} ms`];
}

function el(tag: string, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** The sentence with the most matched words, with those words marked. */
function snippet(hit: Hit, max = 190) {
  const terms = new Set(hit.terms);
  const sentences = hit.doc.text.split(/(?<=[.?!]) +/);
  const best = sentences
    // the last sentence is a list of tools; show it only when nothing else matches
    .map((s, i) => ({ s, n: (i === sentences.length - 1 && i > 0 ? 0.1 : 1) * new Set(tokens(s).map((t) => t.term).filter((t) => t && terms.has(t))).size }))
    .sort((a, b) => b.n - a.n)[0].s;
  const p = el('p', 'mt-1 text-sm leading-relaxed text-mute');
  const text = best.length > max ? best.slice(0, best.lastIndexOf(' ', max)) + ' …' : best;
  let at = 0;
  for (const { raw, term } of tokens(text)) {
    const i = text.indexOf(raw, at);
    if (i < 0) continue;
    if (term && terms.has(term)) {
      p.append(text.slice(at, i), el('mark', '', raw));
      at = i + raw.length;
    }
  }
  p.append(text.slice(at));
  return p;
}

function go(href: string) {
  const target = document.querySelector<HTMLElement>(href);
  if (!target) return;
  history.replaceState(null, '', href);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // tall cards would hide their title under the header if centered
  const block = target.offsetHeight > innerHeight * 0.7 ? 'start' : 'center';
  target.scrollIntoView({ block, behavior: still ? 'auto' : 'smooth' });
  target.classList.remove('found');
  void target.offsetWidth;
  target.classList.add('found');
}

// ── job posting matcher ──────────────────────────────────────────────────
const posting = $<HTMLTextAreaElement>('posting');
const list = $('matches');
const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-sample]')];

function match() {
  const text = posting.value;
  chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.sample === text)));
  const [hits, ms] = timed(() => index.match(text, 4, (d) => d.kind === 'Stack' || d.kind === 'Education'));
  list.replaceChildren(...hits.map((h) => {
    const li = el('li', 'py-4');
    const a = el('a', 'group block') as HTMLAnchorElement;
    a.href = h.doc.href;
    const head = el('div', 'flex flex-wrap items-baseline justify-between gap-x-3');
    head.append(el('span', 'font-serif text-lg font-semibold text-ink2 group-hover:text-accent', h.doc.title), el('span', 'text-xs text-mute', h.doc.kind));
    const tags = el('p', 'mt-2 flex flex-wrap gap-1.5');
    h.terms.slice(0, 7).forEach((t) => tags.append(el('span', 'rounded bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-deep', index.label(t))));
    a.append(head, snippet(h), tags);
    a.addEventListener('click', (e) => { e.preventDefault(); go(h.doc.href); });
    li.append(a);
    return li;
  }));
  if (hits.length) $('match-stats').textContent = `Ranked in ${ms} on your device.`;
  else {
    $('match-stats').textContent = '';
    list.append(el('li', 'py-6 text-mute', text.trim() ? 'No match yet. Paste the requirements part of the posting, with its tools and technologies.' : 'Paste a posting, or pick a sample role.'));
  }
}
let wait = 0;
posting.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(match, 120); });
chips.forEach((c) => c.addEventListener('click', () => { posting.value = c.dataset.sample!; match(); }));
match();

// ── search palette ───────────────────────────────────────────────────────
const dlg = $<HTMLDialogElement>('palette');
const input = $<HTMLInputElement>('palette-q');
const results = $('palette-list');
let hits: Hit[] = [];
let active = 0;

function select(i: number) {
  active = i;
  [...results.children].forEach((c, n) => c.setAttribute('aria-selected', String(n === i)));
  input.setAttribute('aria-activedescendant', hits.length ? `hit-${i}` : '');
  results.children[i]?.scrollIntoView({ block: 'nearest' });
}
function choose(i: number) {
  if (!hits[i]) return;
  dlg.close();
  go(hits[i].doc.href);
}
function search() {
  const q = input.value;
  let ms = '';
  [hits, ms] = timed(() => index.search(q));
  results.replaceChildren(...hits.map((h, i) => {
    const li = el('li', 'hit');
    li.id = `hit-${i}`;
    li.setAttribute('role', 'option');
    const head = el('div', 'flex items-baseline justify-between gap-3');
    head.append(el('span', 'font-serif font-semibold text-ink2', h.doc.title), el('span', 'shrink-0 text-xs text-mute', h.doc.kind));
    li.append(head, snippet(h, 130));
    li.addEventListener('click', () => choose(i));
    li.addEventListener('pointermove', () => active !== i && select(i));
    return li;
  }));
  select(0);
  $('palette-stats').textContent = !q.trim()
    ? `${docs.length} entries and ${index.termCount} distinct words, indexed when this page loaded.`
    : hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'} in ${ms}. Enter opens the selected one.` : `Nothing here mentions "${q.trim()}". Try a language, a tool or a topic.`;
}
function open() { if (!dlg.open) { dlg.showModal(); input.select(); search(); } }

document.querySelectorAll('[data-open-search]').forEach((b) => b.addEventListener('click', open));
$('palette-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
input.addEventListener('input', search);
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (hits.length) select((active + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length);
  } else if (e.key === 'Enter') { e.preventDefault(); choose(active); }
});
addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : open(); }
});
if (!/Mac|iPhone|iPad/.test(navigator.platform)) document.querySelectorAll('[data-key]').forEach((k) => (k.textContent = 'Ctrl K'));

// ── showcase panel: links jump to the project, and the small box runs real searches ──
document.querySelectorAll<HTMLAnchorElement>('[data-jump]').forEach((a) =>
  a.addEventListener('click', (e) => { e.preventDefault(); go(a.getAttribute('href')!); }));

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const q = $('demo-q'), hit = $('demo-hit');
  const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
  let seen = true;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(q);
  (async () => {
    for (let i = 0; ; i++) {
      await pause(2800);
      while (!seen || document.hidden || document.documentElement.hasAttribute('data-paused')) await pause(500);
      const word = ['C++', 'BM25', 'fraud'][i % 3];
      hit.style.visibility = 'hidden';
      for (let n = 1; n <= word.length; n++) { q.textContent = word.slice(0, n); await pause(110); }
      hit.textContent = index.search(word).find((h) => /Project|Deep dive/.test(h.doc.kind))?.doc.title ?? '';
      hit.style.visibility = '';
    }
  })();
}
