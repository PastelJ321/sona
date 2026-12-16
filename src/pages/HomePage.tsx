import { useCallback, useEffect, useRef, useState } from 'react';
import { ArchiveIndex } from '../components/ArchiveIndex';
import { ProjectLightbox } from '../components/ProjectLightbox';
import { ResonantFieldSignature } from '../components/ResonantFieldSignature';
import { SonaWaveCanvas } from '../components/SonaWaveCanvas';
import { WaveRevealImage } from '../components/WaveRevealImage';
import { PROJECTS } from '../data/projects';
import { MATERIAL_STUDY_LIGHTS, type MaterialStudyLightingId } from '../design/scenePalettes';
import type { ViewportProfile } from '../hooks/useViewportProfile';
import type { NavigateOptions } from '../lib/router';
import { useMagneticSignal, useSectionScrollVar } from '../motion/SignalMotion';
import type { ResonantWaveStudio, ScrollChapters } from '../studio/ResonantWaveStudio';

export type HomeChapterId = 'hero' | 'bridge' | 'arcade' | 'asterism' | 'archive';
export type HeaderSurfaceTone = 'daylight' | 'nocturnal' | 'mineral';

interface HomePageProps {
  viewport: ViewportProfile;
  sharedSlug: string | null;
  onNavigate: (to: string, options?: NavigateOptions) => void;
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
  sharedSlug,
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

  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isMaterialStudy = searchParams?.get('studio') === 'material';
  const studyLightId = (searchParams?.get('light') as MaterialStudyLightingId) || 'neutral';
  const studyTm = searchParams?.get('tm') === 'aces' ? 'aces' : 'agx';
  const forceFallback = searchParams?.get('fallback') === '1';
  const showPerfHud = searchParams?.get('perf') === '1';

  const [arcadeShot, setArcadeShot] = useState(0);
  const [asterismShot, setAsterismShot] = useState(0);
  const [webglFailed, setWebglFailed] = useState(forceFallback);
  const [lightboxProject, setLightboxProject] = useState<'arcade' | 'asterism' | null>(null);
  const [perfLine, setPerfLine] = useState<string | null>(null);

  useEffect(() => {
    if (!showPerfHud) return;
    const id = window.setInterval(() => {
      const s = window.__SONA_STUDIO_STATS__;
      if (s) {
        setPerfLine(
          `FPS:${s.fps.toFixed(1)} | FRAME:${s.frameMs.toFixed(1)}ms | CALLS:${s.drawCalls} | TRIS:${s.triangles} | TIER:${s.qualityTier} | TM:${s.toneMapping} | DPR:${s.dpr.toFixed(2)} | REFL:${s.reflectionSize[0]}x${s.reflectionSize[1]}`,
        );
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [showPerfHud]);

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
      const len = arcadeProject.screenshots.length;
      const safeIdx = ((idx % len) + len) % len;
      setArcadeShot(safeIdx);
      studioRef.current?.triggerProjectResonance('arcade', safeIdx);
    },
    [arcadeProject.screenshots.length],
  );

  const handleSelectAsterismShot = useCallback(
    (idx: number) => {
      const len = asterismProject.screenshots.length;
      const safeIdx = ((idx % len) + len) % len;
      setAsterismShot(safeIdx);
      studioRef.current?.triggerProjectResonance('asterism', safeIdx);
    },
    [asterismProject.screenshots.length],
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
      interludeFocus = 1 - smoothRange(centerDist, 0.14, 0.62);
    }

    let asterismFocus = 0;
    let asterismMood = 0;
    if (asterismRect) {
      const centerDist = Math.abs(asterismRect.top + asterismRect.height * 0.5 - vh * 0.5) / vh;
      asterismFocus = 1 - smoothRange(centerDist, 0.14, 0.62);
      asterismMood = smoothRange(1 - asterismRect.top / vh, 0.12, 0.42);
    }

    let arcadeFocus = 0;
    let arcadeMood = 0;
    if (arcadeRect) {
      const centerDist = Math.abs(arcadeRect.top + arcadeRect.height * 0.5 - vh * 0.5) / vh;
      const rawArcade = 1 - smoothRange(centerDist, 0.14, 0.56);
      arcadeFocus = rawArcade * (1 - smoothRange(asterismMood, 0.04, 0.35));
      const enterArcade = smoothRange(1 - arcadeRect.top / vh, 0.12, 0.46);
      arcadeMood = enterArcade * (1 - smoothRange(asterismMood, 0.04, 0.38));
    }

    const inArchive = Boolean(archiveRect && archiveRect.top < vh * 0.42);

    let activeChapter: HomeChapterId = 'hero';
    if (inArchive) activeChapter = 'archive';
    else if (asterismFocus > 0.28 || asterismMood > 0.35) activeChapter = 'asterism';
    else if (arcadeFocus > 0.28 || arcadeMood > 0.35) activeChapter = 'arcade';
    else if (interludeFocus > 0.42) activeChapter = 'bridge';

    // Crisp contrast-locked header tone with hysteresis so navigation NEVER flickers!
    let headerTone: HeaderSurfaceTone = 'daylight';
    if (inArchive || asterismMood > 0.22) headerTone = 'mineral';
    else if (arcadeMood > 0.18 || interludeFocus > 0.44) headerTone = 'nocturnal';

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
    if (forceFallback) return;
    const canvas = canvasRef.current;
    const wrap = chaptersWrapRef.current;
    if (!canvas || !wrap) return;

    let cancelled = false;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let onVisibility: (() => void) | null = null;
    let rafScroll = 0;
    let resizeRaf = 0;

    const syncScroll = () => {
      cancelAnimationFrame(rafScroll);
      cancelAnimationFrame(resizeRaf);
      rafScroll = requestAnimationFrame(() => {
        const { chapters, activeChapter, headerTone } = computeScrollChapters();
        studioRef.current?.setScrollChapters(chapters);
        onHeaderToneChange?.(headerTone);
        onActiveChapterChange?.(activeChapter);
      });
    };

    const bootTimer = window.setTimeout(() => {
      if (cancelled) return;
      void import('../studio/ResonantWaveStudio')
        .then(({ ResonantWaveStudio }) => {
          if (cancelled) return;
          const studio = new ResonantWaveStudio({
            canvas,
            deviceClass: viewport.deviceClass,
            prefersReducedMotion: viewport.prefersReducedMotion,
            onWebGLFailed: () => setWebglFailed(true),
          });
          studioRef.current = studio;
          syncScroll();

          ro = new ResizeObserver(() => {
            cancelAnimationFrame(resizeRaf);
            resizeRaf = requestAnimationFrame(() => {
              studio.resize();
              syncScroll();
            });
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
    }, 24);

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

        if (heroTitleRef.current && !viewport.prefersReducedMotion) {
          const px = ((nx - 0.5) * 12).toFixed(2);
          const py = ((ny - 0.5) * 7).toFixed(2);
          heroTitleRef.current.style.setProperty('--hero-px', `${px}px`);
          heroTitleRef.current.style.setProperty('--hero-py', `${py}px`);
        }
      } else if (dragStateRef.current.active && e.pointerId === dragStateRef.current.pointerId) {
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
      cancelAnimationFrame(resizeRaf);
      ro?.disconnect();
      io?.disconnect();
      if (onVisibility) document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', syncScroll);
      window.removeEventListener('resize', syncScroll);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      studioRef.current?.dispose();
      studioRef.current = null;
      onHeaderToneChange?.('mineral');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computeScrollChapters, forceFallback, onHeaderToneChange, onActiveChapterChange]);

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
    if (e.target instanceof Element && e.target.closest('a, button, .exhibition-plate')) return;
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

    if (e.target instanceof Element && e.target.closest('a, button, .exhibition-plate')) {
      studioRef.current?.endDrag();
      return;
    }

    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    if (totalDist > 12) {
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

  // Dedicated Material Study Lab diagnostic view (active ONLY via ?studio=material)
  if (isMaterialStudy) {
    const activeLight = MATERIAL_STUDY_LIGHTS[studyLightId] ?? MATERIAL_STUDY_LIGHTS.neutral;
    const isLightBg =
      studyLightId === 'neutral' || studyLightId === 'warm' || studyLightId === 'cool';
    return (
      <div ref={chaptersWrapRef} className="material-study-lab">
        <div className="studio-canvas-pin">
          <canvas ref={canvasRef} className="studio-canvas" />
        </div>
        <div className={`material-study-hud mono ${isLightBg ? 'material-study-hud--light' : ''}`}>
          <div className="material-study-hud__top">
            <span>SONA 3.0 MATERIAL STUDY · {activeLight.name}</span>
            <span>TONE MAPPING: {studyTm.toUpperCase()}</span>
          </div>
          <div className="material-study-hud__specimens">
            <span>01 LIMESTONE</span>
            <span>02 GLAZED PORCELAIN</span>
            <span>03 BRUSHED TITANIUM</span>
            <span>04 ANODIZED COBALT</span>
            <span>05 CAST OPTICAL GLASS</span>
          </div>
        </div>
      </div>
    );
  }

  const activeArcadeShot = arcadeProject.screenshots[arcadeShot] ?? arcadeProject.screenshots[0];
  const activeAsterismShot =
    asterismProject.screenshots[asterismShot] ?? asterismProject.screenshots[0];

  return (
    <div className="home-monograph">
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
            <div className="fallback-sculpture-emblem">
              <svg viewBox="0 0 420 320" fill="none" aria-hidden="true">
                <path
                  d="M126 278 C114 176, 136 92, 196 50 C206 44, 212 56, 206 66 C164 104, 152 178, 160 278 Z"
                  fill="#EAE2D4"
                  stroke="#5B6B76"
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />
                <path
                  d="M296 278 C308 166, 286 80, 224 38 C214 32, 208 44, 214 56 C256 96, 266 172, 260 278 Z"
                  fill="#DDD3C2"
                  stroke="#5B6B76"
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />
                <circle
                  cx="210"
                  cy="162"
                  r="34"
                  fill="rgba(197,220,231,0.34)"
                  stroke="#F3DBA5"
                  strokeWidth="1.4"
                />
                <circle cx="210" cy="162" r="12" fill="#D69A45" />
              </svg>
            </div>
          </div>
        )}

        {/* ACT I — PRESENCE (MINERAL DAYLIGHT: Light Sky Top / Deep Petrol Water Bottom) */}
        <section
          ref={heroSecRef}
          className="chapter chapter--hero"
          aria-labelledby="sona-hero-title"
        >
          <div className="container chapter-hero__layout">
            <div className="chapter-hero__top-meta mono">
              <span>양일고등학교 코딩동아리</span>
              <span className="chapter-hero__top-mid">SONA · RESONANT MATTER · 2026</span>
              <span>02 WORKS</span>
            </div>

            <div className="chapter-hero__bottom">
              <div className="chapter-hero__wordmark-col">
                <h1 ref={heroTitleRef} id="sona-hero-title" className="hero-display">
                  SONA
                </h1>
              </div>

              <div className="chapter-hero__editorial-col">
                <p className="hero-statement">우리가 만든 게임과 프로그램.</p>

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

        {/* ACT II — TRANSFORMATION (KINETIC THRESHOLD BRIDGE: Mineral Shells Unfold) */}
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

        {/* ACT III — EXHIBITION 01: SEOJUN ARCADE (Sculpture Left / Editorial + Frameless Plate Right) */}
        <section
          ref={arcadeSecRef}
          id="work-seojun-arcade"
          className="chapter chapter--exhibition chapter--arcade"
          aria-labelledby="arcade-heading"
        >
          <div className="container chapter-exhibition__grid chapter-exhibition__grid--right-stage">
            <div className="editorial-stage editorial-stage--arcade">
              <div className="editorial-stage__top mono">
                <span className="editorial-stage__num">01</span>
                <span className="editorial-stage__rule" aria-hidden="true" />
                <span>
                  {arcadeProject.creator} · {arcadeProject.authorshipLabel}
                </span>
              </div>

              <div className="editorial-stage__header-row">
                <h2
                  id="arcade-heading"
                  className="editorial-stage__title editorial-stage__title--arcade"
                >
                  <span>서준이네</span>
                  <span>오락실</span>
                </h2>
                <p className="editorial-stage__lead">염서준이 만든 웹게임 모음.</p>
              </div>

              {/* Frameless Gallery Exhibition Plate cleanly housed in right column (ZERO 3D overlap!) */}
              <figure className="exhibition-plate exhibition-plate--arcade">
                <div className="exhibition-plate__meta mono">
                  <span>
                    FIG. 0{arcadeShot + 1} · {activeArcadeShot.badge}
                  </span>
                  <button
                    type="button"
                    className="exhibition-plate__zoom"
                    onClick={() => setLightboxProject('arcade')}
                    aria-label="서준이네 오락실 원화 확대 보기"
                  >
                    EXPAND +
                  </button>
                </div>

                <button
                  type="button"
                  className="exhibition-plate__viewport"
                  style={
                    sharedSlug === arcadeProject.slug
                      ? { viewTransitionName: `project-plate-${arcadeProject.slug}` }
                      : undefined
                  }
                  onClick={() =>
                    onNavigate(`/works/${arcadeProject.slug}`, {
                      sharedSlug: arcadeProject.slug,
                    })
                  }
                  aria-label={`${arcadeProject.title} 상세 페이지로 이동`}
                >
                  <WaveRevealImage
                    src={activeArcadeShot.src}
                    alt={activeArcadeShot.alt}
                    revealKey={activeArcadeShot.id}
                    width={activeArcadeShot.width}
                    height={activeArcadeShot.height}
                    tone="arcade"
                  />
                </button>
              </figure>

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

              <p className="editorial-stage__body">
                탭 클리커 〈키 키우기〉와 학교생활 시뮬레이션 〈나는 이번생은
                양일고다!〉를 설치 없이 브라우저에서 바로 할 수 있습니다.
              </p>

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
                  onClick={() =>
                    onNavigate(`/works/${arcadeProject.slug}`, {
                      sharedSlug: arcadeProject.slug,
                    })
                  }
                >
                  <span>자세히 보기</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ACT IV — EXHIBITION 02: ASTERISM WRITE (Editorial + Frameless Plate Left / Sculpture Right) */}
        <section
          ref={asterismSecRef}
          id="work-asterism-write"
          className="chapter chapter--exhibition chapter--asterism"
          aria-labelledby="asterism-heading"
        >
          <div className="container chapter-exhibition__grid chapter-exhibition__grid--left-stage">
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
                  width={260}
                  height={86}
                />
              </div>

              <figure className="exhibition-plate exhibition-plate--asterism">
                <div className="exhibition-plate__meta mono">
                  <span>
                    FIG. 0{asterismShot + 1} · {activeAsterismShot.badge}
                  </span>
                  <button
                    type="button"
                    className="exhibition-plate__zoom"
                    onClick={() => setLightboxProject('asterism')}
                    aria-label="Asterism Write 원화 확대 보기"
                  >
                    EXPAND +
                  </button>
                </div>

                <button
                  type="button"
                  className="exhibition-plate__viewport"
                  style={
                    sharedSlug === asterismProject.slug
                      ? { viewTransitionName: `project-plate-${asterismProject.slug}` }
                      : undefined
                  }
                  onClick={() =>
                    onNavigate(`/works/${asterismProject.slug}`, {
                      sharedSlug: asterismProject.slug,
                    })
                  }
                  aria-label={`${asterismProject.title} 상세 페이지로 이동`}
                >
                  <WaveRevealImage
                    src={activeAsterismShot.src}
                    alt={activeAsterismShot.alt}
                    revealKey={activeAsterismShot.id}
                    width={activeAsterismShot.width}
                    height={activeAsterismShot.height}
                    tone="asterism"
                  />
                </button>
              </figure>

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

              <p className="editorial-stage__body editorial-stage__body--dark">
                안성주가 개발 중인 문서 편집기로, 보고서·표·수식 작성과 PDF 필기를
                지원합니다. 웹에서 로그인 없이 바로 열 수 있고, 데스크톱 버전은
                준비 중입니다.
              </p>

              {asterismProject.formatIcons && (
                <div className="atelier-format-rail" aria-label="지원 문서 형식">
                  {asterismProject.formatIcons.map((fmt) => (
                    <div key={fmt.code} className="atelier-format-item">
                      <img src={fmt.src} alt="" width={20} height={20} loading="lazy" />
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
                  onClick={() =>
                    onNavigate(`/works/${asterismProject.slug}`, {
                      sharedSlug: asterismProject.slug,
                    })
                  }
                >
                  <span>자세히 보기</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Seamless Atmospheric Mist Buffer before Archive Surface (prevents slicing sculpture apex!) */}
        <div className="chapter-archive-veil" aria-hidden="true" />
      </div>

      {/* ACT V — RECOMPOSITION: SEAMLESS MINERAL PAPER ARCHIVE SURFACE */}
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
              sharedSlug={null}
              onOpenProject={(slug, opts) => onNavigate(`/works/${slug}`, opts)}
              onOpenFullArchive={() => onNavigate('/archive')}
            />
          </div>
        </section>
      </div>

      {/* Full-Resolution Museum Lightbox for Both Exhibitions */}
      <ProjectLightbox
        projectTitle={arcadeProject.title}
        screenshots={arcadeProject.screenshots}
        activeIndex={arcadeShot}
        open={lightboxProject === 'arcade'}
        polarity="dark"
        onSelectIndex={handleSelectArcadeShot}
        onClose={() => setLightboxProject(null)}
      />
      <ProjectLightbox
        projectTitle={asterismProject.title}
        screenshots={asterismProject.screenshots}
        activeIndex={asterismShot}
        open={lightboxProject === 'asterism'}
        polarity="light"
        onSelectIndex={handleSelectAsterismShot}
        onClose={() => setLightboxProject(null)}
      />

      {showPerfHud && perfLine && (
        <aside
          className="mono"
          data-sona-perf-hud="true"
          aria-live="off"
          style={{
            position: 'fixed',
            right: '1rem',
            bottom: '1rem',
            zIndex: 90,
            padding: '0.45rem 0.72rem',
            fontSize: '0.68rem',
            letterSpacing: '0.06em',
            background: 'rgba(12, 22, 29, 0.88)',
            color: '#F5F2E9',
            border: '1px solid rgba(245, 242, 233, 0.22)',
            pointerEvents: 'none',
          }}
        >
          {perfLine}
        </aside>
      )}
    </div>
  );
}
