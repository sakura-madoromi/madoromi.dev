import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { UI_COPY } from '../data/profile';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function NotFoundPage() {
  const { locale } = useSite();
  useDocumentTitle('404 · madoromi.dev');

  return (
    <main className="page-main">
      <section className="not-found-section">
        <div className="container not-found-inner">
          <span className="not-found-code mono tabular">404</span>
          <h1 className="not-found-title">{UI_COPY.notFound.title[locale]}</h1>
          <p className="not-found-desc">{UI_COPY.notFound.desc[locale]}</p>
          <Link to="/" className="btn-secondary">
            <ArrowLeft size={15} strokeWidth={1.7} />
            <span>{UI_COPY.notFound.backHome[locale]}</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
