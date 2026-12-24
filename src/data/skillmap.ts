// The skill map, built from site.ts at build time. A skill appears only when a
// project or job on this page names it; skills with nothing behind them drop out.
import { roles, featured, flagships, projects } from './site.ts';

export interface MapNode { id: string; name: string; short: string; kind: 'skill' | 'project' | 'job'; line: string; href: string; at: [number, number, number] }
export interface SkillMap { nodes: MapNode[]; links: [number, number][] }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const SKILLS: [string, RegExp][] = [
  ['Python', /\bPython\b/], ['C++', /\bC\+\+/], ['TypeScript', /\bTypeScript\b/], ['SQL', /(?<!No)\bSQL\b/],
  ['AI agents', /\bagents?\b|multi-agent/i], ['Claude', /\bClaude\b/], ['MCP', /\bMCP\b/], ['LangGraph', /\bLangGraph\b/],
  ['LLMs', /\bLLMs?\b/], ['Ollama', /\bOllama\b/], ['Machine learning', /\bML model\b|predictive|XGBoost|PyTorch/],
  ['PyTorch', /\bPyTorch\b/], ['TensorFlow', /\bTensorFlow\b/], ['Hugging Face', /\bHugging Face\b/], ['DeepSpeed', /\bDeepSpeed\b/],
  ['XGBoost', /\bXGBoost\b/], ['HDBSCAN', /\bHDBSCAN\b/], ['PySpark', /\bPySpark\b/],
  ['Computer vision', /computer vision|YOLO/i], ['OpenCV', /\bOpenCV\b/],
  ['Next.js', /\bNext\.js\b/], ['REST API', /\bREST API\b/], ['FastAPI', /\bFastAPI\b/], ['PostgreSQL', /\bPostgreSQL\b/],
  ['Docker', /\bDocker\b/], ['GCP', /\bGCP\b/], ['Prometheus', /\bPrometheus\b/],
];
const SHORT: Record<string, string> = {
  'Silicon Validation Log-Analysis Agent': 'Log-Analysis Agent', 'Fraud-Ring Investigator': 'Fraud-Ring', 'llm-inference-optimizer': 'LLM Optimizer',
  minisearch: 'Minisearch', 'Agentic Anomaly & Root-Cause Intelligence': 'Anomaly Platform', 'Brain-Thought-Visualization': 'Brain Visualization',
  'Multi-Robot Warehouse Navigation Simulator': 'Warehouse Simulator', 'Pacific Production Services, Inc.': 'PPS', 'HexaCoder Technologies': 'HexaCoder',
};
const first = (s: string) => s.split(/(?<=[.?!]) |: | — /)[0].replace(/[.:]?$/, '.');

export function buildSkillMap(): SkillMap {
  const work = [
    ...featured.map((p) => ({ name: p.name, kind: 'project' as const, line: first(p.summary), text: [p.tag, p.summary, ...p.stack] })),
    ...flagships.map((f) => ({ name: f.name, kind: 'project' as const, line: first(f.oneLiner), text: [f.oneLiner, ...f.approach, ...f.stack] })),
    ...projects.map((p) => ({ name: p.name, kind: 'project' as const, line: first(p.blurb), text: [p.blurb, ...p.stack] })),
    ...roles.map((r) => ({ name: r.org.split(' · ')[0], kind: 'job' as const, line: `${r.title}, ${r.period}`, text: [r.title, ...r.points], org: r.org })),
  ];
  const nodes: MapNode[] = [];
  const links: [number, number][] = [];
  const index = new Map<string, number>();
  const add = (n: Omit<MapNode, 'id' | 'at'>) => {
    if (!index.has(n.name)) { index.set(n.name, nodes.length); nodes.push({ ...n, id: slug(n.name), at: [0, 0, 0] }); }
    return index.get(n.name)!;
  };
  for (const [skill, re] of SKILLS) {
    for (const w of work.filter((w) => w.text.some((t) => re.test(t)))) {
      links.push([
        add({ name: skill, short: skill, kind: 'skill', line: '', href: '' }),
        add({ name: w.name, short: SHORT[w.name] ?? w.name, kind: w.kind, line: w.line, href: `#${slug('org' in w ? w.org : w.name)}` }),
      ]);
    }
  }
  layout(nodes, links);
  return { nodes, links };
}

/** Force-directed layout in 3D: everything repels, links pull, a weak pull to the middle. */
function layout(nodes: MapNode[], links: [number, number][]) {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const at = nodes.map(() => [rnd() * 400, rnd() * 400, rnd() * 400]);
  for (let step = 0, N = 1200; step < N; step++) {
    const f = at.map((p) => p.map((v) => -v * 0.022));
    const push = (a: number, b: number, k: (d: number) => number) => {
      const d = [0, 1, 2].map((i) => at[a][i] - at[b][i]);
      const len = Math.hypot(...d) + 1;
      d.forEach((v, i) => { const g = (v / len) * k(len); f[a][i] += g; f[b][i] -= g; });
    };
    for (let a = 0; a < at.length; a++) for (let b = a + 1; b < at.length; b++) push(a, b, (d) => 9000 / (d * d));
    for (const [a, b] of links) push(a, b, (d) => (95 - d) * 0.045);
    const heat = 1 - step / N;
    at.forEach((p, n) => p.forEach((_, i) => (p[i] += Math.max(-9, Math.min(9, f[n][i])) * heat)));
  }
  const size = Math.max(...at.map((p) => Math.hypot(...p)));
  nodes.forEach((n, i) => (n.at = at[i].map((v) => +(v / size).toFixed(3)) as [number, number, number]));
}
