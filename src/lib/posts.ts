export interface PostMeta {
  slug: string;
  date: string;
  tags: string[];
  title: { zh: string; en: string };
  summary: { zh: string; en: string };
  bodyZh: string;
  bodyEn: string;
  readingMinutes: { zh: number; en: number };
}

interface ParsedFrontmatter {
  meta: Record<string, string | string[]>;
  content: string;
}

function parseFrontmatter(raw: string): ParsedFrontmatter {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { meta: {}, content: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { meta: {}, content: normalized };
  }
  const header = normalized.slice(4, endIdx);
  const content = normalized.slice(endIdx + 5).trim();
  const meta: Record<string, string | string[]> = {};

  for (const line of header.split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const rawVal = line.slice(colon + 1).trim();
    if (rawVal.startsWith('[') && rawVal.endsWith(']')) {
      meta[key] = rawVal
        .slice(1, -1)
        .split(',')
        .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else {
      meta[key] = rawVal.replace(/^['"]|['"]$/g, '');
    }
  }
  return { meta, content };
}

function estimateMinutes(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  const words = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  const total = cjk / 380 + words / 220;
  return Math.max(1, Math.round(total));
}

function splitBilingualContent(content: string): { zh: string; en: string } {
  const marker = '<!-- lang:en -->';
  const idx = content.indexOf(marker);
  if (idx === -1) {
    return { zh: content, en: '' };
  }
  return {
    zh: content.slice(0, idx).trim(),
    en: content.slice(idx + marker.length).trim(),
  };
}

const rawModules = import.meta.glob('../content/posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const ALL_POSTS: PostMeta[] = Object.entries(rawModules)
  .map(([path, raw]) => {
    const filename = path.split('/').pop() || '';
    const fallbackSlug = filename.replace(/\.md$/, '');
    const { meta, content } = parseFrontmatter(raw);
    const { zh, en } = splitBilingualContent(content);

    const slug = typeof meta.slug === 'string' && meta.slug ? meta.slug : fallbackSlug;
    const date = typeof meta.date === 'string' ? meta.date : '2026-01-01';
    const tags = Array.isArray(meta.tags) ? meta.tags : [];
    const titleZh = typeof meta.title === 'string' ? meta.title : fallbackSlug;
    const titleEn = typeof meta.titleEn === 'string' && meta.titleEn ? meta.titleEn : titleZh;
    const summaryZh = typeof meta.summary === 'string' ? meta.summary : '';
    const summaryEn = typeof meta.summaryEn === 'string' && meta.summaryEn ? meta.summaryEn : summaryZh;

    return {
      slug,
      date,
      tags,
      title: { zh: titleZh, en: titleEn },
      summary: { zh: summaryZh, en: summaryEn },
      bodyZh: zh,
      bodyEn: en,
      readingMinutes: {
        zh: estimateMinutes(zh || en),
        en: estimateMinutes(en || zh),
      },
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

export function getAllPosts(): PostMeta[] {
  return ALL_POSTS;
}

export function getPostBySlug(slug: string): PostMeta | undefined {
  return ALL_POSTS.find((p) => p.slug === slug);
}

export function getAllTags(): string[] {
  const set = new Set<string>();
  for (const post of ALL_POSTS) {
    for (const tag of post.tags) set.add(tag);
  }
  return Array.from(set);
}
