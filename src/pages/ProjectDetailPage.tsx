import { useState } from 'react';
import { ProjectLightbox } from '../components/ProjectLightbox';
import { SonaWaveCanvas, type WaveAccentMood } from '../components/SonaWaveCanvas';
import { WaveRevealImage } from '../components/WaveRevealImage';
import { PROJECTS, getProjectBySlug, type ProjectEntry } from '../data/projects';
import type { NavigateOptions } from '../lib/router';
import { useMagneticSignal } from '../motion/SignalMotion';

interface ProjectDetailPageProps {
  slug: string;
  sharedSlug: string | null;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

export function ProjectDetailPage({ slug, sharedSlug, onNavigate }: ProjectDetailPageProps) {
  const project = getProjectBySlug(slug) ?? PROJECTS[0];
  const nextProject =
    PROJECTS[(PROJECTS.findIndex((p) => p.id === project.id) + 1) % PROJECTS.length];

  if (project.id === 'asterism-write') {
    return (
      <AsterismExhibitionPage
        key={project.id}
        project={project}
        nextProject={nextProject}
        sharedSlug={sharedSlug}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <ArcadeExhibitionPage
      key={project.id}
      project={project}
      nextProject={nextProject}
      sharedSlug={sharedSlug}
      onNavigate={onNavigate}
    />
  );
}

interface ExhibitionPageProps {
  project: ProjectEntry;
  nextProject: ProjectEntry;
  sharedSlug: string | null;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

const ARCADE_WAVE_MOODS: WaveAccentMood[] = ['arcade', 'arcade-copper', 'arcade-vermilion'];

/* ============================================================================
   EXHIBITION 01 — SEOJUN ARCADE (Chromatic Resonance: Midnight Cobalt × Amber)
   Creator: 염서준 — Unified Resonant Matter language (zero RGB neon box clutter).
   ============================================================================ */
function ArcadeExhibitionPage({
  project,
  nextProject,
  sharedSlug,
  onNavigate,
}: ExhibitionPageProps) {
  const [selectedShot, setSelectedShot] = useState(0);
  const [pulseToken, setPulseToken] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const primaryCtaRef = useMagneticSignal<HTMLAnchorElement>(6);
  const currentShot = project.screenshots[selectedShot] ?? project.screenshots[0];
  const activeMood = ARCADE_WAVE_MOODS[selectedShot] ?? 'arcade';

  const handleSelectShot = (idx: number) => {
    const len = project.screenshots.length;
    setSelectedShot(((idx % len) + len) % len);
    setPulseToken((n) => n + 1);
  };

  return (
    <article className={`case-exhibition case-exhibition--arcade case-arcade-mood--${selectedShot}`}>
      <section className="arcade-case-hero">
        <div className="container">
          <div className="case-topbar mono">
            <button
              type="button"
              className="case-back-btn"
              onClick={() => onNavigate('/', { sharedSlug: project.slug })}
            >
              ← SONA 홈
            </button>
            <span>WORK {project.indexLabel} / 02</span>
            <span>
              {project.creator} · {project.year}
            </span>
          </div>

          <div className="arcade-case-hero__head">
            <div className="arcade-case-hero__title-col">
              <span className="arcade-case-kicker mono">
                {project.creator} · {project.authorshipLabel} · {project.status}
              </span>
              <h1 className="case-display-title">{project.title}</h1>
            </div>

            <div className="arcade-case-hero__lead-col">
              <p className="case-lead">{project.tagline}</p>
              <div className="case-actions">
                <a
                  ref={primaryCtaRef}
                  href={project.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--arcade-primary magnetic-target"
                >
                  <span>{project.externalLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>
                {project.secondaryLinks
                  .filter((l) => l.kind === 'repo')
                  .map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn--ghost-light"
                    >
                      <span>{link.label}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  ))}
              </div>
            </div>
          </div>

          <div className="arcade-cinema">
            <div className="arcade-cinema__frame">
              <div className="arcade-cinema__chrome mono">
                <span>
                  FIG. 0{selectedShot + 1} · {currentShot.badge}
                </span>
                <div className="arcade-cinema__chrome-right">
                  <span>{project.externalUrl.replace(/^https?:\/\//, '')}</span>
                  <button
                    type="button"
                    className="cinema-expand-btn"
                    onClick={() => setLightboxOpen(true)}
                  >
                    EXPAND +
                  </button>
                </div>
              </div>
              <div
                className="arcade-cinema__viewport"
                style={
                  sharedSlug === project.slug
                    ? { viewTransitionName: `project-plate-${project.slug}` }
                    : undefined
                }
              >
                <WaveRevealImage
                  src={currentShot.src}
                  alt={currentShot.alt}
                  revealKey={currentShot.id}
                  width={currentShot.width}
                  height={currentShot.height}
                  tone="arcade"
                />
              </div>
              <div className="arcade-cinema__caption">
                <span className="mono">0{selectedShot + 1}</span>
                <p>{currentShot.caption}</p>
              </div>
            </div>

            <div className="arcade-cinema__aside">
              <div
                className="arcade-cinema__switcher"
                role="tablist"
                aria-label="오락실 화면 선택"
              >
                {project.screenshots.map((shot, idx) => (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === selectedShot}
                    className={`arcade-switch-btn ${idx === selectedShot ? 'is-active' : ''}`}
                    onClick={() => handleSelectShot(idx)}
                  >
                    <span className="arcade-switch-btn__thumb" aria-hidden="true">
                      <img src={shot.src} alt="" loading="lazy" />
                    </span>
                    <span className="arcade-switch-btn__copy">
                      <span className="mono">
                        0{idx + 1} · {shot.badge}
                      </span>
                      <strong>{shot.label}</strong>
                    </span>
                  </button>
                ))}
              </div>

              <div className="case-wave-panel case-wave-panel--arcade" aria-hidden="true">
                <SonaWaveCanvas
                  variant="arcade"
                  accentMood={activeMood}
                  pulseToken={pulseToken}
                />
                <span className="case-wave-panel__label mono">RESONANT BASIN · INTERACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {project.subItems && (
        <section className="arcade-posters" aria-label="수록 게임">
          <div className="container">
            <div className="arcade-posters__head">
              <span className="signal-eyebrow signal-eyebrow--light mono">PLAYABLE LINEUP</span>
              <h2>포털에서 바로 실행하는 게임 두 편.</h2>
            </div>

            <div className="arcade-posters__grid">
              {project.subItems.map((game, idx) => (
                <a
                  key={game.title}
                  href={game.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`game-poster game-poster--${idx === 0 ? 'primary' : 'secondary'}`}
                >
                  <div className="game-poster__top mono">
                    <span>GAME 0{idx + 1}</span>
                    <span>{game.genre}</span>
                  </div>
                  <h3 className="game-poster__title">{game.title}</h3>
                  <p className="game-poster__summary">{game.summary}</p>
                  <div className="game-poster__cta mono">
                    <span>{game.ctaLabel}</span>
                    <span aria-hidden="true">↗</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="case-editorial-band">
        <div className="container case-editorial-grid">
          <div>
            <span className="signal-eyebrow mono">OVERVIEW</span>
            <div className="case-paragraphs">
              {project.extendedDescription.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>

          <div className="case-facts-col">
            <dl className="case-ruled-list">
              <div>
                <dt className="mono">제작자</dt>
                <dd>
                  {project.creator} ({project.creatorRole})
                </dd>
              </div>
              <div>
                <dt className="mono">주소</dt>
                <dd>
                  <a href={project.externalUrl} target="_blank" rel="noopener noreferrer">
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

            {project.honestNotes && (
              <p className="case-marginalia mono">{project.honestNotes[0]}</p>
            )}
          </div>
        </div>
      </section>

      <NextWorkCurtain nextProject={nextProject} onNavigate={onNavigate} />

      <ProjectLightbox
        projectTitle={project.title}
        screenshots={project.screenshots}
        activeIndex={selectedShot}
        open={lightboxOpen}
        polarity="dark"
        onSelectIndex={handleSelectShot}
        onClose={() => setLightboxOpen(false)}
      />
    </article>
  );
}

/* ============================================================================
   EXHIBITION 02 — ASTERISM WRITE (Optical Precision: Warm Chalk × Mineral Cobalt)
   Creator: 안성주
   ============================================================================ */
function AsterismExhibitionPage({
  project,
  nextProject,
  sharedSlug,
  onNavigate,
}: ExhibitionPageProps) {
  const [selectedShot, setSelectedShot] = useState(0);
  const [pulseToken, setPulseToken] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const primaryCtaRef = useMagneticSignal<HTMLAnchorElement>(6);
  const currentShot = project.screenshots[selectedShot] ?? project.screenshots[0];
  const isTallPdf = currentShot.height > currentShot.width;

  const handleSelectShot = (idx: number) => {
    const len = project.screenshots.length;
    const safe = ((idx % len) + len) % len;
    setSelectedShot(safe);
    setPulseToken((n) => n + 1);
  };

  return (
    <article className="case-exhibition case-exhibition--asterism">
      <section className="asterism-case-hero">
        <div className="container">
          <div className="case-topbar case-topbar--light mono">
            <button
              type="button"
              className="case-back-btn case-back-btn--light"
              onClick={() => onNavigate('/', { sharedSlug: project.slug })}
            >
              ← SONA 홈
            </button>
            <span>WORK {project.indexLabel} / 02</span>
            <span>
              {project.creator} · {project.status}
            </span>
          </div>

          <div className="asterism-case-spread">
            <div className="asterism-case-spread__brand">
              <h1 className="sr-only">{project.title}</h1>
              {project.artwork.wordmarkSrc && (
                <img
                  src={project.artwork.wordmarkSrc}
                  alt={project.artwork.wordmarkAlt ?? project.title}
                  width={380}
                  height={126}
                  className="asterism-case-wordmark"
                />
              )}
              <p className="asterism-case-tagline">{project.tagline}</p>
            </div>

            <div className="asterism-case-spread__meta">
              <dl className="asterism-spec-rail">
                <div>
                  <dt className="mono">제작자</dt>
                  <dd>{project.creator}</dd>
                </div>
                <div>
                  <dt className="mono">상태</dt>
                  <dd>{project.status}</dd>
                </div>
                <div>
                  <dt className="mono">주소</dt>
                  <dd>
                    <a href={project.externalUrl} target="_blank" rel="noopener noreferrer">
                      {project.externalUrl.replace(/^https?:\/\//, '')} ↗
                    </a>
                  </dd>
                </div>
              </dl>

              <div className="case-actions">
                <a
                  ref={primaryCtaRef}
                  href={project.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn--asterism-primary magnetic-target"
                >
                  <span>{project.externalLabel}</span>
                  <span aria-hidden="true">↗</span>
                </a>
                {project.secondaryLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--outline-dark"
                  >
                    <span>{link.label}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="proof-viewer">
            <div className="proof-viewer__top">
              <div className="proof-viewer__tabs" role="tablist" aria-label="편집기 화면 선택">
                {project.screenshots.map((shot, idx) => (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === selectedShot}
                    className={`proof-tab ${idx === selectedShot ? 'is-active' : ''}`}
                    onClick={() => handleSelectShot(idx)}
                  >
                    <span className="mono">FIG. 0{idx + 1}</span>
                    <strong>{shot.label}</strong>
                    <small>{shot.badge}</small>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="proof-expand-btn mono"
                onClick={() => setLightboxOpen(true)}
              >
                EXPAND +
              </button>
            </div>

            <figure
              className={`proof-viewer__plate ${isTallPdf ? 'is-tall' : ''}`}
              style={
                sharedSlug === project.slug
                  ? { viewTransitionName: `project-plate-${project.slug}` }
                  : undefined
              }
            >
              <WaveRevealImage
                src={currentShot.src}
                alt={currentShot.alt}
                revealKey={currentShot.id}
                width={currentShot.width}
                height={currentShot.height}
                tone="asterism"
                className="proof-viewer__media"
              />
              <figcaption className="proof-viewer__caption">
                <span className="mono">
                  FIG. 0{selectedShot + 1} · {currentShot.badge}
                </span>
                <span>{currentShot.caption}</span>
              </figcaption>
            </figure>

            <div className="case-wave-panel case-wave-panel--asterism" aria-hidden="true">
              <SonaWaveCanvas variant="asterism" pulseToken={pulseToken} />
              <span className="case-wave-panel__label mono">OPTICAL SLATE BASIN · INTERACTIVE</span>
            </div>
          </div>
        </div>
      </section>

      <section className="case-editorial-band case-editorial-band--asterism">
        <div className="container">
          {project.formatIcons && (
            <div className="swiss-format-section">
              <div className="swiss-format-section__head">
                <span className="signal-eyebrow mono">SUPPORTED FORMATS</span>
                <p className="mono">RUST / WASM · {project.creatorRole}</p>
              </div>
              <div className="swiss-format-grid">
                {project.formatIcons.map((fmt) => (
                  <div key={fmt.code} className="swiss-format-cell">
                    <img src={fmt.src} alt={`${fmt.code} 아이콘`} width={38} height={38} />
                    <div>
                      <strong className="mono">{fmt.code}</strong>
                      <span>{fmt.note}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="case-editorial-grid">
            <div>
              <span className="signal-eyebrow mono">OVERVIEW</span>
              <div className="case-paragraphs">
                {project.extendedDescription.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </div>

            <div className="case-facts-col">
              <dl className="case-ruled-list">
                <div>
                  <dt className="mono">제작자</dt>
                  <dd>
                    {project.creator} ({project.creatorRole})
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

              {project.honestNotes && project.honestNotes.length > 0 && (
                <div className="asterism-marginalia">
                  <span className="mono">참고 · 1.0.0-RC.1</span>
                  <ul>
                    {project.honestNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <NextWorkCurtain nextProject={nextProject} onNavigate={onNavigate} />

      <ProjectLightbox
        projectTitle={project.title}
        screenshots={project.screenshots}
        activeIndex={selectedShot}
        open={lightboxOpen}
        polarity="light"
        onSelectIndex={handleSelectShot}
        onClose={() => setLightboxOpen(false)}
      />
    </article>
  );
}

function NextWorkCurtain({
  nextProject,
  onNavigate,
}: {
  nextProject: ProjectEntry;
  onNavigate: (to: string, options?: NavigateOptions) => void;
}) {
  return (
    <section
      className={`next-curtain next-curtain--${nextProject.id}`}
      aria-label="다음 작품으로 이동"
    >
      <button
        type="button"
        className="next-curtain__trigger"
        onClick={() => onNavigate(`/works/${nextProject.slug}`)}
      >
        <div className="container next-curtain__inner">
          <div className="next-curtain__meta mono">
            <span>NEXT WORK · {nextProject.indexLabel}</span>
            <span>{nextProject.creator}</span>
          </div>
          <div className="next-curtain__row">
            <h2 className="next-curtain__title">{nextProject.title}</h2>
            <span className="next-curtain__arrow" aria-hidden="true">
              →
            </span>
          </div>
          <p className="next-curtain__sub">{nextProject.tagline}</p>
        </div>
      </button>
    </section>
  );
}
