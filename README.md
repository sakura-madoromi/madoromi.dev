# madoromi.dev

Personal homepage and bilingual Markdown notes for **Sakura Madoromi** (`@sakura-madoromi`), built with Vite, React, TypeScript, and WebGL.

## Local Development

```bash
pnpm install
pnpm dev
```

Production build & preview:

```bash
pnpm build
pnpm preview
```

## Adding a Note

Create a Markdown file inside `src/content/posts/` (for example `src/content/posts/my-note.md`):

```markdown
---
title: 中文标题
titleEn: English Title
date: 2026-12-20
tags: [Rust, Linux]
summary: 中文摘要
summaryEn: English summary
---

中文正文……

<!-- lang:en -->

Optional English body...
```

Build-time RSS feed is emitted to `dist/rss.xml`.

## Key Paths

- Profile, projects, honors, license, and OpenPGP metadata: `src/data/profile.ts`
- Public OpenPGP key: `public/pgp-key.asc`
- Offline deep-space nebula baker: `scripts/bake_cosmos.rs` → `public/cosmos-dark.webp`
- Color tokens (Starry Night & Sakura Daylight): `src/styles/tokens.css`
- WebGL starfield, Dyson swarm & inner Solar System: `src/components/StarfieldCanvas.tsx`

## Deployment (Cloudflare Pages)

`public/_redirects` and `public/_headers` are pre-configured for Cloudflare Pages:

- **Build command**: `pnpm build`
- **Build output directory**: `dist`
- **Custom domain**: bind `madoromi.dev` in Cloudflare Pages → Custom domains

## License

Site prose and notes are licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
