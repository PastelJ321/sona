import { useEffect, useRef, useState } from 'react';
import { PROJECTS } from '../data/projects/registry';
import type { ViewportProfile } from '../hooks/useViewportProfile';
import type { NavigateOptions, RouteMatch } from '../lib/router';
import { Wordmark } from './SonaBrandMark';

export type HeaderSurfaceTone = 'glass-fluid' | 'glass-paper';

export type HomeActId = 'current' | 'transition' | 'exhibition' | 'collection' | 'collective';

interface SiteNavigationProps {
  route: RouteMatch;
  viewport: ViewportProfile;
  headerTone: HeaderSurfaceTone;
  activeHomeAct: HomeActId;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

const NAV_ITEMS = [
  { id: 'home', label: '전시실', en: 'HOME', path: '/' },
  { id: 'archive', label: '작품 기록', en: 'WORKS', path: '/archive' },
  { id: 'about', label: '소개', en: 'ABOUT', path: '/about' },
] as const;

const ACT_META: Record<HomeActId, { num: string; label: string }> = {
  current: { num: '01', label: 'CURRENT' },
  transition: { num: '02', label: 'FLUID → PAPER' },
  exhibition: { num: '03', label: 'PAPER EXHIBITION' },
  collection: { num: '04', label: 'COLLECTION' },
  collective: { num: '05', label: 'COLLECTIVE' },
};

/**
 * Optical Glassmorphism Navigation — SONA 4.0.
 *
 * Uses a floating multi-layer optical glass bar (specular top-edge bevel, inner caustic sheen,
 * context-sensitive tint adapting smoothly between the Fluid Hero and Warm Paper sections)
 * plus an expanding glass index drawer for quick jump across routes and registered works.
 */
export function SiteNavigation({
  route,
  viewport,
  headerTone,
  activeHomeAct,
  onNavigate,
}: SiteNavigationProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const el = progressBarRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      el.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [route]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        trigger.current?.focus();
      }
    };
    const outside = (e: Event) => {
      if (!(e.target as Element)?.closest?.('.site-header')) setDrawerOpen(false);
    };
    document.addEventListener('focusin', outside);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('focusin', outside);
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const isItemActive = (id: (typeof NAV_ITEMS)[number]['id']): boolean => {
    if (id === 'home') return route.view === 'home';
    if (id === 'archive') return route.view === 'archive' || route.view === 'project';
    if (id === 'about') return route.view === 'about';
    return false;
  };

  const go = (path: string, opts?: NavigateOptions) => {
    setDrawerOpen(false);
    onNavigate(path, opts);
  };

  const act = ACT_META[activeHomeAct];

  return (
    <header className={`site-header site-header--${headerTone} ${drawerOpen ? 'is-drawer-open' : ''}`}>
      <div className="container site-header__shell">
        <div className="glass-nav-bar">
          <a
            href="/"
            className="site-brand"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            aria-label="SONA 홈으로 이동"
          >
            <span className="site-brand__text">
              <strong className="site-brand__name">
                <Wordmark />
              </strong>
              <span className="site-brand__sub">양일고등학교 코딩동아리</span>
            </span>
          </a>

          {viewport.isDesktop && route.view === 'home' && (
            <div className="site-header__chapter mono" aria-live="polite">
              <span className="chapter-droplet" aria-hidden="true" />
              <span className="site-header__chapter-code">{act.num}</span>
              <span>{act.label}</span>
            </div>
          )}

          <div className="site-header__right">
            <nav className="site-nav" aria-label="주요 메뉴">
              {NAV_ITEMS.map((item) => {
                const active = isItemActive(item.id);
                return (
                  <a
                    key={item.id}
                    href={item.path}
                    className={`site-nav__link ${active ? 'is-active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      go(item.path);
                    }}
                  >
                    <span>{item.label}</span>
                    {viewport.isDesktop && <span className="site-nav__en mono">{item.en}</span>}
                  </a>
                );
              })}
            </nav>

            <button
              type="button"
              className={`glass-index-trigger mono ${drawerOpen ? 'is-open' : ''}`}
              ref={trigger}
              aria-expanded={drawerOpen}
              aria-controls="sona-glass-drawer"
              onClick={() => setDrawerOpen((v) => !v)}
            >
              <span>{drawerOpen ? '닫기' : `목록 ${String(PROJECTS.length).padStart(2, '0')}`}</span>
              <span className="glass-index-trigger__dots" aria-hidden="true">
                <i />
                <i />
              </span>
            </button>
          </div>

          <span ref={progressBarRef} className="site-header__progress" aria-hidden="true" />
        </div>

        {/* Expanding Optical Glass Sheet Drawer */}
        <div
          id="sona-glass-drawer"
          className={`glass-drawer ${drawerOpen ? 'is-open' : ''}`}
          inert={!drawerOpen}
          aria-hidden={!drawerOpen}
        >
          <div className="glass-drawer__inner">
            <div className="glass-drawer__routes">
              <span className="glass-drawer__label mono">EXHIBITION ROUTES</span>
              <div className="glass-drawer__route-list">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={drawerOpen ? 0 : -1}
                    className={`glass-drawer__route-btn ${isItemActive(item.id) ? 'is-active' : ''}`}
                    onClick={() => go(item.path)}
                  >
                    <strong>{item.label}</strong>
                    <span className="mono">{item.en} →</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-drawer__works">
              <div className="glass-drawer__works-head mono">
                <span>REGISTERED WORKS ({PROJECTS.length})</span>
                <button
                  type="button"
                  tabIndex={drawerOpen ? 0 : -1}
                  className="glass-drawer__all"
                  onClick={() => go('/archive')}
                >
                  검색·필터 열기 →
                </button>
              </div>
              <ul className="glass-drawer__work-grid">
                {PROJECTS.map((project) => (
                  <li key={project.id}>
                    <button
                      type="button"
                      tabIndex={drawerOpen ? 0 : -1}
                      className="glass-drawer__work-item"
                      onClick={() => go(`/works/${project.slug}`, { sharedSlug: project.slug })}
                    >
                      <span
                        className="glass-drawer__swatch"
                        style={{ background: project.presentation.palette.accent }}
                        aria-hidden="true"
                      />
                      <span className="glass-drawer__work-copy">
                        <strong>{project.title}</strong>
                        <small>
                          {project.creatorDisplay}
                          {project.phase === 'prototype' && ' · 미완성'}
                        </small>
                      </span>
                      <span className="mono glass-drawer__work-idx">{project.indexLabel}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
