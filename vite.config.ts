import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

interface FeedItem {
  slug: string;
  date: string;
  title: string;
  summary: string;
}

function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function collectFeedItems(rootDir: string): FeedItem[] {
  const postsDir = path.join(rootDir, 'src/content/posts');
  if (!fs.existsSync(postsDir)) return [];

  const files = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'));
  const items: FeedItem[] = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf-8').replace(/\r\n/g, '\n');
    const fallbackSlug = file.replace(/\.md$/, '');
    const meta: Record<string, string> = {};

    if (raw.startsWith('---\n')) {
      const end = raw.indexOf('\n---\n', 4);
      if (end !== -1) {
        const header = raw.slice(4, end);
        for (const line of header.split('\n')) {
          const idx = line.indexOf(':');
          if (idx === -1) continue;
          const k = line.slice(0, idx).trim();
          const v = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
          meta[k] = v;
        }
      }
    }

    items.push({
      slug: meta.slug || fallbackSlug,
      date: meta.date || '2026-01-01',
      title: meta.title || fallbackSlug,
      summary: meta.summary || meta.summaryEn || '',
    });
  }

  return items.sort((a, b) => b.date.localeCompare(a.date));
}

function buildRssXml(rootDir: string): string {
  const siteUrl = 'https://madoromi.dev';
  const items = collectFeedItems(rootDir);
  const nowRfc822 = new Date().toUTCString();

  const itemsXml = items
    .map((item) => {
      const link = `${siteUrl}/notes/${encodeURIComponent(item.slug)}`;
      const parsedDate = Number.isNaN(Date.parse(item.date))
        ? nowRfc822
        : new Date(item.date).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${parsedDate}</pubDate>`,
        item.summary ? `      <description>${escapeXml(item.summary)}</description>` : '',
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>Sakura Madoromi — madoromi.dev</title>',
    `    <link>${siteUrl}/</link>`,
    `    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />`,
    '    <description>Notes and writings from Sakura Madoromi (madoromi.dev).</description>',
    '    <language>zh-CN</language>',
    `    <lastBuildDate>${nowRfc822}</lastBuildDate>`,
    itemsXml,
    '  </channel>',
    '</rss>',
    '',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

function rssFeedPlugin(): Plugin {
  let rootDir = process.cwd();
  return {
    name: 'madoromi-rss-feed',
    configResolved(config) {
      rootDir = config.root;
    },
    configureServer(server) {
      server.middlewares.use('/rss.xml', (_req, res) => {
        res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
        res.end(buildRssXml(rootDir));
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'rss.xml',
        source: buildRssXml(rootDir),
      });
    },
  };
}

function inlineEntryCssPlugin(): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();
  return {
    name: 'madoromi-inline-entry-css',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root;
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distDir = path.resolve(rootDir, outDir);
      const htmlPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(htmlPath)) return;

      let html = fs.readFileSync(htmlPath, 'utf-8');
      const linkRe = /<link\s+rel="stylesheet"[^>]*href="(\/assets\/index-[^"]+\.css)"[^>]*>/g;
      let match: RegExpExecArray | null;
      const toDelete: string[] = [];

      while ((match = linkRe.exec(html)) !== null) {
        const href = match[1];
        const cssFile = path.join(distDir, href.replace(/^\//, ''));
        if (fs.existsSync(cssFile)) {
          const css = fs.readFileSync(cssFile, 'utf-8');
          html = html.replace(match[0], `<style>${css}</style>`);
          toDelete.push(cssFile);
        }
      }

      if (toDelete.length > 0) {
        fs.writeFileSync(htmlPath, html, 'utf-8');
        for (const f of toDelete) {
          fs.rmSync(f, { force: true });
        }
      }
    },
  };
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: isSsrBuild ? [react()] : [react(), rssFeedPlugin(), inlineEntryCssPlugin()],
  build: {
    target: 'es2022',
    ...(isSsrBuild
      ? {}
      : {
          rollupOptions: {
            output: {
              manualChunks(id) {
                if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) {
                  return 'react-vendor';
                }
                if (
                  id.includes('node_modules/marked') ||
                  id.includes('node_modules/highlight.js')
                ) {
                  return 'markdown';
                }
              },
            },
          },
        }),
  },
}));
