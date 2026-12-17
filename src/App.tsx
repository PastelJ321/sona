import { lazy, Suspense, useEffect, useState } from 'react';
import { SiteFooter } from './components/SiteFooter';
import { SiteNavigation, type HeaderSurfaceTone, type HomeActId } from './components/SiteNavigation';
import { WaveTransition } from './components/WaveTransition';
import { getProjectBySlug } from './data/projects/registry';
import { useViewportProfile } from './hooks/useViewportProfile';
import { useRouter } from './lib/router';
import { ArchivePage } from './pages/ArchivePage';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage })),
);

export function App() {
  const viewport = useViewportProfile();
  const { route, search, navigate, replaceSearch, isTransitioning, transitionTheme, sharedSlug } =
    useRouter();
  const [homeHeaderTone, setHomeHeaderTone] = useState<HeaderSurfaceTone>('glass-fluid');
  const [activeHomeAct, setActiveHomeAct] = useState<HomeActId>('current');

  useEffect(() => {
    if (route.view === 'home') {
      document.title = 'SONA — 양일고등학교 코딩동아리';
    } else if (route.view === 'archive') {
      document.title = '작품 기록 — SONA';
    } else if (route.view === 'about') {
      document.title = '동아리 소개 — SONA';
    } else if (route.view === 'project') {
      const p = getProjectBySlug(route.slug);
      document.title = p ? `${p.title} — SONA` : '작품을 찾을 수 없음 — SONA';
    } else {
      document.title = '페이지를 찾을 수 없음 — SONA';
    }
  }, [route]);

  const headerTone: HeaderSurfaceTone = route.view === 'home' ? homeHeaderTone : 'glass-paper';

  return (
    <div
      data-input={
        viewport.input.fine && viewport.input.touch ? 'hybrid' : viewport.input.coarse ? 'touch' : 'fine'
      }
      data-reduced={viewport.prefersReducedMotion}
      className={`app-shell app-shell--${viewport.deviceClass} ${
        isTransitioning ? 'is-transitioning' : ''
      }`}
    >
      <a href="#main-content" className="skip-link">
        본문으로 바로가기
      </a>

      <SiteNavigation
        route={route}
        viewport={viewport}
        headerTone={headerTone}
        activeHomeAct={activeHomeAct}
        onNavigate={navigate}
      />

      <main id="main-content" className="app-main" tabIndex={-1}>
        <Suspense
          fallback={
            <div className="route-loading" role="status">
              불러오는 중…
            </div>
          }
        >
          {route.view === 'home' && (
            <HomePage
              viewport={viewport}
              sharedSlug={sharedSlug}
              searchQueryString={search}
              onNavigate={navigate}
              onHeaderToneChange={setHomeHeaderTone}
              onActiveActChange={setActiveHomeAct}
            />
          )}
          {route.view === 'project' && (
            <ProjectDetailPage
              slug={route.slug}
              sharedSlug={sharedSlug}
              searchQueryString={search}
              onNavigate={navigate}
            />
          )}
          {route.view === 'archive' && (
            <ArchivePage
              sharedSlug={sharedSlug}
              searchQueryString={search}
              onSyncSearchParams={replaceSearch}
              onNavigate={navigate}
            />
          )}
          {route.view === 'about' && <AboutPage onNavigate={navigate} />}
          {route.view === 'not-found' && (
            <section className="not-found-paper">
              <div className="container not-found-paper__inner">
                <div className="not-found-card">
                  <span className="mono not-found-card__code">404 · PAGE NOT FOUND</span>
                  <h1>열어보려던 전시 경로를 찾을 수 없습니다.</h1>
                  <p>
                    요청하신 주소(<code>{route.path}</code>)는 존재하지 않습니다. 전시실 홈이나 전체 작품
                    기록으로 이동해 주세요.
                  </p>
                  <div className="not-found-card__actions">
                    <button type="button" className="btn btn--paper-ink" onClick={() => navigate('/')}>
                      <span>전시실 홈으로</span>
                      <span aria-hidden="true">→</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn--paper-outline"
                      onClick={() => navigate('/archive')}
                    >
                      <span>전체 작품 기록</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </Suspense>
      </main>

      <SiteFooter onNavigate={navigate} />

      <WaveTransition visible={isTransitioning} theme={transitionTheme} />
    </div>
  );
}

export default App;
