# sapnilpatel.github.io

Personal site of **Sapnil Patel** — AI Engineer. Live at [sapnilpatel.github.io](https://sapnilpatel.github.io).

Astro 5 + Tailwind 4, statically built, deployed to GitHub Pages via Actions on every push to `main`.

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # outputs to dist/
```

## Edit content

All copy lives in [`src/data/site.ts`](src/data/site.ts) — profile, roles, projects. Edit that one file; every section updates.

## Structure

```
src/
  data/site.ts             ← all content
  layouts/Base.astro       ← head, SEO, JSON-LD
  components/
    Featured.astro         ← featured project card (screenshots in public/work/)
    Flagship.astro         ← flagship case-study card
    Showcase.astro         ← orange panel: "two of my real projects"
    SkillMap.astro         ← 3D skill map; data/skillmap.ts links skills to the cards that name them
    Match.astro            ← job-posting matcher + ⌘K search dialog
  lib/warehouse.ts         ← robots: A*, collision rules (port of the Python simulator)
  lib/minisearch.ts        ← BM25 search engine (port of minisearch)
  scripts/                 ← canvas drawing and search UI
  pages/index.astro        ← the page
  styles/global.css        ← design tokens ("engineer's notebook" theme)
```

## Live parts

The hero is a running warehouse simulation; elements marked `data-solid` are measured and routed around.
The matcher and ⌘K search index `site.ts` content in the visitor's browser. `npm test` checks both
(no collisions over 225,000 steps, A* against breadth-first search, search behavior) and runs before every deploy.

## Analytics

The site ships a [GoatCounter](https://www.goatcounter.com/) tag — privacy-friendly, free, no cookies — plus custom events for section views, scroll depth, and key clicks.

## Hosting portability

Nothing here is GitHub-Pages-specific: `npm run build` emits plain static files in `dist/`. To move to Cloudflare Pages / Netlify / Vercel, point them at the repo with build command `npm run build` and output dir `dist`.
