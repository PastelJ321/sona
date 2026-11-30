import { useRef, useState } from 'react';
import { SonaWaveCanvas, type WaveAccentMood } from '../components/SonaWaveCanvas';
import { WaveRevealImage } from '../components/WaveRevealImage';
import { PROJECTS, getProjectBySlug, type ProjectEntry } from '../data/projects';
import { useMagneticSignal } from '../motion/SignalMotion';

interface ProjectDetailPageProps {
  slug: string;
  onNavigate: (to: string, options?: { hash?: string }) => void;
}

export function ProjectDetailPage({ slug, onNavigate }: ProjectDetailPageProps) {
  const project = getProjectBySlug(slug) ?? PROJECTS[0];
  const nextProject =
    PROJECTS[(PROJECTS.findIndex((p) => p.id === project.id) + 1) % PROJECTS.length];

  if (project.id === 'asterism-write') {
    return (
      <AsterismExhibitionPage
        key={project.id}
        project={project}
        nextProject={nextProject}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <ArcadeExhibitionPage
      key={project.id}
      project={project}
      nextProject={nextProject}
      onNavigate={onNavigate}
    />
  );
}

interface ExhibitionPageProps {
  project: ProjectEntry;
  nextProject: ProjectEntry;
  onNavigate: (to: string, options?: { hash?: string }) => void;
}

const ARCADE_WAVE_MOODS: WaveAccentMood[] = ['arcade', 'arcade-mint', 'arcade-yellow'];

/* ============================================================================
   EXHIBITION 01 — SEOJUN ARCADE (Chromatic Pulse & Tactile Switches, Creator: 염서준)
   ============================================================================ */
function ArcadeExhibitionPage({ project, nextProject, onNavigate }: ExhibitionPageProps) {
  const [selectedShot, setSelectedShot] = useState(0);
  const [pulseToken, setPulseToken] = useState(0);
  const primaryCtaRef = useMagneticSignal<HTMLAnchorElement>(6);
  const currentShot = project.screenshots[selectedShot] ?? project.screenshots[0];
  const activeMood = ARCADE_WAVE_MOODS[selectedShot] ?? 'arcade';

  const handleSelectShot = (idx: number) => {
    setSelectedShot(idx);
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
              onClick={() => onNavigate('/')}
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

          {/* Live Chromatic Pulse Wavefield Strip reacting to game switches */}
          <div className="case-wave-strip case-wave-strip--arcade" aria-hidden="true">
            <SonaWaveCanvas
              variant="arcade"
              accentMood={activeMood}
              pulseToken={pulseToken}
            />
          </div>

          <div className="arcade-cinema">
            <div className="arcade-cinema__frame">
              <div className="arcade-cinema__chrome mono">
                <span>SCREEN · {currentShot.badge}</span>
                <span>{project.externalUrl.replace(/^https?:\/\//, '')}</span>
              </div>
              <div className="arcade-cinema__viewport">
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

            <div className="arcade-cinema__switcher" role="tablist" aria-label="오락실 화면 선택">
              {project.screenshots.map((shot, idx) => (
                <button
                  key={shot.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === selectedShot}
                  className={`arcade-switch-btn arcade-switch-btn--${idx} ${
                    idx === selectedShot ? 'is-active' : ''
                  }`}
                  onClick={() => handleSelectShot(idx)}
                >
                  <span className="mono">
                    0{idx + 1} · {shot.badge}
                  </span>
                  <strong>{shot.label}</strong>
                </button>
              ))}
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
                  className={`game-poster game-poster--${idx === 0 ? 'mint' : 'yellow'}`}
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
    </article>
  );
}

/* ============================================================================
   EXHIBITION 02 — ASTERISM WRITE (Paper, Glass & Quiet Daylight, Creator: 안성주)
   ============================================================================ */
function AsterismExhibitionPage({ project, nextProject, onNavigate }: ExhibitionPageProps) {
  const [selectedShot, setSelectedShot] = useState(0);
  const [pulseToken, setPulseToken] = useState(0);
  const [paperHover, setPaperHover] = useState<{ curl: number; glintX: number }>({
    curl: 0,
    glintX: 50,
  });
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  const primaryCtaRef = useMagneticSignal<HTMLAnchorElement>(6);
  const currentShot = project.screenshots[selectedShot] ?? project.screenshots[0];
  const isTallPdf = currentShot.height > currentShot.width;

  const handleSelectShot = (idx: number) => {
    const len = project.screenshots.length;
    const safe = ((idx % len) + len) % len;
    setSelectedShot(safe);
    setPulseToken((n) => n + 1);
  };

  const handlePlatePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    // Corner lift intensifies naturally as cursor nears top-right corner of the proof sheet
    const cornerProx = Math.pow(nx, 1.4) * Math.pow(1 - ny, 1.2);
    setPaperHover({ curl: Math.min(1, 0.22 + cornerProx * 0.95), glintX: nx * 100 });
  };

  const handlePlatePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
  };

  const handlePlatePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      handleSelectShot(selectedShot + (dx < 0 ? 1 : -1));
    }
  };

  return (
    <article className="case-exhibition case-exhibition--asterism">
      <section className="asterism-case-hero">
        <div className="container">
          <div className="case-topbar case-topbar--light mono">
            <button
              type="button"
              className="case-back-btn case-back-btn--light"
              onClick={() => onNavigate('/')}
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

          {/* Quiet Daylight Porcelain-Sea-Glass Wave Ribbon */}
          <div className="case-wave-strip case-wave-strip--asterism" aria-hidden="true">
            <SonaWaveCanvas variant="asterism" pulseToken={pulseToken} />
          </div>

          <div className="proof-viewer">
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

            <figure
              className={`proof-viewer__plate ${isTallPdf ? 'is-tall' : ''}`}
              onDragStart={(e) => e.preventDefault()}
              onPointerMove={handlePlatePointerMove}
              onPointerLeave={() => setPaperHover({ curl: 0, glintX: 50 })}
              onPointerDown={handlePlatePointerDown}
              onPointerUp={handlePlatePointerUp}
              style={
                {
                  '--paper-curl': paperHover.curl.toFixed(3),
                  '--glass-glint-x': `${paperHover.glintX.toFixed(1)}%`,
                } as React.CSSProperties
              }
            >
              <div className="proof-viewer__paper-corner" aria-hidden="true" />
              <div className="proof-viewer__glass-band" aria-hidden="true" />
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
    </article>
  );
}

function NextWorkCurtain({
  nextProject,
  onNavigate,
}: {
  nextProject: ProjectEntry;
  onNavigate: (to: string, options?: { hash?: string }) => void;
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
