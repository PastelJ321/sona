import { useEffect, useState } from 'react';
import { SiteFooter } from './components/SiteFooter';
import { SiteNavigation } from './components/SiteNavigation';
import { WaveTransition } from './components/WaveTransition';
import { getProjectBySlug } from './data/projects';
import { useViewportProfile } from './hooks/useViewportProfile';
import { useRouter } from './lib/router';
import { AboutPage } from './pages/AboutPage';
import { ArchivePage } from './pages/ArchivePage';
import { HomePage, type HeaderSurfaceTone, type HomeChapterId } from './pages/HomePage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';

export function App() {
  const viewport = useViewportProfile();
  const { route, navigate, isTransitioning, transitionMood, sharedSlug } = useRouter();
  const [homeHeaderTone, setHomeHeaderTone] = useState<HeaderSurfaceTone>('daylight');
  const [activeHomeChapter, setActiveHomeChapter] = useState<HomeChapterId>('hero');

  useEffect(() => {
    if (route.view === 'home') {
      document.title = 'SONA — 양일고등학교 코딩동아리';
    } else if (route.view === 'archive') {
      document.title = '프로젝트 기록 — SONA';
    } else if (route.view === 'about') {
      document.title = '소개 — SONA';
    } else if (route.view === 'project') {
      const p = getProjectBySlug(route.slug);
      document.title = p ? `${p.title} — SONA` : '작품 — SONA';
    }
  }, [route]);

  const isMaterialStudy =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('studio') === 'material';

  const headerTone: HeaderSurfaceTone =
    route.view === 'home'
      ? homeHeaderTone
      : route.view === 'project' && route.slug === 'seojun-arcade'
        ? 'nocturnal'
        : 'mineral';

  return (
    <div
      className={`app-shell app-shell--${viewport.deviceClass} ${
        isTransitioning ? 'is-transitioning' : ''
      }`}
    >
      <a href="#main-content" className="skip-link">
        본문으로 바로가기
      </a>

      {!isMaterialStudy && (
        <SiteNavigation
          route={route}
          viewport={viewport}
          headerTone={headerTone}
          activeHomeChapter={activeHomeChapter}
          onNavigate={navigate}
        />
      )}

      <main id="main-content" className="app-main" tabIndex={-1}>
        {route.view === 'home' && (
          <HomePage
            viewport={viewport}
            sharedSlug={sharedSlug}
            onNavigate={navigate}
            onHeaderToneChange={setHomeHeaderTone}
            onActiveChapterChange={setActiveHomeChapter}
          />
        )}
        {route.view === 'project' && (
          <ProjectDetailPage
            slug={route.slug}
            sharedSlug={sharedSlug}
            onNavigate={navigate}
          />
        )}
        {route.view === 'archive' && (
          <ArchivePage sharedSlug={sharedSlug} onNavigate={navigate} />
        )}
        {route.view === 'about' && <AboutPage onNavigate={navigate} />}
      </main>

      {!isMaterialStudy && <SiteFooter onNavigate={navigate} />}

      <WaveTransition visible={isTransitioning} mood={transitionMood} />
    </div>
  );
}

export default App;
