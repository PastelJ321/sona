import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveIndex } from '../components/ArchiveIndex';
import type { HeaderSurfaceTone, HomeActId } from '../components/SiteNavigation';
import { ClayStudioTray } from '../components/craft/ClayStudioTray';
import { ExpandingTypeBanner } from '../components/craft/ExpandingTypeBanner';
import { KineticCollageHeading } from '../components/craft/KineticCollageHeading';
import { PaperExhibitionBox } from '../components/craft/PaperExhibitionBox';
import { CLUB_INFO } from '../data/club';
import { CREATOR_LIST } from '../data/creators';
import { PROJECTS } from '../data/projects/registry';
import type { ViewportProfile } from '../hooks/useViewportProfile';
import type { NavigateOptions } from '../lib/router';
import type { PlayfulCurrentStudio } from '../studio/PlayfulCurrentStudio';

interface HomePageProps {
  viewport: ViewportProfile;
  sharedSlug: string | null;
  searchQueryString: string;
  onNavigate: (to: string, options?: NavigateOptions) => void;
  onHeaderToneChange?: (tone: HeaderSurfaceTone) => void;
  onActiveActChange?: (act: HomeActId) => void;
}

const EDITION_SIZE = 10;
const editions = Array.from({ length: Math.ceil(PROJECTS.length / EDITION_SIZE) }, (_, i) =>
  PROJECTS.slice(i * EDITION_SIZE, (i + 1) * EDITION_SIZE),
);

/**
 * SONA 4.0 — A PLAYFUL CURRENT Home Exhibition.
 *
 * 5 Coherent Acts:
 * - ACT I   (CURRENT): Sunlit Water + Optical Glass Ribbon 3D Hero (supports `?nohero=1`, `?noripple=1`, `?fallback=1`)
 * - ACT II  (FLUID → PAPER): Torn-paper / folded horizon transition + Expanding Image within Korean Typography
 * - ACT III (PLAYFUL EXHIBITION): Data-driven Featured Works inside real hinge-based Paper Exhibition boxes
 * - ACT IV  (EDITORIAL COLLECTION): Scalable interactive collection scaling smoothly from 4 to 50+ works
 * - ACT V   (COLLECTIVE & AFTERIMAGE): Handcrafted Matte Clay desk & verified creator credits
 */
export function HomePage({
  viewport,
  sharedSlug,
  searchQueryString,
  onNavigate,
  onHeaderToneChange,
  onActiveActChange,
}: HomePageProps) {
  const params = useMemo(() => new URLSearchParams(searchQueryString), [searchQueryString]);
  const disableHero = params.get('nohero') === '1';
  const disableRipple = params.get('noripple') === '1';
  const forceFallback = params.get('fallback') === '1' || viewport.prefersReducedMotion;
  const showPerfHud = params.get('perf') === '1';

  const [edition, setEdition] = useState(0);
  const featuredProjects = editions[edition] ?? [];

  // Keep independent folds open across viewport changes.
  const [openBoxIds, setOpenBoxIds] = useState<string[]>(() => []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioRef = useRef<PlayfulCurrentStudio | null>(null);
  const heroSecRef = useRef<HTMLElement | null>(null);
  const transitionSecRef = useRef<HTMLElement | null>(null);
  const exhibitionSecRef = useRef<HTMLElement | null>(null);
  const collectionSecRef = useRef<HTMLElement | null>(null);
  const collectiveSecRef = useRef<HTMLElement | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [perfLine, setPerfLine] = useState<string | null>(null);

  const dragRef = useRef<{ id: number; x: number; y: number; hit: boolean; dragging: boolean } | null>(
    null,
  );

  useEffect(() => {
    if (!showPerfHud) return;
    const id = window.setInterval(() => {
      const s = window.__SONA_STUDIO_STATS__;
      if (s) {
        setPerfLine(
          `FPS:${s.fps.toFixed(1)} | P95:${s.p95.toFixed(1)}ms | CALLS:${s.drawCalls} | TRIS:${s.triangles} | TIER:${s.qualityTier} | DPR:${s.dpr.toFixed(2)} | RT:${s.reflectionSize.join('×')} | GL:${s.textures}/${s.geometries}`,
        );
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [showPerfHud]);

  // Mount Hero Fluid & Optical Glass Ribbon WebGL stage ONLY inside Act I (never duplicated across whole site!)
  useEffect(() => {
    if (disableHero || forceFallback || webglFailed) return;

    const canvas = canvasRef.current;
    const heroEl = heroSecRef.current;
    if (!canvas || !heroEl) return;

    let cancelled = false;
    let ro: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;
    let onVis: (() => void) | null = null;
    let resizeRaf = 0;

    const boot = window.setTimeout(() => {
      if (cancelled) return;
      void import('../studio/PlayfulCurrentStudio')
        .then(({ PlayfulCurrentStudio }) => {
          if (cancelled) return;
          const studio = new PlayfulCurrentStudio({
            canvas,

            prefersReducedMotion: false,
            disableWaterRipple: disableRipple,
            onWebGLFailed: () => setWebglFailed(true),
          });
          studioRef.current = studio;

          ro = new ResizeObserver(() => {
            cancelAnimationFrame(resizeRaf);
            resizeRaf = requestAnimationFrame(() => studio.resize());
          });
          ro.observe(canvas);

          let inView = true;
          io = new IntersectionObserver(
            (entries) => {
              inView = Boolean(entries[0]?.isIntersecting);
              studio.setVisible(inView && !document.hidden);
            },
            { threshold: 0.02 },
          );
          io.observe(heroEl);

          onVis = () => studio.setVisible(inView && !document.hidden);
          document.addEventListener('visibilitychange', onVis);
        })
        .catch(() => {
          if (!cancelled) setWebglFailed(true);
        });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(boot);
      cancelAnimationFrame(resizeRaf);
      ro?.disconnect();
      io?.disconnect();
      if (onVis) document.removeEventListener('visibilitychange', onVis);
      studioRef.current?.dispose();
      studioRef.current = null;
    };
  }, [disableHero, disableRipple, forceFallback, webglFailed]);

  // Synchronize active Home Act & Glass Nav tint on scroll
  useEffect(() => {
    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const vh = Math.max(1, window.innerHeight);
      const heroRect = heroSecRef.current?.getBoundingClientRect();
      const transRect = transitionSecRef.current?.getBoundingClientRect();
      const exhRect = exhibitionSecRef.current?.getBoundingClientRect();
      const colRect = collectionSecRef.current?.getBoundingClientRect();
      const clubRect = collectiveSecRef.current?.getBoundingClientRect();

      if (heroRect) {
        const heroScroll = Math.max(0, Math.min(1, -heroRect.top / Math.max(1, heroRect.height * 0.85)));
        studioRef.current?.setHeroScrollProgress(heroScroll);
      }

      let act: HomeActId = disableHero ? 'transition' : 'current';
      if (clubRect && clubRect.top < vh * 0.48) act = 'collective';
      else if (colRect && colRect.top < vh * 0.48) act = 'collection';
      else if (exhRect && exhRect.top < vh * 0.48) act = 'exhibition';
      else if (transRect && transRect.top < vh * 0.56) act = 'transition';

      onActiveActChange?.(act);
      onHeaderToneChange?.(act === 'current' && !disableHero ? 'glass-fluid' : 'glass-paper');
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
  }, [disableHero, onActiveActChange, onHeaderToneChange]);

  const toggleBox = useCallback((id: string) => {
    setOpenBoxIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const allBoxesOpen = openBoxIds.length === featuredProjects.length;
  const toggleAllBoxes = () => {
    setOpenBoxIds(allBoxesOpen ? [] : featuredProjects.map((p) => p.id));
  };

  const scrollToExhibition = () => {
    document.getElementById('paper-exhibition')?.scrollIntoView({
      behavior: viewport.prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  // Hero 3D Ribbon & Water Pointer Interaction Handlers
  const coords = (e: React.PointerEvent<HTMLElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const cancelDrag = () => {
    dragRef.current = null;
    studioRef.current?.clearPointer();
  };
  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || (e.target as Element).closest('a,button')) return;
    const d = dragRef.current;
    if (d && d.id === e.pointerId && !d.dragging) {
      const x = Math.abs(e.clientX - d.x),
        y = Math.abs(e.clientY - d.y);
      if (x + y < 7) return;
      if (e.pointerType === 'touch' && y > x) {
        cancelDrag();
        return;
      }
      d.dragging = true;
      if (d.hit && e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d && e.pointerType === 'touch') return;
    studioRef.current?.setPointer(...coords(e), Boolean(d?.dragging));
  };
  const handleHeroPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('a,button')) return;
    const hit = studioRef.current?.startDrag(...coords(e)) ?? false;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, hit, dragging: false };
  };
  const handleHeroPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const d = dragRef.current;
    if (d?.id !== e.pointerId) return;
    if (!d.dragging && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12)
      studioRef.current?.handleImpulseClick(...coords(e));
    studioRef.current?.endDrag();
    dragRef.current = null;
  };

  return (
    <div className="home-playful">
      {/* =====================================================================
          ACT I — CURRENT (Sunlit Water + Optical Glass Ribbon)
          Hidden cleanly under `?nohero=1` for the Hero Independence Test!
          ===================================================================== */}
      {disableHero && <h1 className="sr-only">SONA — 양일고등학교 코딩동아리</h1>}
      {!disableHero && (
        <section
          ref={heroSecRef}
          className={`hero-current ${webglFailed ? 'is-fallback' : ''}`}
          aria-labelledby="sona-hero-title"
          onPointerMove={handleHeroPointerMove}
          onPointerDown={handleHeroPointerDown}
          onPointerUp={handleHeroPointerUp}
          onPointerCancel={cancelDrag}
          onLostPointerCapture={cancelDrag}
          onPointerLeave={cancelDrag}
        >
          <div className="hero-current__stage" aria-hidden="true">
            <picture>
              <source media="(max-aspect-ratio: 3/5)" srcSet="/assets/print/phone.webp?v=2" />
              <source media="(max-aspect-ratio: 1/1)" srcSet="/assets/print/tablet.webp?v=2" />
              <source media="(min-aspect-ratio: 19/10)" srcSet="/assets/print/wide.webp?v=2" />
              <img fetchPriority="high" src="/assets/print/scene.webp?v=2" alt="" />
            </picture>
            {!webglFailed && !forceFallback && (
              <canvas ref={canvasRef} className="hero-current__canvas" />
            )}
          </div>
          <h1 className="sr-only" id="sona-hero-title">
            SONA — 양일고등학교 코딩동아리
          </h1>
          <div className="hero-current__overlay">
            <span className="hero-credit">양일고등학교 코딩동아리</span>
            <button type="button" className="hero-enter" onClick={scrollToExhibition}>
              작품 전시실 <span aria-hidden>↓</span>
            </button>
            <span className="hero-date mono">
              2026 / {String(PROJECTS.length).padStart(2, '0')} WORKS
            </span>
          </div>
          {showPerfHud && perfLine && (
            <div className="perf-telemetry-pill mono" aria-hidden="true">
              {perfLine}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          ACT II — FROM FLUID TO PAPER (Visual Bridge + Expanding Type Collage)
          ===================================================================== */}
      <section ref={transitionSecRef} className="act-bridge" aria-label="전시실 소개">
        {/* Water-to-Glass-to-Paper Seam using Canonical 3D Ribbon & Water Assets */}
        <div className="act-bridge__deckle-wrap" aria-hidden="true">
          <div className="act-bridge__water-veil">
            <img
              src="/assets/print/water-seam-strip.webp"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
          <svg
            className="act-bridge__deckle-svg"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            fill="none"
          >
            <path d="M0 23C280 169 449 105 648 65S1120 5 1440 95V120H0Z" fill="#1859cc" />
            <path d="M0 31C293 180 484 116 658 74S1090 1 1440 90V120H0Z" fill="#f4f1e8" />
          </svg>
          <img
            src="/assets/print/ribbon-bridge.webp"
            alt=""
            className="act-bridge__ribbon-img"
            decoding="async"
          />
        </div>

        <div className="container act-bridge__inner">
          <div className="act-bridge__top mono">
            <span>02 · SONA EXHIBITION</span>
            <span>YANGIL HIGH SCHOOL CODING CLUB</span>
          </div>

          <ExpandingTypeBanner
            projects={featuredProjects}
            onOpenProject={(slug, opts) => onNavigate(`/works/${slug}`, opts)}
          />
        </div>
      </section>

      {/* =====================================================================
          ACT III — PLAYFUL EXHIBITION (4 Distinct Hinged Paper Crafts)
          ===================================================================== */}
      <section
        ref={exhibitionSecRef}
        id="paper-exhibition"
        className="act-exhibition"
        aria-labelledby="paper-exhibition-heading"
      >
        <div className="container">
          <div className="act-section-head">
            <div>
              <span className="paper-eyebrow mono">03 · EXHIBITION</span>
              <KineticCollageHeading
                id="paper-exhibition-heading"
                as="h2"
                text="작품 상자 열어보기"
                variant="cutout"
                accentIndices={[3, 4]}
                accentColor="var(--accent-coral)"
              />
            </div>

            <div className="act-section-head__right">
              <button type="button" className="btn btn--paper-outline mono" onClick={toggleAllBoxes}>
                {allBoxesOpen ? '모두 접기 −' : '모두 펼치기 +'}
              </button>
            </div>
          </div>

          {editions.length > 1 && (
            <div className="edition-tabs exhibition-tabs" role="group" aria-label="전시 묶음">
              {editions.map((group, i) => (
                <button
                  type="button"
                  key={group[0].id}
                  aria-pressed={edition === i}
                  onClick={() => {
                    setEdition(i);
                    setOpenBoxIds([]);
                  }}
                >
                  {group[0].indexLabel}
                  {group.length > 1 && ` — ${group[group.length - 1].indexLabel}`}
                </button>
              ))}
            </div>
          )}
          <div className="paper-exhibition-grid">
            {featuredProjects.map((project) => (
              <PaperExhibitionBox
                key={project.id}
                project={project}
                isOpen={openBoxIds.includes(project.id)}
                onToggleOpen={() => toggleBox(project.id)}
                onOpenDetail={(slug, opts) => onNavigate(`/works/${slug}`, opts)}
                sharedSlug={sharedSlug}
              />
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT IV — EDITORIAL COLLECTION (Scalable Archive Preview)
          ===================================================================== */}
      <section
        ref={collectionSecRef}
        id="works"
        className="act-collection"
        aria-labelledby="home-collection-heading"
      >
        <div className="container">
          <div className="act-section-head">
            <div>
              <span className="paper-eyebrow mono">04 · WORKS</span>
              <KineticCollageHeading
                id="home-collection-heading"
                as="h2"
                text="작품 모아보기"
                variant="sliced"
              />
            </div>

            <div className="act-section-head__right">
              <p>전체 작품 기록에서 제작자와 공개 상태로 찾아보세요.</p>
            </div>
          </div>

          <ArchiveIndex
            key={edition}
            compact
            sourceProjects={featuredProjects}
            sharedSlug={null}
            onOpenProject={(slug, opts) => onNavigate(`/works/${slug}`, opts)}
            onOpenFullArchive={() => onNavigate('/archive')}
          />
        </div>
      </section>

      {/* =====================================================================
          ACT V — CLUB & AFTERIMAGE (Canonical Glass Crest + Paper & Clay Studio)
          ===================================================================== */}
      <section
        ref={collectiveSecRef}
        className="act-collective"
        aria-labelledby="home-collective-heading"
      >
        <div className="act-collective__ribbon-seam" aria-hidden="true">
          <img
            src="/assets/print/ribbon-crest-detail.webp"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </div>

        <div className="container act-collective__grid">
          <div className="act-collective__copy">
            <span className="paper-eyebrow mono">05 · SONA</span>
            <h2 id="home-collective-heading" className="act-collective__title">
              작은 호기심에서 시작해,
              <br />
              직접 열어보는 작품으로.
            </h2>
            <p className="act-collective__desc">{CLUB_INFO.homeSummary}</p>

            <div className="act-collective__creators">
              <span className="mono act-collective__label">CREATORS</span>
              <div className="act-collective__creator-chips">
                {CREATOR_LIST.map((creator) => (
                  <button
                    key={creator.id}
                    type="button"
                    className="paper-creator-tag"
                    onClick={() => onNavigate(`/archive?creator=${creator.id}`)}
                  >
                    <span>{creator.displayName}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="act-collective__actions">
              <button type="button" className="btn btn--paper-ink" onClick={() => onNavigate('/about')}>
                <span>동아리 소개 보기</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="btn btn--paper-outline"
                onClick={() => onNavigate('/archive')}
              >
                <span>전체 작품 보기</span>
              </button>
            </div>
          </div>

          <div className="act-collective__tray">
            <ClayStudioTray compact />
          </div>
        </div>
      </section>
    </div>
  );
}
