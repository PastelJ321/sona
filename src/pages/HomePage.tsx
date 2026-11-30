import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveIndex } from '../components/ArchiveIndex';
import { ResonantFieldSignature } from '../components/ResonantFieldSignature';
import { SonaWaveCanvas } from '../components/SonaWaveCanvas';
import { PROJECTS } from '../data/projects';
import type { ViewportProfile } from '../hooks/useViewportProfile';
import { useMagneticSignal, useSectionScrollVar } from '../motion/SignalMotion';
import type { ResonantWaveStudio, ScrollChapters } from '../studio/ResonantWaveStudio';

export type HomeChapterId = 'hero' | 'arcade' | 'asterism' | 'archive';
export type HeaderSurfaceTone = 'luminous' | 'chromatic' | 'ivory';

interface HomePageProps {
  viewport: ViewportProfile;
  onNavigate: (to: string, options?: { hash?: string }) => void;
  onHeaderToneChange?: (tone: HeaderSurfaceTone) => void;
  onActiveChapterChange?: (chapter: HomeChapterId) => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothRange(v: number, edge0: number, edge1: number): number {
  const t = clamp01((v - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function HomePage({
  viewport,
  onNavigate,
  onHeaderToneChange,
  onActiveChapterChange,
}: HomePageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioRef = useRef<ResonantWaveStudio | null>(null);
  const chaptersWrapRef = useRef<HTMLDivElement | null>(null);
  const heroSecRef = useRef<HTMLElement | null>(null);
  const heroTitleRef = useRef<HTMLHeadingElement | null>(null);
  const interludeRef = useSectionScrollVar<HTMLElement>('--bridge-p');
  const arcadeSecRef = useRef<HTMLElement | null>(null);
  const asterismSecRef = useRef<HTMLElement | null>(null);
  const archiveWrapRef = useRef<HTMLDivElement | null>(null);

  const arcadeCtaRef = useMagneticSignal<HTMLAnchorElement>(6);
  const asterismCtaRef = useMagneticSignal<HTMLAnchorElement>(6);

  const [arcadeShot, setArcadeShot] = useState(0);
  const [asterismShot, setAsterismShot] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  // Clean drag-vs-click & touch-scroll arbitration (never hijacks vertical page scroll!)
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    engagedHorizontal: boolean;
    movedDist: number;
  }>({
    active: false,
    pointerId: -1,
    pointerType: 'mouse',
    startX: 0,
    startY: 0,
    engagedHorizontal: false,
    movedDist: 0,
  });

  const arcadeProject = PROJECTS[0];
  const asterismProject = PROJECTS[1];

  const handleSelectArcadeShot = useCallback(
    (idx: number) => {
      const safeIdx = ((idx % arcadeProject.screenshots.length) + arcadeProject.screenshots.length) %
        arcadeProject.screenshots.length;
      setArcadeShot(safeIdx);
      const shot = arcadeProject.screenshots[safeIdx];
      if (shot) studioRef.current?.setArcadeScreen(shot.src, safeIdx);
    },
    [arcadeProject.screenshots],
  );

  const handleSelectAsterismShot = useCallback(
    (idx: number) => {
      const safeIdx =
        ((idx % asterismProject.screenshots.length) + asterismProject.screenshots.length) %
        asterismProject.screenshots.length;
      setAsterismShot(safeIdx);
      const shot = asterismProject.screenshots[safeIdx];
      if (shot) studioRef.current?.setAsterismScreen(shot.src);
    },
    [asterismProject.screenshots],
  );

  const handleStepAsterism = useCallback(
    (delta: -1 | 1) => {
      setAsterismShot((prev) => {
        const len = asterismProject.screenshots.length;
        const next = ((prev + delta) % len + len) % len;
        const shot = asterismProject.screenshots[next];
        if (shot) studioRef.current?.setAsterismScreen(shot.src);
        return next;
      });
    },
    [asterismProject.screenshots],
  );

  const computeScrollChapters = useCallback((): {
    chapters: ScrollChapters;
    activeChapter: HomeChapterId;
    headerTone: HeaderSurfaceTone;
  } => {
    const vh = Math.max(1, window.innerHeight);
    const heroRect = heroSecRef.current?.getBoundingClientRect();
    const interludeRect = interludeRef.current?.getBoundingClientRect();
    const arcadeRect = arcadeSecRef.current?.getBoundingClientRect();
    const asterismRect = asterismSecRef.current?.getBoundingClientRect();
    const archiveRect = archiveWrapRef.current?.getBoundingClientRect();

    const heroExit = heroRect ? smoothRange(-heroRect.top / vh, 0.08, 0.78) : 0;

    let interludeFocus = 0;
    if (interludeRect) {
      const centerDist =
        Math.abs(interludeRect.top + interludeRect.height * 0.5 - vh * 0.5) / vh;
      interludeFocus = 1 - smoothRange(centerDist, 0.16, 0.62);
    }

    let asterismFocus = 0;
    let asterismMood = 0;
    if (asterismRect) {
      const centerDist = Math.abs(asterismRect.top + asterismRect.height * 0.5 - vh * 0.5) / vh;
      asterismFocus = 1 - smoothRange(centerDist, 0.14, 0.56);
      asterismMood = smoothRange(1 - asterismRect.top / vh, 0.16, 0.46);
    }

    let arcadeFocus = 0;
    let arcadeMood = 0;
    if (arcadeRect) {
      const centerDist = Math.abs(arcadeRect.top + arcadeRect.height * 0.5 - vh * 0.5) / vh;
      const rawArcade = 1 - smoothRange(centerDist, 0.12, 0.48);
      arcadeFocus = rawArcade * (1 - smoothRange(asterismMood, 0.05, 0.38));
      const enterArcade = smoothRange(1 - arcadeRect.top / vh, 0.12, 0.52);
      arcadeMood = enterArcade * (1 - smoothRange(asterismMood, 0.05, 0.45));
    }

    const inArchive = Boolean(archiveRect && archiveRect.top < vh * 0.35);

    let activeChapter: HomeChapterId = 'hero';
    if (inArchive) activeChapter = 'archive';
    else if (asterismFocus > 0.35 || asterismMood > 0.4) activeChapter = 'asterism';
    else if (arcadeFocus > 0.32 || arcadeMood > 0.45) activeChapter = 'arcade';

    let headerTone: HeaderSurfaceTone = 'luminous';
    if (inArchive || asterismMood > 0.22) headerTone = 'ivory';
    else if (arcadeMood > 0.28) headerTone = 'chromatic';

    // Interaction H — Spatial Typography scroll coupling on Hero display title only
    if (heroTitleRef.current) {
      heroTitleRef.current.style.setProperty('--hero-scroll', heroExit.toFixed(4));
    }

    return {
      chapters: { heroExit, interludeFocus, arcadeFocus, asterismFocus, arcadeMood, asterismMood },
      activeChapter,
      headerTone,
    };
  }, [interludeRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = chaptersWrapRef.current;
    if (!canvas || !wrap) return;

    let cancelled = false;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let onVisibility: (() => void) | null = null;
    let rafScroll = 0;

    const syncScroll = () => {
      cancelAnimationFrame(rafScroll);
      rafScroll = requestAnimationFrame(() => {
        const { chapters, activeChapter, headerTone } = computeScrollChapters();
        studioRef.current?.setScrollChapters(chapters);
        onHeaderToneChange?.(headerTone);
        onActiveChapterChange?.(activeChapter);
      });
    };

    let bootTimer = 0;
    bootTimer = window.setTimeout(() => {
      if (cancelled) return;
      void import('../studio/ResonantWaveStudio')
        .then(({ ResonantWaveStudio }) => {
          if (cancelled) return;
          const studio = new ResonantWaveStudio({
            canvas,
            deviceClass: viewport.deviceClass,
            prefersReducedMotion: viewport.prefersReducedMotion,
            onWebGLFailed: () => setWebglFailed(true),
            onArcadeSelect: (idx) => handleSelectArcadeShot(idx),
            onAsterismStep: (delta) => handleStepAsterism(delta),
          });
          studioRef.current = studio;
          syncScroll();

          ro = new ResizeObserver(() => {
            studio.resize();
            syncScroll();
          });
          ro.observe(canvas);

          io = new IntersectionObserver(
            (entries) => {
              studio.setVisible(Boolean(entries[0]?.isIntersecting) && !document.hidden);
            },
            { threshold: 0.01 },
          );
          io.observe(wrap);

          onVisibility = () => studio.setVisible(!document.hidden);
          document.addEventListener('visibilitychange', onVisibility);
        })
        .catch(() => {
          if (!cancelled) setWebglFailed(true);
        });
    }, 32);

    window.addEventListener('scroll', syncScroll, { passive: true });
    window.addEventListener('resize', syncScroll, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      const nx = e.clientX / Math.max(1, window.innerWidth);
      const ny = e.clientY / Math.max(1, window.innerHeight);

      if (e.pointerType === 'mouse') {
        const dragging = dragStateRef.current.active && dragStateRef.current.pointerType === 'mouse';
        if (dragging) {
          dragStateRef.current.movedDist = Math.hypot(
            e.clientX - dragStateRef.current.startX,
            e.clientY - dragStateRef.current.startY,
          );
        }
        studioRef.current?.setPointer(nx, ny, dragging);

        // Subtle bounded spatial typography parallax on monumental Hero wordmark only
        if (heroTitleRef.current && !viewport.prefersReducedMotion) {
          const px = ((nx - 0.5) * 14).toFixed(2);
          const py = ((ny - 0.5) * 8).toFixed(2);
          heroTitleRef.current.style.setProperty('--hero-px', `${px}px`);
          heroTitleRef.current.style.setProperty('--hero-py', `${py}px`);
        }
      } else if (dragStateRef.current.active && e.pointerId === dragStateRef.current.pointerId) {
        // Touch drag arbitration: only engage horizontal water-wake / folio-fan if clearly horizontal!
        const dx = e.clientX - dragStateRef.current.startX;
        const dy = e.clientY - dragStateRef.current.startY;
        dragStateRef.current.movedDist = Math.hypot(dx, dy);
        if (!dragStateRef.current.engagedHorizontal && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          dragStateRef.current.engagedHorizontal = true;
        }
        if (dragStateRef.current.engagedHorizontal) {
          studioRef.current?.setPointer(nx, ny, true);
        }
      }
    };

    const onPointerLeave = () => {
      studioRef.current?.clearPointer();
      if (heroTitleRef.current) {
        heroTitleRef.current.style.setProperty('--hero-px', '0px');
        heroTitleRef.current.style.setProperty('--hero-py', '0px');
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      cancelAnimationFrame(rafScroll);
      ro?.disconnect();
      io?.disconnect();
      if (onVisibility) document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      studioRef.current?.dispose();
      studioRef.current = null;
      onHeaderToneChange?.('ivory');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    computeScrollChapters,
    handleSelectArcadeShot,
    handleStepAsterism,
    onHeaderToneChange,
    onActiveChapterChange,
  ]);

  useEffect(() => {
    studioRef.current?.updateEnvironment({
      deviceClass: viewport.deviceClass,
      prefersReducedMotion: viewport.prefersReducedMotion,
    });
  }, [viewport.deviceClass, viewport.prefersReducedMotion]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: viewport.prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('a, button')) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      engagedHorizontal: false,
      movedDist: 0,
    };
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    drag.active = false;

    if (e.target instanceof Element && e.target.closest('a, button')) {
      studioRef.current?.endDrag();
      return;
    }

    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (totalDist > 12) {
      // Completed a fluid wake or folio-fan drag — do not fire click splash
      studioRef.current?.endDrag();
      return;
    }

    studioRef.current?.endDrag();
    studioRef.current?.setPointer(
      e.clientX / Math.max(1, window.innerWidth),
      e.clientY / Math.max(1, window.innerHeight),
      false,
    );
    studioRef.current?.handleClick(e.clientX, e.clientY);
  };

  const handleStagePointerCancel = () => {
    dragStateRef.current.active = false;
    studioRef.current?.endDrag();
  };

  return (
    <div className="home-monograph">
      {/* Full-Viewport Scroll-Choreographed Resonant Light 2.0 Wavefield & Planar Reflection Studio */}
      <div
        ref={chaptersWrapRef}
        className={`studio-chapters ${webglFailed ? 'is-fallback' : ''}`}
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerCancel}
      >
        {!webglFailed ? (
          <div className="studio-canvas-pin" aria-hidden="true">
            <canvas ref={canvasRef} className="studio-canvas" />
          </div>
        ) : (
          <div className="studio-canvas-pin studio-canvas-pin--fallback" aria-hidden="true">
            <SonaWaveCanvas variant="fallback" />
          </div>
        )}

        {/* MOVEMENT 01 — HERO: THE RESONANT PHASE PAVILION */}
        <section
          ref={heroSecRef}
          className="chapter chapter--hero"
          aria-labelledby="sona-hero-title"
        >
          <div className="container chapter-hero__layout">
            <div className="chapter-hero__top-meta mono">
              <span>양일고등학교 코딩동아리</span>
              <span className="chapter-hero__top-mid">SONA · 2026</span>
              <span>02 WORKS</span>
            </div>

            <div className="chapter-hero__bottom">
              <div className="chapter-hero__wordmark-col">
                <h1 ref={heroTitleRef} id="sona-hero-title" className="hero-display">
                  SONA
                </h1>
              </div>

              <div className="chapter-hero__editorial-col">
                <p className="hero-statement">
                  우리가 만든 게임과 프로그램.
                </p>

                <div className="hero-quick-links">
                  <button
                    type="button"
                    className="hero-index-link"
                    onClick={() => scrollToSection('work-seojun-arcade')}
                  >
                    <span className="mono">01</span>
                    <span className="hero-index-link__name">{arcadeProject.title}</span>
                    <span className="hero-index-link__meta mono">{arcadeProject.creator} ↓</span>
                  </button>
                  <button
                    type="button"
                    className="hero-index-link"
                    onClick={() => scrollToSection('work-asterism-write')}
                  >
                    <span className="mono">02</span>
                    <span className="hero-index-link__name">{asterismProject.title}</span>
                    <span className="hero-index-link__meta mono">{asterismProject.creator} ↓</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MOVEMENT 02 — RESONANT FIELD PROPAGATION BRIDGE */}
        <section
          ref={interludeRef}
          className="chapter-bridge"
          aria-label="작품 전시 도입"
        >
          <div className="container chapter-bridge__inner">
            <div className="chapter-bridge__signature">
              <ResonantFieldSignature variant="bridge" />
            </div>

            <div className="chapter-bridge__copy">
              <span className="mono chapter-bridge__code">WORKS · 01 — 02</span>
              <p className="chapter-bridge__statement">우리가 만든 것들.</p>
            </div>
          </div>
        </section>

        {/* MOVEMENT 03 — SEOJUN ARCADE (CHROMATIC PULSE, Creator: 염서준) */}
        <section
          ref={arcadeSecRef}
          id="work-seojun-arcade"
          className="chapter chapter--exhibition chapter--arcade"
          aria-labelledby="arcade-heading"
        >
          <div className="container chapter-exhibition__grid chapter-exhibition__grid--left">
            <div className="editorial-stage editorial-stage--arcade">
              <div className="editorial-stage__top mono">
                <span className="editorial-stage__num">01</span>
                <span className="editorial-stage__rule" aria-hidden="true" />
                <span>{arcadeProject.creator} · {arcadeProject.authorshipLabel}</span>
              </div>

              <h2 id="arcade-heading" className="editorial-stage__title editorial-stage__title--arcade">
                <span>서준이네</span>
                <span>오락실</span>
              </h2>

              <p className="editorial-stage__lead">
                염서준이 만든 웹게임 모음.
              </p>
              <p className="editorial-stage__body">
                탭 클리커 〈키 키우기〉와 학교생활 시뮬레이션 〈나는 이번생은
                양일고다!〉를 설치 없이 브라우저에서 바로 할 수 있습니다.
              </p>

              {webglFailed && (
                <figure className="exhibition-fallback-shot">
                  <img
                    src={arcadeProject.screenshots[arcadeShot]?.src}
                    alt={arcadeProject.screenshots[arcadeShot]?.alt}
                  />
                </figure>
              )}

              <div
                className="signal-tabs signal-tabs--arcade"
                role="tablist"
                aria-label="서준이네 오락실 화면 선택"
              >
                {arcadeProject.screenshots.map((shot, idx) => (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={arcadeShot === idx}
                    className={`signal-tab ${arcadeShot === idx ? 'is-active' : ''}`}
                    onClick={() => handleSelectArcadeShot(idx)}
                  >
                    <span className="mono signal-tab__idx">0{idx + 1}</span>
                    <span>{shot.label}</span>
                  </button>
                ))}
              </div>

              <div className="ruled-sublinks">
                {arcadeProject.subItems?.map((game) => (
                  <a
                    key={game.title}
                    href={game.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ruled-sublink"
                  >
                    <span className="ruled-sublink__title">{game.title}</span>
                    <span className="ruled-sublink__meta mono">{game.genre} ↗</span>
                  </a>
                ))}
              </div>

              <div className="editorial-stage__actions">
                <a
                  ref={arcadeCtaRef}
                  href={arcadeProject.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--arcade-primary magnetic-target"
                >
                  <span>사이트 열기</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <button
                  type="button"
                  className="editorial-text-link editorial-text-link--light"
                  onClick={() => onNavigate(`/works/${arcadeProject.slug}`)}
                >
                  <span>자세히 보기</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* MOVEMENT 04 — ASTERISM WRITE (QUIET DAYLIGHT, Creator: 안성주) */}
        <section
          ref={asterismSecRef}
          id="work-asterism-write"
          className="chapter chapter--exhibition chapter--asterism"
          aria-labelledby="asterism-heading"
        >
          <div className="container chapter-exhibition__grid chapter-exhibition__grid--right">
            <div className="editorial-stage editorial-stage--asterism">
              <div className="editorial-stage__top mono">
                <span className="editorial-stage__num">02</span>
                <span className="editorial-stage__rule" aria-hidden="true" />
                <span>{asterismProject.creator} · 1.0.0-rc.1</span>
              </div>

              <div className="asterism-atelier-wordmark">
                <h2 id="asterism-heading" className="sr-only">
                  {asterismProject.title}
                </h2>
                <img
                  src={asterismProject.artwork.wordmarkSrc}
                  alt={asterismProject.artwork.wordmarkAlt}
                  width={290}
                  height={96}
                />
              </div>

              <p className="editorial-stage__lead editorial-stage__lead--dark">
                문서 작성과 PDF 작업을 위한 편집기.
              </p>
              <p className="editorial-stage__body editorial-stage__body--dark">
                안성주가 개발 중인 편집기로, 보고서·표·수식 작성과 PDF 필기를
                지원합니다. 웹에서 로그인 없이 바로 열 수 있고, 데스크톱 버전은
                준비 중입니다.
              </p>

              {webglFailed && (
                <figure className="exhibition-fallback-shot">
                  <img
                    src={asterismProject.screenshots[asterismShot]?.src}
                    alt={asterismProject.screenshots[asterismShot]?.alt}
                  />
                </figure>
              )}

              <div
                className="signal-tabs signal-tabs--asterism"
                role="tablist"
                aria-label="Asterism Write 화면 선택"
              >
                {asterismProject.screenshots.map((shot, idx) => (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={asterismShot === idx}
                    className={`signal-tab ${asterismShot === idx ? 'is-active' : ''}`}
                    onClick={() => handleSelectAsterismShot(idx)}
                  >
                    <span className="mono signal-tab__idx">0{idx + 1}</span>
                    <span>{shot.label}</span>
                  </button>
                ))}
              </div>

              {asterismProject.formatIcons && (
                <div className="atelier-format-rail" aria-label="지원 문서 형식">
                  {asterismProject.formatIcons.map((fmt) => (
                    <div key={fmt.code} className="atelier-format-item">
                      <img src={fmt.src} alt="" width={22} height={22} loading="lazy" />
                      <span className="mono">{fmt.code}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="editorial-stage__actions">
                <a
                  ref={asterismCtaRef}
                  href={asterismProject.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--asterism-primary magnetic-target"
                >
                  <span>공식 사이트</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <a
                  href="https://asterism.quadraj.com/app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--outline-dark"
                >
                  <span>웹에서 열기</span>
                  <span aria-hidden="true">↗</span>
                </a>
                <button
                  type="button"
                  className="editorial-text-link editorial-text-link--dark"
                  onClick={() => onNavigate(`/works/${asterismProject.slug}`)}
                >
                  <span>자세히 보기</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* MOVEMENT 05 — SOLID PORCELAIN IVORY ARCHIVE */}
      <div ref={archiveWrapRef} className="monograph-archive-surface">
        <section id="works" className="home-archive" aria-labelledby="home-archive-heading">
          <div className="container">
            <div className="home-archive__head">
              <div>
                <span className="signal-eyebrow mono">ARCHIVE · 2026</span>
                <h2 id="home-archive-heading" className="archive-display-title">
                  프로젝트 기록
                </h2>
              </div>
              <p className="home-archive__sub">
                부원들이 완성한 게임과 프로그램을 연도별로 이어서 남깁니다.
              </p>
            </div>

            <ArchiveIndex
              compact
              onOpenProject={(slug) => onNavigate(`/works/${slug}`)}
              onOpenFullArchive={() => onNavigate('/archive')}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
