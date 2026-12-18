import { useState, type CSSProperties } from 'react';
import { ClayStudioTray } from '../components/craft/ClayStudioTray';
import { KineticCollageHeading } from '../components/craft/KineticCollageHeading';
import { CLUB_INFO, CLUB_PILLARS } from '../data/club';
import { CREATOR_LIST } from '../data/creators';
import { PROJECTS } from '../data/projects/registry';
import { letters } from '../design/signal';
import type { NavigateOptions } from '../lib/router';

interface AboutPageProps {
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

const CREATOR_ACCENTS = ['#163E94', '#F0C74B', '#FC7953', '#4EB8A6'] as const;

/**
 * SONA About Page — Yangil High School Coding Club Identity.
 *
 * 4 Editorial Acts uniting SONA's full material language:
 * - ACT I   (WHO WE ARE): Large Korean cutout headline, real club introduction,
 *           and depth-layered canonical glass ribbon weaving behind & in front of
 *           a cobalt color field and sunlit water collage plate.
 * - ACT II  (IMAGINE · CREATE · SHARE): Tactile 3-panel folding paper pamphlet
 *           with independent print palettes and geometric craft graphics.
 * - ACT III (OUR WORKS & CREATORS): Editorial poster spread of all exhibited works
 *           paired with the 4 exhibiting creators and archive links.
 * - ACT IV  (CLOSING): Canonical glass ribbon crest leading into the interactive
 *           matte clay studio desk and clean exhibition navigation.
 */
export function AboutPage({ onNavigate }: AboutPageProps) {
  const [manifestoOpen, setManifestoOpen] = useState(true);

  return (
    <div className="about-studio">
      {/* =====================================================================
          ACT I — WHO WE ARE (Editorial Type + Layered Canonical Glass Ribbon)
          ===================================================================== */}
      <section className="about-studio-hero">
        <div className="container">
          <div className="paper-opener__bar mono">
            <span>ABOUT · SONA</span>
            <span>양일고등학교 코딩동아리</span>
          </div>

          <div className="about-opener-stage">
            <div className="about-studio-hero__copy">
              <span className="paper-eyebrow mono">SONA · YANGIL HIGH SCHOOL</span>
              <KineticCollageHeading
                as="h1"
                text={CLUB_INFO.headline}
                variant="cutout"
                accentIndices={[0, 1, 15, 16]}
                accentColor="#F4D35E"
                className="about-studio-hero__title"
              />
              <p className="about-studio-hero__lead">{CLUB_INFO.aboutLead}</p>
              {CLUB_INFO.aboutParagraphs.map((paragraph, idx) => (
                <p key={idx} className="about-studio-hero__sub">
                  {paragraph}
                </p>
              ))}
            </div>

            {/* Sculptural Depth Composition: Cobalt Field + Water Plate + Canonical Glass Ribbon (Back & Front) */}
            <div className="about-ribbon-sculpture" aria-hidden="true">
              <div className="about-collage__cobalt">
                <span className="about-collage__cobalt-tag mono">YANGIL CODING CLUB</span>
                <svg className="about-collage__wordmark" viewBox="0 0 424 100">
                  {letters.map((d, i) => (
                    <path key={i} d={d} fill="currentColor" fillRule="evenodd" />
                  ))}
                </svg>
              </div>

              {/* Layer 2: Trailing canonical echo strand passes BEHIND the tilted water/paper plate */}
              <img
                src="/assets/print/ribbon-about-echo.webp"
                alt=""
                className="about-ribbon__layer about-ribbon__layer--back"
                decoding="async"
              />

              {/* Layer 3: Sunlit water refraction plate + editorial scale colophon slip */}
              <div className="about-collage__water-card">
                <span className="about-collage__tape" />
                <img
                  src="/assets/print/water-caustic-swatch.webp"
                  alt=""
                  className="about-collage__water-img"
                  decoding="async"
                />
                <div className="about-collage__water-cap mono">
                  <span>SONA</span>
                  <span>2026 · {String(PROJECTS.length).padStart(2, '0')} WORKS</span>
                </div>
              </div>

              <div className="about-collage__scrap mono">
                <span>GAMES</span>
                <span>·</span>
                <span>SOFTWARE</span>
              </div>

              {/* Layer 4: Primary canonical optical glass ribbon sweeps IN FRONT of the paper & cobalt layers */}
              <img
                src="/assets/print/ribbon-about-primary.webp"
                alt=""
                className="about-ribbon__layer about-ribbon__layer--front"
                decoding="async"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT II — IMAGINE, CREATE, SHARE (Tactile 3-Panel Printed Paper Pamphlet)
          ===================================================================== */}
      <section className="about-manifesto-band" aria-labelledby="manifesto-heading">
        <div className="container">
          <div className="about-manifesto__head">
            <div>
              <span className="paper-eyebrow mono">IMAGINE · CREATE · SHARE</span>
              <h2 id="manifesto-heading">상상하고, 만들고, 나누다</h2>
            </div>
            <button
              type="button"
              className="paper-exhibit__toggle mono"
              aria-expanded={manifestoOpen}
              onClick={() => setManifestoOpen((v) => !v)}
            >
              <span>{manifestoOpen ? '안내지 접기' : '안내지 펼치기'}</span>
              <span aria-hidden="true">{manifestoOpen ? '−' : '+'}</span>
            </button>
          </div>

          <div className={`about-pamphlet ${manifestoOpen ? 'is-open' : 'is-folded'}`}>
            {CLUB_PILLARS.map((pillar, idx) => {
              const posClass =
                idx === 0
                  ? 'about-pamphlet__panel--left'
                  : idx === 1
                    ? 'about-pamphlet__panel--center'
                    : 'about-pamphlet__panel--right';
              return (
                <article
                  key={pillar.en}
                  className={`about-pamphlet__panel ${posClass} about-pamphlet__panel--${pillar.tone}`}
                >
                  <div className="about-pamphlet__art" aria-hidden="true">
                    {pillar.tone === 'imagine' && (
                      <svg viewBox="0 0 240 88" fill="none">
                        <rect x="8" y="10" width="96" height="66" rx="2" fill="#F2C84B" />
                        <circle cx="152" cy="44" r="32" fill="#FC7953" />
                        <path
                          d="M56 22L63 39L80 44L63 49L56 66L49 49L32 44L49 39Z"
                          fill="#102E45"
                        />
                        <path
                          d="M116 66C146 22 182 22 224 58"
                          stroke="#102E45"
                          strokeWidth="3"
                          strokeDasharray="6 5"
                        />
                      </svg>
                    )}
                    {pillar.tone === 'create' && (
                      <svg viewBox="0 0 240 88" fill="none">
                        <rect x="10" y="12" width="138" height="64" rx="2" fill="#163E94" />
                        <rect x="128" y="24" width="98" height="52" rx="2" fill="#8CD7E8" />
                        <path d="M46 31L30 44L46 57" stroke="#FFFCF4" strokeWidth="4" strokeLinecap="square" />
                        <path d="M98 31L114 44L98 57" stroke="#F4D35E" strokeWidth="4" strokeLinecap="square" />
                        <path d="M78 27L66 61" stroke="#FFFCF4" strokeWidth="3.5" />
                        <line x1="146" y1="42" x2="206" y2="42" stroke="#102E45" strokeWidth="3" />
                        <line x1="146" y1="54" x2="190" y2="54" stroke="#102E45" strokeWidth="3" />
                      </svg>
                    )}
                    {pillar.tone === 'share' && (
                      <svg viewBox="0 0 240 88" fill="none">
                        <rect
                          x="18"
                          y="18"
                          width="82"
                          height="56"
                          transform="rotate(-4 18 18)"
                          fill="#88DFC3"
                        />
                        <rect
                          x="84"
                          y="14"
                          width="84"
                          height="58"
                          transform="rotate(3 84 14)"
                          fill="#FFFCF4"
                          stroke="#102E45"
                          strokeWidth="2.5"
                        />
                        <rect
                          x="146"
                          y="22"
                          width="76"
                          height="52"
                          transform="rotate(-5 146 22)"
                          fill="#FC7953"
                        />
                        <circle cx="126" cy="43" r="11" fill="#163E94" />
                      </svg>
                    )}
                  </div>
                  <span className="mono about-pamphlet__num">
                    {pillar.num} — {pillar.en}
                  </span>
                  <h3>{pillar.ko}</h3>
                  <p>{pillar.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT III — OUR WORKS & CREATORS (Real Poster Collage + Exhibiting Creators)
          ===================================================================== */}
      <section className="about-creators-band" aria-labelledby="creators-heading">
        <div className="container">
          <div className="about-creators__head">
            <div>
              <span className="paper-eyebrow mono">WORKS &amp; CREATORS</span>
              <h2 id="creators-heading">우리가 만든 것들</h2>
              <p className="about-creators__note">{CLUB_INFO.creatorsNote}</p>
            </div>
            <button
              type="button"
              className="btn btn--paper-outline"
              onClick={() => onNavigate('/archive')}
            >
              <span>전체 작품 기록 ({PROJECTS.length})</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          {/* Editorial Collage Wall of Actual Exhibited Posters */}
          <div className="about-poster-wall" aria-label="전시 중인 소나 작품 포스터 모음">
            {PROJECTS.map((work, idx) => {
              const src = work.artwork?.posterSrc ?? work.artwork?.coverSrc ?? work.screenshots[0]?.src;
              const tilts = [-2.2, 1.4, -1.2, 2.1, 1.6, -1.8, 1.1, -1.5];
              const tilt = tilts[idx % tilts.length];
              return (
                <button
                  key={work.id}
                  type="button"
                  className="about-poster-pin"
                  style={
                    {
                      '--pin-tilt': `${tilt}deg`,
                      '--pin-accent': work.presentation.palette.accent,
                      '--pin-paper': work.presentation.palette.paper,
                    } as CSSProperties
                  }
                  onClick={() => onNavigate(`/works/${work.slug}`, { sharedSlug: work.slug })}
                >
                  <span className="about-poster-pin__frame">
                    {src && <img src={src} alt="" decoding="async" />}
                  </span>
                  <span className="about-poster-pin__meta">
                    <span className="mono">{work.indexLabel}</span>
                    <strong>{work.shortTitle}</strong>
                    <small>{work.creatorDisplay}</small>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Exhibiting Creators Directory (4-column clean grid — zero redundant info box) */}
          <div className="about-creators__subhead">
            <span className="paper-eyebrow mono">EXHIBITING CREATORS</span>
            <h3>소나의 창작자들</h3>
          </div>

          <div className="creator-collage-grid creator-collage-grid--four">
            {CREATOR_LIST.map((creator, idx) => {
              const works = PROJECTS.filter((p) => p.creatorIds.includes(creator.id));
              const accent = CREATOR_ACCENTS[idx % CREATOR_ACCENTS.length];
              return (
                <article
                  key={creator.id}
                  className="creator-slip"
                  style={{ '--creator-accent': accent } as CSSProperties}
                >
                  <div className="creator-slip__head">
                    <span className="mono creator-slip__count">
                      {works.length} WORK{works.length > 1 ? 'S' : ''}
                    </span>
                    <span className="creator-slip__dot" aria-hidden="true" />
                  </div>
                  <h4 className="creator-slip__name">{creator.displayName}</h4>
                  {creator.roleNote && <p className="creator-slip__role">{creator.roleNote}</p>}

                  <ul className="creator-slip__works">
                    {works.map((work) => (
                      <li key={work.id}>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`/works/${work.slug}`, { sharedSlug: work.slug })
                          }
                        >
                          <span className="mono">{work.indexLabel}</span>
                          <strong>{work.title}</strong>
                          <span aria-hidden="true">→</span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className="creator-slip__filter mono"
                    onClick={() => onNavigate(`/archive?creator=${creator.id}`)}
                  >
                    작품 모아보기 →
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
          ACT IV — CLOSING (Canonical Glass Crest + Interactive Clay Studio)
          ===================================================================== */}
      <section className="about-closing-band" aria-labelledby="about-closing-heading">
        <div className="about-closing__ribbon-wrap" aria-hidden="true">
          <img
            src="/assets/print/ribbon-crest-detail.webp"
            alt=""
            decoding="async"
            className="about-closing__ribbon"
          />
        </div>

        <div className="container about-closing__grid">
          <div className="about-closing__copy">
            <span className="paper-eyebrow mono">SONA · 2026</span>
            <h2 id="about-closing-heading">직접 열어보고 경험해 보세요.</h2>
            <p className="about-closing__desc">
              부원들이 직접 기획하고 코드로 완성한 게임과 소프트웨어를 작품 기록에서 한눈에
              살펴볼 수 있습니다.
            </p>
            <div className="about-closing__actions">
              <button
                type="button"
                className="btn btn--paper-ink"
                onClick={() => onNavigate('/archive')}
              >
                <span>전체 작품 보기</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="btn btn--paper-outline"
                onClick={() => onNavigate('/')}
              >
                <span>전시실 홈</span>
              </button>
            </div>
            <p className="about-closing__notice">{CLUB_INFO.integrityNotice}</p>
          </div>

          <div className="about-closing__clay">
            <ClayStudioTray />
          </div>
        </div>
      </section>
    </div>
  );
}
