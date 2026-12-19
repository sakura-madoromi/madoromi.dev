import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SiteProvider, useSite } from './context/SiteContext';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { DEFAULT_ORBIT_DEBUG, type OrbitDebugState } from './components/orbitDebugTypes';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';

// Lazy-load non-home routes & dev debug panel so `/` stays minimal and fast
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const NotesPage = lazy(() => import('./pages/NotesPage').then((m) => ({ default: m.NotesPage })));
const NoteDetailPage = lazy(() =>
  import('./pages/NoteDetailPage').then((m) => ({ default: m.NoteDetailPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const OrbitDebugPanel = lazy(() =>
  import('./components/OrbitDebugPanel').then((m) => ({ default: m.OrbitDebugPanel }))
);

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace('#', ''));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);
  return null;
}

function AppShell() {
  const { skyPaused } = useSite();
  const [debugOpen, setDebugOpen] = useState<boolean>(false);
  const [orbitDebug, setOrbitDebug] = useState<OrbitDebugState>(DEFAULT_ORBIT_DEBUG);

  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get('debug') === 'orbit') {
        setDebugOpen(true);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDebugOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <StarfieldCanvas paused={skyPaused} orbitDebug={orbitDebug} />
      <div className="app-shell">
        <ScrollManager />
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
      {debugOpen && (
        <Suspense fallback={null}>
          <OrbitDebugPanel
            open={debugOpen}
            state={orbitDebug}
            onChange={setOrbitDebug}
            onClose={() => setDebugOpen(false)}
            onReset={() => setOrbitDebug(DEFAULT_ORBIT_DEBUG)}
          />
        </Suspense>
      )}
    </>
  );
}

export function App() {
  return (
    <SiteProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </SiteProvider>
  );
}
