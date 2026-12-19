import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';
import { PROFILE, UI_COPY } from '../data/profile';
import { getAllPosts, getAllTags } from '../lib/posts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotesPage() {
  const { locale } = useSite();
  const [selectedTag, setSelectedTag] = useState<string>('__all__');
  useDocumentTitle(`${UI_COPY.sections.notesTitle[locale]} · ${PROFILE.name}`);

  const allPosts = getAllPosts();
  const allTags = getAllTags();
  const filteredPosts =
    selectedTag === '__all__'
      ? allPosts
      : allPosts.filter((post) => post.tags.includes(selectedTag));

  return (
    <main className="page-main">
      <section className="content-section">
        <div className="container">
          <div className="section-header" style={{ marginBottom: '1.4rem' }}>
            <div>
              <h1 className="section-title" style={{ fontSize: 'clamp(1.9rem, 3.6vw, 2.55rem)' }}>
                {UI_COPY.sections.notesTitle[locale]}
              </h1>
              <p className="section-subtitle">{UI_COPY.sections.notesSubtitle[locale]}</p>
            </div>
          </div>

          {allPosts.length === 0 ? (
            <div className="notes-empty">{UI_COPY.notesPage.emptyAll[locale]}</div>
          ) : (
            <>
              <div className="filter-bar" role="tablist" aria-label="Filter notes by tag">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedTag === '__all__'}
                  data-active={selectedTag === '__all__'}
                  className="filter-pill"
                  onClick={() => setSelectedTag('__all__')}
                >
                  {UI_COPY.notesPage.allTags[locale]} ({allPosts.length})
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    role="tab"
                    aria-selected={selectedTag === tag}
                    data-active={selectedTag === tag}
                    className="filter-pill"
                    onClick={() => setSelectedTag(tag)}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {filteredPosts.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>{UI_COPY.notesPage.emptyFilter[locale]}</p>
              ) : (
                <div className="notes-list">
                  {filteredPosts.map((post) => (
                    <Link key={post.slug} to={`/notes/${post.slug}`} className="note-row">
                      <div>
                        <time className="note-date tabular" dateTime={post.date}>
                          {post.date}
                        </time>
                        <div
                          className="mono tabular"
                          style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}
                        >
                          {post.readingMinutes[locale]} {UI_COPY.notesPage.readTime[locale]}
                        </div>
                      </div>
                      <div>
                        <h2 className="note-row-title">{post.title[locale]}</h2>
                        {post.summary[locale] && (
                          <p className="note-row-summary">{post.summary[locale]}</p>
                        )}
                      </div>
                      <div className="note-row-tags">
                        {post.tags.map((tag) => (
                          <span key={tag} className="note-tag-pill">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
