import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const ssrEntryPath = path.join(rootDir, '.ssr-tmp', 'entry-server.js');

function escapeHtmlAttr(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(input) {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function applyRouteHead(template, route, markdownCss) {
  const canonical =
    route.path === '/' ? 'https://madoromi.dev/' : `https://madoromi.dev${route.path}`;
  const titleText = escapeHtmlText(route.title);
  const titleAttr = escapeHtmlAttr(route.title);
  const descAttr = escapeHtmlAttr(route.description);

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${titleText}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${descAttr}" />`
    )
    .replace(
      /<link\s+rel="canonical"[^>]*\/>/,
      `<link rel="canonical" href="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:type"[^>]*\/>/,
      `<meta property="og:type" content="${route.ogType}" />`
    )
    .replace(
      /<meta\s+property="og:url"[^>]*\/>/,
      `<meta property="og:url" content="${canonical}" />`
    )
    .replace(
      /<meta\s+property="og:title"[^>]*\/>/,
      `<meta property="og:title" content="${titleAttr}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${descAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[^>]*\/>/,
      `<meta name="twitter:title" content="${titleAttr}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${descAttr}" />`
    );

  if (route.includeMarkdownCss && markdownCss) {
    html = html.replace('</head>', `  <style data-ssg-md>${markdownCss}</style>\n  </head>`);
  }

  return html;
}

async function main() {
  const templatePath = path.join(distDir, 'index.html');
  const template = fs.readFileSync(templatePath, 'utf-8');

  // Optional markdown CSS for article pages so prerendered notes paint styled immediately
  let markdownCss = '';
  const assetsDir = path.join(distDir, 'assets');
  if (fs.existsSync(assetsDir)) {
    const mdCssName = fs
      .readdirSync(assetsDir)
      .find((f) => f.startsWith('NoteDetailPage-') && f.endsWith('.css'));
    if (mdCssName) {
      markdownCss = fs.readFileSync(path.join(assetsDir, mdCssName), 'utf-8');
    }
  }

  const { render, getPrerenderRoutes } = await import(ssrEntryPath);
  const routes = getPrerenderRoutes();

  for (const route of routes) {
    const appHtml = render(route.path);
    const pageHtml = applyRouteHead(template, route, markdownCss).replace(
      '<div id="root"></div>',
      `<div id="root">${appHtml}</div>`
    );

    const outPath =
      route.path === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, route.path.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, pageHtml, 'utf-8');
    console.log(`Prerendered ${route.path} -> ${path.relative(rootDir, outPath)}`);
  }
}

main().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
