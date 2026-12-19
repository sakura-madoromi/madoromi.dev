import { Marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import rust from 'highlight.js/lib/languages/rust';
import typescript from 'highlight.js/lib/languages/typescript';
import bash from 'highlight.js/lib/languages/bash';
import cpp from 'highlight.js/lib/languages/cpp';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import type { Locale } from '../data/profile';
import type { PostMeta } from './posts';

hljs.registerLanguage('rust', rust);
hljs.registerLanguage('rs', rust);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('json', json);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('md', markdown);

const markedInstance = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    code({ text, lang }) {
      const safeLang = (lang || '').trim().toLowerCase().replace(/[^a-z0-9_+-]/g, '');
      let highlighted: string;
      if (safeLang && hljs.getLanguage(safeLang)) {
        highlighted = hljs.highlight(text, { language: safeLang }).value;
      } else {
        highlighted = text
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }
      const label = safeLang || 'text';
      return `<div class="code-block"><div class="code-block-bar"><span class="code-block-lang">${label}</span><button type="button" class="code-copy-btn" data-copy-code="true">Copy</button></div><pre><code class="hljs language-${label}">${highlighted}</code></pre></div>`;
    },
    link({ href, title, tokens }) {
      const inner = this.parser.parseInline(tokens);
      const isExternal = /^https?:\/\//.test(href);
      const titleAttr = title ? ` title="${title.replace(/"/g, '&quot;')}"` : '';
      const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${href}"${titleAttr}${extAttrs}>${inner}</a>`;
    },
  },
});

export function renderPostHtml(post: PostMeta, locale: Locale): { html: string; isFallback: boolean } {
  if (locale === 'en') {
    if (post.bodyEn) {
      return { html: markedInstance.parse(post.bodyEn) as string, isFallback: false };
    }
    return { html: markedInstance.parse(post.bodyZh) as string, isFallback: true };
  }
  if (post.bodyZh) {
    return { html: markedInstance.parse(post.bodyZh) as string, isFallback: false };
  }
  return { html: markedInstance.parse(post.bodyEn) as string, isFallback: true };
}
