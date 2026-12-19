import { Rss } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { PROFILE } from '../data/profile';

export function Footer() {
  const { locale } = useSite();
  const licenseHref = locale === 'zh' ? PROFILE.license.urlZh : PROFILE.license.url;

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-left">
          <span className="mono">
            © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.domain}
          </span>
          <a
            href={licenseHref}
            target="_blank"
            rel="license noopener noreferrer"
            className="footer-meta-link"
          >
            {PROFILE.license.code}
          </a>
          <a href="/rss.xml" className="footer-meta-link" aria-label="RSS Feed">
            <Rss size={12} strokeWidth={1.8} />
            <span>RSS</span>
          </a>
        </div>
        <span className="footer-quote">“{PROFILE.epigraph}”</span>
      </div>
    </footer>
  );
}
