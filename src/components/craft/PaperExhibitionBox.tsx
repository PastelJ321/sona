import { useState, type CSSProperties } from 'react';
import { isSafeExternalUrl } from '../../data/projects/registry';
import type { ProjectRecord } from '../../data/projects/schema';
import { prefersReducedMotion } from '../../motion/SignalMotion';
import { PaperPosterFallback } from './PaperPosterFallback';
import { TactileClayToken } from './TactileClayToken';

interface PaperExhibitionBoxProps {
  project: ProjectRecord;
  isOpen: boolean;
  onToggleOpen: () => void;
  onOpenDetail: (slug: string, options?: { sharedSlug?: string }) => void;
  sharedSlug?: string | null;
}

/**
 * Reusable Hinge-Based Paper & Cardboard Exhibition Engine — Interaction Family C (PAPER FOLDING).
 *
 * Implements 4 substantively different physical paper-craft reveal mechanisms driven purely by
 * `project.presentation.reveal` (zero slug conditionals):
 * - `folding-box`: Corrugated carton with 4 hinged dust/lid flaps opening around real edge pivots + rising poster sheet
 * - `accordion-spread`: 3-panel tri-fold editorial folio unfolding left & right wings along vertical score seams
 * - `popup-diorama`: Gatefold cover swinging downward as 3 die-cut paper planes pop upright at distinct Z-depths
 * - `collage-envelope`: Natural Kraft dossier envelope whose hinged triangular flap opens to slide out an angled printed plate
 */
export function PaperExhibitionBox({
  project,
  isOpen,
  onToggleOpen,
  onOpenDetail,
  sharedSlug = null,
}: PaperExhibitionBoxProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const { reveal, palette, paperTreatment, typography, clayToken } = project.presentation;
  const coverSrc = project.artwork?.coverSrc ?? project.screenshots[0]?.src;
  const coverAlt = project.artwork?.coverAlt ?? project.screenshots[0]?.alt ?? project.title;
  const safeUrl = isSafeExternalUrl(project.externalUrl) ? project.externalUrl : '#';

  const revealActionLabel: Record<typeof reveal, { closed: string; open: string }> = {
    'folding-box': { closed: '상자 열기', open: '상자 닫기' },
    'accordion-spread': { closed: '지면 펼치기', open: '지면 접기' },
    'popup-diorama': { closed: '팝업 세우기', open: '팝업 접기' },
    'collage-envelope': { closed: '봉투 개봉', open: '봉투 닫기' },
  };

  const styleVars = {
    '--box-paper': palette.paper,
    '--box-surface': palette.surface,
    '--box-ink': palette.ink,
    '--box-muted': palette.muted,
    '--box-accent': palette.accent,
    '--box-accent-ink': palette.accentInk,
    '--box-secondary': palette.secondary,
    '--box-seal': palette.seal,
    '--box-border': palette.border,
    '--stage-rx': `${tilt.rx.toFixed(2)}deg`,
    '--stage-ry': `${tilt.ry.toFixed(2)}deg`,
  } as CSSProperties;

  const handleFold = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0)
      e.currentTarget
        .closest('article')
        ?.querySelector<HTMLButtonElement>('.paper-exhibit__toggle')
        ?.focus({ preventScroll: true });
    onToggleOpen();
  };
  const handleStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setTilt({ rx: -ny * 5.5, ry: nx * 7.5 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const renderArtworkMedia = () => {
    if (!coverSrc) {
      return <PaperPosterFallback project={project} compact />;
    }
    return (
      <img
        src={coverSrc}
        alt={coverAlt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="paper-poster__img"
      />
    );
  };

  const print = project.artwork?.posterSrc && (
    <img
      className="cover-print"
      alt=""
      loading="lazy"
      src={project.artwork.posterSrc}
      draggable={false}
    />
  );
  const sharedPlateStyle =
    sharedSlug === project.slug
      ? ({ viewTransitionName: `project-plate-${project.slug}` } as CSSProperties)
      : undefined;

  return (
    <article
      className={`paper-exhibit paper-exhibit--${reveal} paper-exhibit--edge-${paperTreatment.edgeStyle} ${
        isOpen ? 'is-open' : 'is-closed'
      }`}
      style={styleVars}
      data-reveal-kind={reveal}
      data-open={isOpen ? 'true' : 'false'}
    >
      {/* Top Paper Registration Rail */}
      <div className="paper-exhibit__head">
        <div className="paper-exhibit__meta mono">
          <span className="paper-exhibit__index">{project.indexLabel}</span>
          <span>{paperTreatment.boxLabel.replace(/ · [0-9]+$/, '')}</span>
          <span className="paper-exhibit__creator">{project.creatorDisplay}</span>
        </div>

        <button
          type="button"
          className="paper-exhibit__toggle mono"
          aria-label={
            project.title +
            ' ' +
            (isOpen ? revealActionLabel[reveal].open : revealActionLabel[reveal].closed)
          }
          aria-expanded={isOpen}
          onClick={handleFold}
        >
          <span>{isOpen ? revealActionLabel[reveal].open : revealActionLabel[reveal].closed}</span>
          <span className="paper-exhibit__toggle-icon" aria-hidden="true">
            {isOpen ? '−' : '+'}
          </span>
        </button>
      </div>

      {/* Interactive 3D Hinged Paper Stage */}
      <div className="paper-stage" onPointerMove={handleStageMove} onPointerLeave={resetTilt}>
        <div className="paper-stage__camera">
          {reveal === 'folding-box' && (
            <div className="craft-carton">
              {/* Inner recessed carton bay + corrugated edge */}
              <div className="craft-carton__cavity">
                <div className="craft-carton__corrugation" aria-hidden="true" />

                {/* Rising Exhibition Poster Sheet emerging out of opened box */}
                <div className="craft-carton__insert">
                  <button
                    type="button"
                    disabled={!isOpen}
                    className="paper-poster__frame"
                    style={sharedPlateStyle}
                    onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
                    aria-label={`${project.title} 상세 전시 보기`}
                  >
                    {renderArtworkMedia()}
                    <span className="paper-poster__stamp mono">{typography.stampLabel}</span>
                  </button>
                </div>
              </div>

              {/* 4 Real Edge-Hinged Flaps */}
              <div className="craft-carton__flap craft-carton__flap--left" aria-hidden="true">
                <span className="flap-crease" />
              </div>
              <div className="craft-carton__flap craft-carton__flap--right" aria-hidden="true">
                <span className="flap-crease" />
              </div>
              <div className="craft-carton__flap craft-carton__flap--back" aria-hidden="true">
                <span className="flap-label mono">{project.englishTitle}</span>
              </div>

              {/* Interactive Front Carton Lid / Cover */}
              <button
                type="button"
                tabIndex={isOpen ? -1 : 0}
                className="craft-carton__lid"
                onClick={handleFold}
                aria-expanded={isOpen}
                aria-label={`${project.title} 종이 상자 ${isOpen ? '닫기' : '열기'}`}
              >
                {print ?? (
                  <>
                    <span className="craft-carton__tape" aria-hidden="true" />
                    <span className="craft-carton__lid-code mono">
                      SONA CARTON · {project.indexLabel}
                    </span>
                    <strong className="craft-carton__lid-title">{project.title}</strong>
                    <span className="craft-carton__lid-sub">{project.creatorDisplay}</span>
                    <span className="craft-carton__lid-hint mono">
                      {isOpen ? 'CLOSE BOX ↑' : 'CLICK TO UNBOX ↓'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {reveal === 'accordion-spread' && (
            <div className="craft-accordion">
              {/* Left Folding Wing (hinged at right edge) */}
              <div className="craft-accordion__wing craft-accordion__wing--left">
                <div className="craft-accordion__panel-face">
                  <span className="mono craft-accordion__kicker">{project.categoryEn}</span>
                  <strong className="craft-accordion__title">{project.title}</strong>
                  <p className="craft-accordion__excerpt">{project.tagline}</p>
                  {project.formatIcons && (
                    <div className="craft-accordion__chips mono">
                      {project.formatIcons.slice(0, 4).map((f) => (
                        <span key={f.code}>{f.code}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Center Anchored Sheet holding crisp exhibition plate */}
              <div className="craft-accordion__center">
                <button
                  type="button"
                  disabled={!isOpen}
                  className="paper-poster__frame"
                  style={sharedPlateStyle}
                  onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
                  aria-label={`${project.title} 상세 전시 보기`}
                >
                  {renderArtworkMedia()}
                </button>
                {!isOpen && (
                  <button
                    type="button"
                    className="craft-accordion__cover-hit"
                    onClick={handleFold}
                    aria-label={`${project.title} 접힌 지면 펼치기`}
                  >
                    {print ?? (
                      <>
                        <span className="mono craft-accordion__cover-tag">
                          FOLDED FOLIO · {project.indexLabel}
                        </span>
                        {project.artwork?.wordmarkSrc ? (
                          <img
                            src={project.artwork.wordmarkSrc}
                            alt={project.artwork.wordmarkAlt ?? project.title}
                            className="craft-accordion__wordmark"
                          />
                        ) : (
                          <strong className="craft-accordion__cover-title">{project.title}</strong>
                        )}
                        <span className="craft-accordion__cover-creator">{project.creatorDisplay}</span>
                        <span className="craft-accordion__cover-cta mono">UNFOLD SPREAD ↔</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Right Folding Wing (hinged at left edge) */}
              <div inert={!isOpen} className="craft-accordion__wing craft-accordion__wing--right">
                <div className="craft-accordion__panel-face">
                  <span className="mono craft-accordion__kicker">FOLIO SPEC</span>
                  <dl className="craft-accordion__specs">
                    <div>
                      <dt className="mono">제작</dt>
                      <dd>{project.creatorDisplay}</dd>
                    </div>
                    <div>
                      <dt className="mono">구분</dt>
                      <dd>{project.authorshipLabel}</dd>
                    </div>
                    <div>
                      <dt className="mono">상태</dt>
                      <dd>{project.status}</dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    disabled={!isOpen}
                    className="craft-inline-open mono"
                    onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
                  >
                    상세 지면 열기 →
                  </button>
                </div>
              </div>
            </div>
          )}

          {reveal === 'popup-diorama' && (
            <div className="craft-popup">
              {/* Base Paper Diorama Floor */}
              <div className="craft-popup__floor">
                <div className="craft-popup__grid-floor" aria-hidden="true" />

                {/* Back Pop-Up Standee Plane (Layer 1) */}
                <div className="craft-popup__plane craft-popup__plane--back" aria-hidden="true">
                  <span className="mono">{project.englishTitle}</span>
                  <span className="craft-popup__notch-bar" />
                </div>

                {/* Middle Main Die-Cut Exhibition Artwork Plane (Layer 2) */}
                <div className="craft-popup__plane craft-popup__plane--mid">
                  <button
                    type="button"
                    disabled={!isOpen}
                    className="paper-poster__frame paper-poster__frame--diecut"
                    style={sharedPlateStyle}
                    onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
                    aria-label={`${project.title} 상세 전시 보기`}
                  >
                    {renderArtworkMedia()}
                  </button>
                </div>

                {/* Foreground Cut-out Sticker Strip (Layer 3) */}
                <div className="craft-popup__plane craft-popup__plane--front" aria-hidden="true">
                  <span className="craft-popup__sticker mono">{typography.stampLabel}</span>
                </div>
              </div>

              {/* Front Hinged Gatefold Flap (swings down toward viewer along bottom hinge) */}
              <button
                type="button"
                tabIndex={isOpen ? -1 : 0}
                className="craft-popup__gatefold"
                onClick={handleFold}
                aria-expanded={isOpen}
                aria-label={`${project.title} 팝업 디오라마 ${isOpen ? '접기' : '세우기'}`}
              >
                {print ?? (
                  <>
                    <span className="craft-popup__gate-badge mono">
                      POP-UP STAGE · {project.indexLabel}
                    </span>
                    <strong className="craft-popup__gate-title">{project.title}</strong>
                    <span className="craft-popup__gate-meta">
                      {project.creatorDisplay} · {project.category}
                    </span>
                    <span className="craft-popup__gate-cta mono">
                      {isOpen ? 'FOLD STAGE ↑' : 'PULL TO POP UP ↕'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}

          {reveal === 'collage-envelope' && (
            <div className="craft-envelope">
              {/* Back Kraft Pocket Wall */}
              <div className="craft-envelope__back" />

              {/* Sliding Angled Printed Dossier Sheet */}
              <div className="craft-envelope__slip">
                <div className="craft-envelope__slip-tab mono">
                  <span>FILE {project.indexLabel}</span>
                  <span>{typography.stampLabel}</span>
                </div>
                <button
                  type="button"
                  disabled={!isOpen}
                  className="paper-poster__frame paper-poster__frame--dossier"
                  style={sharedPlateStyle}
                  onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
                  aria-label={`${project.title} 상세 전시 보기`}
                >
                  {renderArtworkMedia()}
                </button>
              </div>

              {/* Front Kraft Pocket Mask */}
              <div className="craft-envelope__pocket">
                {print ?? (
                  <div className="craft-envelope__pocket-label">
                    <span className="mono craft-envelope__stamp">
                      ARCHIVAL SLEEVE · {project.indexLabel}
                    </span>
                    <strong>{project.title}</strong>
                    <span>{project.creatorDisplay}</span>
                  </div>
                )}
              </div>

              {/* Hinged Top Triangular Kraft Flap + Clay Seal */}
              <button
                type="button"
                className="craft-envelope__flap"
                onClick={handleFold}
                aria-expanded={isOpen}
                aria-label={`${project.title} 봉투 ${isOpen ? '닫기' : '열기'}`}
              >
                <span className="craft-envelope__flap-shape" aria-hidden="true" />
                <span className="craft-envelope__seal mono">{isOpen ? 'SEAL' : 'OPEN'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Always-Clear Editorial Information & Direct Launch Bar */}
      <div className="paper-exhibit__footer">
        <div className="paper-exhibit__copy">
          <div className="paper-exhibit__title-row">
            <h3 className="paper-exhibit__title">
              <button
                type="button"
                onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
              >
                {project.title}
              </button>
            </h3>
            <TactileClayToken
              shape={clayToken.shape}
              color={clayToken.color}
              label={clayToken.label}
              size={48}
              className="paper-exhibit__clay"
            />
          </div>
          {project.phase !== 'public' && <strong className="edition-status">{project.status}</strong>}
          <p className="paper-exhibit__tagline">{project.tagline}</p>
          {project.hostingNotice && (
            <p className="paper-exhibit__notice mono">{project.hostingNotice}</p>
          )}
        </div>

        <div className="paper-exhibit__actions">
          <button
            type="button"
            className="btn btn--paper-ink"
            onClick={() => onOpenDetail(project.slug, { sharedSlug: project.slug })}
          >
            <span>전시 자세히 보기</span>
            <span aria-hidden="true">→</span>
          </button>
          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="btn btn--paper-outline">
            <span>{project.externalLabel}</span>
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </article>
  );
}
