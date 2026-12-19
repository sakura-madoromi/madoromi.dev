import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Pause, Play, Sun, Languages } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { PROFILE, UI_COPY } from '../data/profile';

export function Navbar() {
  const { locale, toggleLocale, theme, toggleTheme, skyPaused, toggleSkyPaused } = useSite();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (hash: string) => {
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      window.setTimeout(() => {
        const target = document.getElementById(hash.replace('#', ''));
        target?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      const target = document.getElementById(hash.replace('#', ''));
      target?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const isNotes = location.pathname.startsWith('/notes');
  const isProjects = location.pathname.startsWith('/projects');
  const isHome = location.pathname === '/';

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" aria-label={PROFILE.domain}>
            <svg className="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <ellipse
                cx="16"
                cy="16"
                rx="13.5"
                ry="5"
                transform="rotate(-24 16 16)"
                stroke="currentColor"
                strokeOpacity="0.55"
                strokeWidth="1.4"
              />
              <circle cx="16" cy="16" r="6" stroke="var(--accent-sakura)" strokeWidth="1.5" />
              <path
                d="M17.8 10.6a6 6 0 0 1 2.2 9.4 5 5 0 0 0-2.2-9.4Z"
                fill="var(--accent-sakura)"
                fillOpacity="0.5"
              />
              <circle cx="5.8" cy="20.6" r="1.7" fill="var(--accent-sakura)" />
            </svg>
            <span>{PROFILE.domain}</span>
          </Link>

          <nav className="nav-links" aria-label="Main navigation">
            <Link to="/" className="nav-item" data-active={isHome && !location.hash}>
              {UI_COPY.nav.home[locale]}
            </Link>
            <Link to="/projects" className="nav-item" data-active={isProjects}>
              {UI_COPY.nav.projects[locale]}
            </Link>
            <Link to="/notes" className="nav-item" data-active={isNotes}>
              {UI_COPY.nav.notes[locale]}
            </Link>
            <button
              type="button"
              className="nav-item"
              onClick={() => handleSectionLink('#about')}
            >
              {UI_COPY.nav.about[locale]}
            </button>
          </nav>

          <div className="header-controls">
            <button
              type="button"
              className="icon-btn"
              onClick={toggleLocale}
              title={UI_COPY.controls.switchLang[locale]}
              aria-label={UI_COPY.controls.switchLang[locale]}
            >
              <Languages size={14} strokeWidth={1.7} />
              <span>{locale === 'zh' ? 'EN' : '中'}</span>
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={
                theme === 'dark'
                  ? UI_COPY.controls.switchThemeToLight[locale]
                  : UI_COPY.controls.switchThemeToDark[locale]
              }
              aria-label={
                theme === 'dark'
                  ? UI_COPY.controls.switchThemeToLight[locale]
                  : UI_COPY.controls.switchThemeToDark[locale]
              }
            >
              {theme === 'dark' ? (
                <Sun size={15} strokeWidth={1.7} />
              ) : (
                <Moon size={15} strokeWidth={1.7} />
              )}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleSkyPaused}
              aria-pressed={skyPaused}
              title={
                skyPaused ? UI_COPY.controls.playSky[locale] : UI_COPY.controls.pauseSky[locale]
              }
              aria-label={
                skyPaused ? UI_COPY.controls.playSky[locale] : UI_COPY.controls.pauseSky[locale]
              }
            >
              {skyPaused ? (
                <Play size={14} strokeWidth={1.7} />
              ) : (
                <Pause size={14} strokeWidth={1.7} />
              )}
            </button>
          </div>
        </div>
      </header>

      <nav className="mobile-nav-row" aria-label="Mobile navigation">
        <Link to="/" className="nav-item" data-active={isHome}>
          {UI_COPY.nav.home[locale]}
        </Link>
        <Link to="/projects" className="nav-item" data-active={isProjects}>
          {UI_COPY.nav.projects[locale]}
        </Link>
        <Link to="/notes" className="nav-item" data-active={isNotes}>
          {UI_COPY.nav.notes[locale]}
        </Link>
        <button type="button" className="nav-item" onClick={() => handleSectionLink('#about')}>
          {UI_COPY.nav.about[locale]}
        </button>
      </nav>
    </>
  );
}
