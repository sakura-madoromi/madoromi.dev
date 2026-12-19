import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Github,
  KeyRound,
  Mail,
  Send,
  Terminal,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { HONORS, NOW_ITEMS, PROFILE, PROJECTS, UI_COPY } from '../data/profile';
import { getAllPosts } from '../lib/posts';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function HomePage() {
  const { locale } = useSite();
  const [copiedField, setCopiedField] = useState<'email' | 'pgp' | 'gpgCmd' | null>(null);
  const recentPosts = getAllPosts().slice(0, 3);
  useDocumentTitle(`${PROFILE.name} — ${PROFILE.domain}`);

  const handleCopy = async (value: string, field: 'email' | 'pgp' | 'gpgCmd') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 2000);
    } catch {
      if (field === 'email') window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  return (
    <main className="page-main">
      {/* Hero — Open Deep Space & Future Inner Solar System on Right */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <div className="hero-identity-row">
              <div className="avatar-orbit-wrap">
                <img
                  src={PROFILE.avatarUrl}
                  alt={PROFILE.name}
                  className="avatar-img"
                  width={62}
                  height={62}
                  decoding="async"
                  fetchPriority="high"
                />
                <svg className="avatar-orbit-ring" viewBox="0 0 80 80" fill="none" aria-hidden="true">
                  <ellipse
                    cx="40"
                    cy="40"
                    rx="38"
                    ry="16"
                    transform="rotate(-24 40 40)"
                    stroke="var(--accent-sakura)"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                  <circle cx="9" cy="52" r="2.2" fill="var(--accent-sakura)" />
                </svg>
              </div>
              <div className="handle-line">
                <span className="handle-tag">@{PROFILE.handle}</span>
                <span className="pride-ribbon" aria-hidden="true" title="Bisexual" />
              </div>
            </div>

            <h1 className="hero-title">{PROFILE.name}</h1>

            <p className="hero-epigraph">
              <span className="epigraph-rule" aria-hidden="true" />
              <span>{PROFILE.epigraph}</span>
            </p>

            <div className="hero-stream">
              {PROFILE.introLines[locale].map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>

            <div className="hero-actions">
              <Link to="/notes" className="btn-primary">
                <span>{UI_COPY.hero.ctaNotes[locale]}</span>
                <ArrowRight size={15} strokeWidth={1.8} />
              </Link>
              <Link to="/projects" className="btn-secondary">
                <span>{UI_COPY.hero.ctaProjects[locale]}</span>
              </Link>
              <div className="hero-social-links">
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-circle"
                  aria-label="GitHub"
                  title="GitHub"
                >
                  <Github size={17} strokeWidth={1.7} />
                </a>
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="social-circle"
                  aria-label="Email"
                  title={PROFILE.email}
                >
                  <Mail size={17} strokeWidth={1.7} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Living Room: Now + Minimal Works Directory */}
      <section className="content-section compact-section">
        <div className="container living-grid">
          <div>
            <div className="mini-section-head">
              <h2 className="mini-section-title">{UI_COPY.sections.nowTitle[locale]}</h2>
              <span className="mono tabular mini-section-meta">{NOW_ITEMS.updated}</span>
            </div>
            <ul className="now-list">
              {NOW_ITEMS.lines[locale].map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mini-section-head">
              <h2 className="mini-section-title">{UI_COPY.sections.worksIndexTitle[locale]}</h2>
              <Link to="/projects" className="mini-section-link">
                <span>{UI_COPY.sections.worksDetails[locale]}</span>
                <ArrowRight size={13} strokeWidth={1.7} />
              </Link>
            </div>
            <ul className="works-index-list">
              {PROJECTS.map((project) => (
                <li key={project.id} className="works-index-item">
                  <a
                    href={project.docsUrl || project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="works-index-row"
                  >
                    <span className="works-index-name mono">{project.shortName}</span>
                    <span className="works-index-desc">{project.shortDesc[locale]}</span>
                    <ArrowUpRight size={14} strokeWidth={1.6} className="works-index-arrow" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Recent Notes (auto-appears once Markdown notes exist in src/content/posts/) */}
      {recentPosts.length > 0 && (
        <section className="content-section compact-section">
          <div className="container">
            <div className="mini-section-head">
              <h2 className="mini-section-title">{UI_COPY.sections.notesTitle[locale]}</h2>
              <Link to="/notes" className="mini-section-link">
                <span>{UI_COPY.sections.allNotes[locale]}</span>
                <ArrowRight size={13} strokeWidth={1.7} />
              </Link>
            </div>

            <div className="notes-list">
              {recentPosts.map((post) => (
                <Link key={post.slug} to={`/notes/${post.slug}`} className="note-row">
                  <time className="note-date tabular" dateTime={post.date}>
                    {post.date}
                  </time>
                  <h3 className="note-row-title">{post.title[locale]}</h3>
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
          </div>
        </section>
      )}

      {/* Contests & Contact */}
      <section id="about" className="content-section compact-section">
        <div className="container">
          <div className="about-grid">
            <div className="honors-ledger">
              <div className="mini-section-head">
                <h2 className="mini-section-title">{UI_COPY.sections.honorsHeading[locale]}</h2>
              </div>
              <ul className="honors-list">
                {HONORS.map((item) => (
                  <li key={`${item.year}-${item.title.en}`} className="honor-item">
                    <span className="honor-year tabular">{item.year}</span>
                    <span className="honor-name">{item.title[locale]}</span>
                    <span className="honor-rank">{item.result[locale]}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="correspondence-box">
              <div className="mini-section-head" style={{ marginBottom: '0.9rem' }}>
                <h2 className="mini-section-title">{UI_COPY.sections.contactHeading[locale]}</h2>
              </div>
              <div className="surface-panel contact-minimal">
                <span className="email-address">{PROFILE.email}</span>
                <div className="contact-email-group">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => handleCopy(PROFILE.email, 'email')}
                  >
                    {copiedField === 'email' ? (
                      <Check size={14} strokeWidth={1.8} />
                    ) : (
                      <Copy size={14} strokeWidth={1.7} />
                    )}
                    <span>
                      {copiedField === 'email'
                        ? UI_COPY.sections.copied[locale]
                        : UI_COPY.sections.copyEmail[locale]}
                    </span>
                  </button>
                  <a href={`mailto:${PROFILE.email}`} className="icon-btn">
                    <Send size={13} strokeWidth={1.7} />
                    <span>{UI_COPY.sections.sendEmail[locale]}</span>
                  </a>
                  <a
                    href={PROFILE.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="icon-btn"
                  >
                    <Github size={14} strokeWidth={1.7} />
                    <span>GitHub</span>
                  </a>
                </div>

                <div className="pgp-block">
                  <div className="pgp-meta-line">
                    <span className="pgp-title">
                      <KeyRound size={13} strokeWidth={1.7} />
                      <span>
                        {UI_COPY.sections.pgpLabel[locale]} · {PROFILE.pgp.algorithm}
                      </span>
                    </span>
                  </div>
                  <code className="pgp-fingerprint tabular">{PROFILE.pgp.fingerprint}</code>
                  <div className="contact-email-group">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => handleCopy(PROFILE.pgp.fingerprint, 'pgp')}
                    >
                      {copiedField === 'pgp' ? (
                        <Check size={14} strokeWidth={1.8} />
                      ) : (
                        <Copy size={14} strokeWidth={1.7} />
                      )}
                      <span>
                        {copiedField === 'pgp'
                          ? UI_COPY.sections.copied[locale]
                          : UI_COPY.sections.copyFingerprint[locale]}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      title={PROFILE.pgp.importCommand}
                      onClick={() => handleCopy(PROFILE.pgp.importCommand, 'gpgCmd')}
                    >
                      {copiedField === 'gpgCmd' ? (
                        <Check size={14} strokeWidth={1.8} />
                      ) : (
                        <Terminal size={14} strokeWidth={1.7} />
                      )}
                      <span>
                        {copiedField === 'gpgCmd'
                          ? UI_COPY.sections.copied[locale]
                          : UI_COPY.sections.copyImport[locale]}
                      </span>
                    </button>
                    <a
                      href={PROFILE.pgp.keyPath}
                      download="sakura-madoromi-pgp.asc"
                      className="icon-btn"
                    >
                      <Download size={14} strokeWidth={1.7} />
                      <span>{UI_COPY.sections.downloadKey[locale]}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
