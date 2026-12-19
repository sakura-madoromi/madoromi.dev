import { StrictMode, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { Route, Routes, StaticRouter } from 'react-router-dom';
import { SiteProvider } from './context/SiteContext';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { DEFAULT_ORBIT_DEBUG } from './components/orbitDebugTypes';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { NotesPage } from './pages/NotesPage';
import { NoteDetailPage } from './pages/NoteDetailPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PROFILE } from './data/profile';
import { getAllPosts } from './lib/posts';

export interface PrerenderRoute {
  path: string;
  title: string;
  description: string;
  ogType: 'website' | 'article';
  includeMarkdownCss?: boolean;
}

export function getPrerenderRoutes(): PrerenderRoute[] {
  const routes: PrerenderRoute[] = [
    {
      path: '/',
      title: `${PROFILE.name} — ${PROFILE.domain}`,
      description: 'Sakura Madoromi 的个人主页与随笔：Rust、Linux 与本地 AI。Face the Fear, Build the Future.',
      ogType: 'website',
    },
    {
      path: '/projects',
      title: `项目 · ${PROFILE.name}`,
      description: 'Sakura Madoromi 的精选开源项目：Otoha 音羽输入法、mechrevo-perfd、LightGate (esp32-lightgate)。',
      ogType: 'website',
    },
    {
      path: '/notes',
      title: `随笔 · ${PROFILE.name}`,
      description: 'Sakura Madoromi 的工程记录与随笔。',
      ogType: 'website',
    },
  ];

  for (const post of getAllPosts()) {
    routes.push({
      path: `/notes/${post.slug}`,
      title: `${post.title.zh} · ${PROFILE.name}`,
      description: post.summary.zh || post.summary.en || post.title.zh,
      ogType: 'article',
      includeMarkdownCss: true,
    });
  }

  return routes;
}

export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <SiteProvider>
        <StaticRouter location={url}>
          <StarfieldCanvas paused={false} orbitDebug={DEFAULT_ORBIT_DEBUG} />
          <div className="app-shell">
            <Navbar />
            <Suspense fallback={<main className="page-main" aria-busy="true" />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/notes/:slug" element={<NoteDetailPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            <Footer />
          </div>
        </StaticRouter>
      </SiteProvider>
    </StrictMode>
  );
}
