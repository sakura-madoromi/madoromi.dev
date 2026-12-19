import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { PROFILE, UI_COPY } from '../data/profile';
import { getAllPosts, getPostBySlug } from '../lib/posts';
import { renderPostHtml } from '../lib/markdownRenderer';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import '../styles/markdown.css';

export function NoteDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale } = useSite();
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const allPosts = getAllPosts();
  const post = slug ? getPostBySlug(slug) : undefined;
  const currentIdx = post ? allPosts.findIndex((p) => p.slug === post.slug) : -1;
  const prevPost = currentIdx > 0 ? allPosts[currentIdx - 1] : undefined;
  const nextPost =
    currentIdx >= 0 && currentIdx < allPosts.length - 1 ? allPosts[currentIdx + 1] : undefined;

  useDocumentTitle(
    post ? `${post.title[locale]} · ${PROFILE.name}` : `404 · ${PROFILE.domain}`
  );

  const rendered = useMemo(() => {
    if (!post) return null;
    return renderPostHtml(post, locale);
  }, [post, locale]);

  useEffect(() => {
    const container = bodyRef.current;
    if (!container) return;

    const copyLabel = UI_COPY.sections.copyEmail[locale];
    const copiedLabel = UI_COPY.sections.copied[locale];

    container.querySelectorAll<HTMLButtonElement>('[data-copy-code]').forEach((btn) => {
      btn.textContent = copyLabel;
    });

    const handleClick = async (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>(
        '[data-copy-code]'
      );
      if (!target) return;
      const codeEl = target.closest('.code-block')?.querySelector('pre code');
      const codeText = codeEl?.textContent || '';
      if (!codeText) return;
      try {
        await navigator.clipboard.writeText(codeText);
        target.textContent = copiedLabel;
        target.setAttribute('data-copied', 'true');
        window.setTimeout(() => {
          target.textContent = copyLabel;
          target.removeAttribute('data-copied');
        }, 1800);
      } catch {
        // ignore clipboard denial
      }
    };

    container.addEventListener('click', handleClick);
    return () => container.removeEventListener('click', handleClick);
  }, [rendered, locale]);

  if (!post || !rendered) {
    return (
      <main className="page-main">
        <div className="container article-wrap">
          <Link to="/notes" className="article-back">
            <ArrowLeft size={15} strokeWidth={1.7} />
            <span>{UI_COPY.notesPage.backToNotes[locale]}</span>
          </Link>
          <p style={{ color: 'var(--ink-secondary)' }}>{UI_COPY.notesPage.notFound[locale]}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="page-main">
      <article className="container article-wrap">
        <Link to="/notes" className="article-back">
          <ArrowLeft size={15} strokeWidth={1.7} />
          <span>{UI_COPY.notesPage.backToNotes[locale]}</span>
        </Link>

        <header className="article-header">
          <div className="article-meta tabular">
            <time dateTime={post.date}>{post.date}</time>
            <span>·</span>
            <span>
              {post.readingMinutes[locale]} {UI_COPY.notesPage.readTime[locale]}
            </span>
          </div>
          <h1 className="article-title">{post.title[locale]}</h1>
          {post.summary[locale] && <p className="article-summary">{post.summary[locale]}</p>}
          {post.tags.length > 0 && (
            <div className="article-tags">
              {post.tags.map((tag) => (
                <span key={tag} className="note-tag-pill">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {rendered.isFallback && (
          <div className="lang-notice">{UI_COPY.notesPage.fallbackNotice[locale]}</div>
        )}

        <div
          ref={bodyRef}
          className="markdown-body"
          dangerouslySetInnerHTML={{ __html: rendered.html }}
        />

        <p className="article-license">
          {UI_COPY.notesPage.licensePrefix[locale]}
          <a
            href={locale === 'zh' ? PROFILE.license.urlZh : PROFILE.license.url}
            target="_blank"
            rel="license noopener noreferrer"
          >
            {PROFILE.license.code}
          </a>
          {UI_COPY.notesPage.licenseSuffix[locale]}
        </p>

        {(prevPost || nextPost) && (
          <nav className="article-nav-footer" aria-label="Adjacent notes">
            {prevPost && (
              <Link to={`/notes/${prevPost.slug}`} className="article-nav-card">
                <span className="article-nav-label">← {UI_COPY.notesPage.prevPost[locale]}</span>
                <span className="article-nav-title">{prevPost.title[locale]}</span>
              </Link>
            )}
            {nextPost && (
              <Link to={`/notes/${nextPost.slug}`} className="article-nav-card next">
                <span className="article-nav-label">{UI_COPY.notesPage.nextPost[locale]} →</span>
                <span className="article-nav-title">{nextPost.title[locale]}</span>
              </Link>
            )}
          </nav>
        )}
      </article>
    </main>
  );
}
