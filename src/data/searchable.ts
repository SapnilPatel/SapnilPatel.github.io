// Everything the on-page search engine indexes, built from site.ts at build time.
import { roles, featured, flagships, projects, education, skills } from './site';
import type { Doc } from '../lib/minisearch';

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const searchable: Doc[] = [
  ...roles.map((r) => ({ kind: 'Experience', title: `${r.title}, ${r.org.split(' · ')[0]}`, text: r.points.join('. ') + '.', href: `#${slug(r.org)}` })),
  ...featured.map((p) => ({
    kind: 'Project', title: p.name,
    text: `${p.summary} ${p.metrics.map((m) => `${m.value} ${m.label}`).join('. ')}. ${p.tag.replace(' · ', ', ')}, ${p.stack.join(', ')}.`,
    href: `#${slug(p.name)}`,
  })),
  ...flagships.map((f) => ({ kind: 'Deep dive', title: f.name, text: `${f.oneLiner} ${f.approach.join('. ')}. ${f.stack.join(', ')}.`, href: `#${slug(f.name)}` })),
  ...projects.map((p) => ({ kind: 'Project', title: p.name, text: `${p.blurb} ${p.stack.join(', ')}.`, href: `#${slug(p.name)}` })),
  ...education.map((e) => ({ kind: 'Education', title: `${e.degree}, ${e.school}`, text: `${e.detail.replaceAll(' · ', ', ')}.`, href: `#${slug(e.school)}` })),
  ...Object.entries(skills).map(([g, items]) => ({ kind: 'Stack', title: g, text: items.join(', ') + '.', href: '#stack' })),
];
