import { useMemo, useState, type CSSProperties } from 'react';
import { ProjectLightbox } from '../components/ProjectLightbox';
import { KineticCollageHeading } from '../components/craft/KineticCollageHeading';
import { PaperGalleryStage } from '../components/craft/PaperGalleryStage';
import { PaperPosterFallback } from '../components/craft/PaperPosterFallback';
import { TactileClayToken } from '../components/craft/TactileClayToken';
import {
  PROJECTS,
  getAdjacentProjects,
  getProjectBySlug,
  isSafeExternalUrl,
} from '../data/projects/registry';
import { generateScalabilityFixtures } from '../data/projects/scalability.fixtures';
import type { ProjectRecord, ProjectSectionKind } from '../data/projects/schema';
import type { NavigateOptions } from '../lib/router';

interface ProjectDetailPageProps {
  slug: string;
  sharedSlug: string | null;
  searchQueryString: string;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

/**
 * SONA 4.0 Generalized Project Exhibition Detail Page.
 *
 * - ZERO hardcoded slug conditionals (no `if (project.id === 'asterism-write')`)
 * - Renders distinct visual personality per work via `project.presentation`
 *   (layout, palette, paper edge, typography display style, gallery transition, clay token, section order)
 * - Gracefully handles imageless projects via `<PaperPosterFallback />`
 * - Gracefully handles unregistered slugs with a clear Paper 404 screen (never silently redirects to PROJECTS[0])
 */
export function ProjectDetailPage({
  slug,
  sharedSlug,
  searchQueryString,
  onNavigate,
}: ProjectDetailPageProps) {
  const fixtureCount = useMemo(() => {
    const raw = new URLSearchParams(searchQueryString).get('fixture');
    if (raw === null) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return null;
    return Math.floor(parsed);
  }, [searchQueryString]);

  const source = useMemo(
    () => (fixtureCount !== null ? generateScalabilityFixtures(fixtureCount) : PROJECTS),
    [fixtureCount],
  );

  const project = getProjectBySlug(slug, source);

  if (!project) {
    return (
      <section className="not-found-paper">
        <div className="container not-found-paper__inner">
          <div className="not-found-card">
            <span className="mono not-found-card__code">404 · NOT FOUND</span>
            <h1>찾으시는 작품을 발견하지 못했습니다.</h1>
            <p>
              요청하신 주소(<code>/works/{slug}</code>)에 해당하는 작품이 없거나 경로가 바뀌었습니다.
              아래에서 전체 작품 목록을 확인해 주세요.
            </p>
            <div className="not-found-card__actions">
              <button
                type="button"
                className="btn btn--paper-ink"
                onClick={() => onNavigate('/archive')}
              >
                <span>전체 작품 기록 보기</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="btn btn--paper-outline" onClick={() => onNavigate('/')}>
                <span>전시실 홈으로</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <ProjectExhibitionView
      key={project.id}
      project={project}
      source={source}
      fixtureQuery={fixtureCount !== null ? `?fixture=${fixtureCount}` : ''}
      sharedSlug={sharedSlug}
      onNavigate={onNavigate}
    />
  );
}

interface ProjectExhibitionViewProps {
  project: ProjectRecord;
  source: readonly ProjectRecord[];
  fixtureQuery: string;
  sharedSlug: string | null;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

function ProjectExhibitionView({
  project,
  source,
  fixtureQuery,
  sharedSlug,
  onNavigate,
}: ProjectExhibitionViewProps) {
  const [selectedShot, setSelectedShot] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const { presentation } = project;
  const { palette, paperTreatment, typography, clayToken, galleryTransition, layout } = presentation;
  const { prev, next, related } = useMemo(
    () => getAdjacentProjects(project.slug, source),
    [project.slug, source],
  );

  const hasScreenshots = project.screenshots.length > 0;
  const currentShot = hasScreenshots
    ? (project.screenshots[selectedShot] ?? project.screenshots[0])
    : null;
  const safeExternalUrl = isSafeExternalUrl(project.externalUrl) ? project.externalUrl : '#';
  const totalCountLabel = String(source.length).padStart(2, '0');

  const handleSelectShot = (idx: number) => {
    if (!hasScreenshots) return;
    const len = project.screenshots.length;
    setSelectedShot(((idx % len) + len) % len);
  };

  const themeVars = {
    '--ex-paper': palette.paper,
    '--ex-surface': palette.surface,
    '--ex-ink': palette.ink,
    '--ex-muted': palette.muted,
    '--ex-accent': palette.accent,
    '--ex-accent-ink': palette.accentInk,
    '--ex-secondary': palette.secondary,
    '--ex-seal': palette.seal,
    '--ex-border': palette.border,
  } as CSSProperties;

  const renderSection = (section: ProjectSectionKind) => {
    switch (section) {
      case 'gallery':
        return (
          <section
            key="gallery"
            className="detail-section detail-section--gallery"
            aria-label="작품 화면 갤러리"
          >
            <div className="container">
              {hasScreenshots && currentShot ? (
                <div className={`detail-gallery detail-gallery--${layout}`}>
                  <div className="detail-gallery__stage-col">
                    <div className="detail-gallery__chrome mono">
                      <span>
                        FIG. {String(selectedShot + 1).padStart(2, '0')} ·{' '}
                        {currentShot.badge ?? currentShot.label}
                      </span>
                      <span>{project.externalUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                    </div>

                    <PaperGalleryStage
                      shot={currentShot}
                      onStep={(n) => handleSelectShot(selectedShot + n)}
                      transitionKind={galleryTransition}
                      sharedTransitionName={
                        !project.artwork?.posterSrc && sharedSlug === project.slug
                          ? `project-plate-${project.slug}`
                          : undefined
                      }
                      onExpand={() => setLightboxOpen(true)}
                    />

                    <div className="detail-gallery__caption">
                      <span className="mono">{String(selectedShot + 1).padStart(2, '0')}</span>
                      <p>{currentShot.caption}</p>
                    </div>
                  </div>

                  {project.screenshots.length > 1 && (
                    <aside className="detail-gallery__rail">
                      <div className="detail-gallery__rail-head mono">
                        <span>EXHIBITION PLATES</span>
                        <span>{project.screenshots.length} VIEWS</span>
                      </div>
                      <div
                        className="detail-gallery__tabs"
                        role="tablist"
                        aria-label={`${project.title} 화면 선택`}
                      >
                        {project.screenshots.map((shot, idx) => (
                          <button
                            key={shot.id}
                            type="button"
                            role="tab"
                            aria-selected={idx === selectedShot}
                            className={`detail-plate-tab ${idx === selectedShot ? 'is-active' : ''}`}
                            onClick={() => handleSelectShot(idx)}
                          >
                            <span className="detail-plate-tab__thumb" aria-hidden="true">
                              <img src={shot.src} alt="" loading="lazy" decoding="async" />
                            </span>
                            <span className="detail-plate-tab__copy">
                              <span className="mono">
                                {String(idx + 1).padStart(2, '0')} · {shot.badge ?? 'VIEW'}
                              </span>
                              <strong>{shot.label}</strong>
                            </span>
                          </button>
                        ))}
                      </div>
                    </aside>
                  )}
                </div>
              ) : (
                <div
                  className="detail-poster-fallback-wrap"
                  style={
                    sharedSlug === project.slug
                      ? { viewTransitionName: `project-plate-${project.slug}` }
                      : undefined
                  }
                >
                  <PaperPosterFallback project={project} />
                </div>
              )}
            </div>
          </section>
        );

      case 'subItems':
        if (!project.subItems || project.subItems.length === 0) return null;
        return (
          <section
            key="subItems"
            className="detail-section detail-section--subitems"
            aria-label="수록 작품"
          >
            <div className="container">
              <div className="detail-section__head">
                <span className="paper-eyebrow mono">PLAYABLE LINEUP</span>
                <h2>함께 즐길 수 있는 게임</h2>
              </div>
              <div className="subitem-poster-grid">
                {project.subItems.map((item, idx) => (
                  <a
                    key={item.title}
                    href={isSafeExternalUrl(item.url) ? item.url : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="subitem-poster"
                    style={{ '--sub-accent': item.accent } as CSSProperties}
                  >
                    <div className="subitem-poster__top mono">
                      <span>ITEM {String(idx + 1).padStart(2, '0')}</span>
                      <span>{item.genre}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                    <span className="subitem-poster__cta mono">{item.ctaLabel} ↗</span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        );

      case 'formats':
        if (!project.formatIcons || project.formatIcons.length === 0) return null;
        return (
          <section
            key="formats"
            className="detail-section detail-section--formats"
            aria-label="지원 문서 형식"
          >
            <div className="container">
              <div className="detail-section__head">
                <span className="paper-eyebrow mono">SUPPORTED FORMATS</span>
                <h2>지원하는 문서 형식</h2>
              </div>
              <div className="format-specimen-grid">
                {project.formatIcons.map((fmt) => (
                  <div key={fmt.code} className="format-specimen-card">
                    <img
                      src={fmt.src}
                      alt={`${fmt.code} 아이콘`}
                      width={38}
                      height={38}
                      loading="lazy"
                    />
                    <div>
                      <strong className="mono">{fmt.code}</strong>
                      <span>{fmt.note}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'controls':
        if (!project.controls || project.controls.length === 0) return null;
        return (
          <section
            key="controls"
            className="detail-section detail-section--controls"
            aria-label="조작 방법 및 지원 기기"
          >
            <div className="container">
              <div className="detail-section__head">
                <span className="paper-eyebrow mono">CONTROLS &amp; PLAY</span>
                <h2>조작 방법과 실행 환경</h2>
              </div>
              <div className="controls-paper-grid">
                {project.controls.map((ctrl, idx) => (
                  <div key={idx} className="control-slip">
                    <span className="control-slip__key mono">{ctrl.input}</span>
                    <p className="control-slip__action">{ctrl.action}</p>
                  </div>
                ))}
              </div>
              {project.deviceSupport && (
                <div className="device-support-bar mono">
                  <span>DESKTOP: {project.deviceSupport.desktop ? '지원' : '제한'}</span>
                  <span>·</span>
                  <span>MOBILE: {project.deviceSupport.mobile ? '지원' : '데스크톱 권장'}</span>
                  {project.deviceSupport.note && (
                    <>
                      <span>·</span>
                      <span>{project.deviceSupport.note}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        );

      case 'overview':
        return (
          <section
            key="overview"
            className="detail-section detail-section--overview"
            aria-label="작품 설명"
          >
            <div className="container detail-overview-grid">
              <div className="detail-overview__prose">
                <span className="paper-eyebrow mono">ABOUT THIS WORK</span>
                {project.extendedDescription && project.extendedDescription.length > 0 ? (
                  project.extendedDescription.map((para, idx) => <p key={idx}>{para}</p>)
                ) : (
                  <p>{project.description ?? project.tagline}</p>
                )}

                {project.tags.length > 0 && (
                  <div className="detail-tag-rail mono">
                    {project.tags.map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="detail-overview__facts">
                <dl className="detail-facts-dl">
                  <div>
                    <dt className="mono">제작자</dt>
                    <dd>
                      {project.creatorDisplay} ({project.creatorRole})
                    </dd>
                  </div>
                  <div>
                    <dt className="mono">구분 · 상태</dt>
                    <dd>
                      {project.category} · {project.authorshipLabel} · {project.status}
                    </dd>
                  </div>
                  <div>
                    <dt className="mono">실행 주소</dt>
                    <dd>
                      <a href={safeExternalUrl} target="_blank" rel="noopener noreferrer">
                        {project.externalUrl.replace(/^https?:\/\//, '')} ↗
                      </a>
                    </dd>
                  </div>
                  {project.highlights.map((hl) => (
                    <div key={hl.index}>
                      <dt className="mono">
                        {hl.index} · {hl.title}
                      </dt>
                      <dd>{hl.body}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
        );

      case 'notes':
        if (!project.honestNotes || project.honestNotes.length === 0) return null;
        return (
          <section key="notes" className="detail-section detail-section--notes" aria-label="참고 안내">
            <div className="container">
              <div className="detail-marginalia-sheet">
                <span className="mono detail-marginalia-sheet__title">NOTES</span>
                <ul>
                  {project.honestNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <article
      className={`work-detail work-detail--${layout} work-detail--edge-${paperTreatment.edgeStyle}`}
      style={themeVars}
    >
      {/* Editorial Paper Opener Header */}
      <section className="work-detail-hero">
        <div className="container">
          <div className="work-detail-topbar mono">
            <button
              type="button"
              className="detail-back-link"
              onClick={() => onNavigate(`/archive${fixtureQuery}`, { sharedSlug: project.slug })}
            >
              ← 작품 기록으로
            </button>
            <span>
              WORK {project.indexLabel} / {totalCountLabel}
            </span>
            <span>
              {project.creatorDisplay} · {project.year}
            </span>
          </div>

          <div className="work-detail-head">
            {project.artwork?.posterSrc && (
              <div
                className="print-plate"
                style={
                  sharedSlug === project.slug
                    ? { viewTransitionName: `project-plate-${project.slug}` }
                    : undefined
                }
              >
                <img src={project.artwork.posterSrc} alt="" />
              </div>
            )}
            <div className="work-detail-head__title-col">
              <div className="work-detail-stamps mono">
                <span className="detail-stamp detail-stamp--accent">{typography.stampLabel}</span>
                <span className="detail-stamp">{project.authorshipLabel}</span>
                <span className="detail-stamp">{project.status}</span>
              </div>

              {project.artwork?.wordmarkSrc ? (
                <div className="work-detail-wordmark-wrap">
                  <h1 className="sr-only">{project.title}</h1>
                  <img
                    src={project.artwork.wordmarkSrc}
                    alt={project.artwork.wordmarkAlt ?? project.title}
                    className="work-detail-wordmark"
                  />
                </div>
              ) : (
                <KineticCollageHeading
                  as="h1"
                  text={project.title}
                  variant={typography.displayStyle === 'stencil-dossier' ? 'sliced' : 'cutout'}
                  accentIndices={[0]}
                  accentColor={palette.secondary}
                  className="work-detail-title"
                />
              )}

              <p className="work-detail-tagline">{project.tagline}</p>
            </div>

            <div className="work-detail-head__action-col">
              <div className="work-detail-creator-card">
                <TactileClayToken
                  shape={clayToken.shape}
                  color={clayToken.color}
                  label={clayToken.label}
                  size={56}
                />
                <div>
                  <span className="mono work-detail-creator-card__label">CREATOR</span>
                  <strong>{project.creatorDisplay}</strong>
                  <small>{project.creatorRole}</small>
                </div>
              </div>

              <div className="work-detail-actions">
                <a
                  href={safeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--detail-primary"
                >
                  <span>{project.externalLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>

                {project.secondaryLinks.map((link) => (
                  <a
                    key={link.url}
                    href={isSafeExternalUrl(link.url) ? link.url : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--paper-outline"
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>

              {project.hostingNotice && (
                <p className="work-detail-hosting-note mono">{project.hostingNotice}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Composable Data-Driven Sections */}
      {project.contentSections.map((sec) => renderSection(sec))}

      {/* Related & Next Exhibition Strip */}
      {(related.length > 0 || next) && (
        <section className="detail-next-band" aria-label="다른 작품 계속 보기">
          <div className="detail-next-band__glass" aria-hidden="true">
            <img
              src="/assets/print/ribbon-detail-sliver.webp"
              alt=""
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="container">
            <div className="detail-next-band__head">
              <span className="paper-eyebrow mono">MORE WORKS</span>
              <div className="detail-prev-next mono">
                {prev && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/works/${prev.slug}${fixtureQuery}`, { sharedSlug: prev.slug })
                    }
                  >
                    ← {prev.shortTitle}
                  </button>
                )}
                {next && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/works/${next.slug}${fixtureQuery}`, { sharedSlug: next.slug })
                    }
                  >
                    {next.shortTitle} →
                  </button>
                )}
              </div>
            </div>

            <div className="detail-related-grid">
              {related.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="detail-related-card"
                  style={
                    {
                      '--rel-paper': item.presentation.palette.paper,
                      '--rel-accent': item.presentation.palette.accent,
                    } as CSSProperties
                  }
                  onClick={() =>
                    onNavigate(`/works/${item.slug}${fixtureQuery}`, { sharedSlug: item.slug })
                  }
                >
                  <div className="detail-related-card__top mono">
                    <span>{item.indexLabel}</span>
                    <span>{item.creatorDisplay}</span>
                  </div>
                  <strong>{item.title}</strong>
                  {item.phase === 'prototype' && <span>미완성 프로토타입</span>}
                  <p>{item.tagline}</p>
                  <span className="detail-related-card__go mono">전시 보기 →</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {hasScreenshots && (
        <ProjectLightbox
          projectTitle={project.title}
          screenshots={project.screenshots}
          activeIndex={selectedShot}
          open={lightboxOpen}
          onSelectIndex={handleSelectShot}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </article>
  );
}
