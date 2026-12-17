import { useState } from 'react';
import { ClayStudioTray } from '../components/craft/ClayStudioTray';
import { KineticCollageHeading } from '../components/craft/KineticCollageHeading';
import { CLUB_INFO, getClubFacts } from '../data/club';
import { CREATOR_LIST } from '../data/creators';
import { PROJECTS } from '../data/projects/registry';
import type { NavigateOptions } from '../lib/router';

interface AboutPageProps {
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

/**
 * SONA 4.0 About Page — Handcrafted Paper & Clay Club Identity.
 *
 * Completely removes the 2D water ripple canvas of 3.0.
 * Features:
 * - Cut-out Korean collage headline
 * - Interactive 3-panel folding paper club manifesto sheet (Interaction Family C)
 * - Tactile squishable & draggable matte clay SONA letter studio tray (Interaction Family E)
 * - Real verified creators (염서준, 안성주, 최예진) & works index
 */
export function AboutPage({ onNavigate }: AboutPageProps) {
  const [manifestoOpen, setManifestoOpen] = useState(true);
  const facts = getClubFacts();

  return (
    <div className="about-studio">
      <section className="about-studio-hero">
        <div className="container">
          <div className="paper-opener__bar mono">
            <span>ABOUT · SONA COLLECTIVE</span>
            <span>양일고등학교 코딩동아리</span>
            <span>sona.quadraj.com</span>
          </div>

          <div className="about-studio-hero__grid">
            <div className="about-studio-hero__copy">
              <span className="paper-eyebrow mono">HANDMADE IMAGINATION</span>
              <KineticCollageHeading
                as="h1"
                text="손으로 빚고 코드로 펼치는 동아리."
                variant="cutout"
                accentIndices={[0, 7]}
                accentColor="var(--accent-sun)"
                className="about-studio-hero__title"
              />
              <p className="about-studio-hero__lead">{CLUB_INFO.aboutParagraphs[0]}</p>
              <p className="about-studio-hero__sub">{CLUB_INFO.aboutParagraphs[1]}</p>
            </div>

            {/* Interactive Matte Clay Desk (Interaction Family E) */}
            <div className="about-studio-hero__clay">
              <ClayStudioTray />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Foldable 3-Panel Paper Manifesto (Interaction Family C) */}
      <section className="about-manifesto-band" aria-labelledby="manifesto-heading">
        <div className="container">
          <div className="about-manifesto__head">
            <div>
              <span className="paper-eyebrow mono">FOLDED PAMPHLET</span>
              <h2 id="manifesto-heading">소나 전시실이 작동하는 방식</h2>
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
            <div className="about-pamphlet__panel about-pamphlet__panel--left">
              <span className="mono about-pamphlet__num">01 · INDEPENDENT</span>
              <h3>원본 주소 그대로 실행</h3>
              <p>
                소나는 모든 작품을 한 서버에 가두지 않습니다. 부원이 배포한 원본 웹 주소로 직접
                연결해 각자의 업데이트가 실시간으로 살아 있도록 둡니다.
              </p>
            </div>

            <div className="about-pamphlet__panel about-pamphlet__panel--center">
              <span className="mono about-pamphlet__num">02 · INDIVIDUALITY</span>
              <h3>한 지붕 아래 각자의 개성</h3>
              <p>
                픽셀 러너, 잠입 추리, 학교생활 시뮬레이션, 문서 편집기까지. 서로 다른 장르의 작품이
                소나의 종이·클레이 전시 문법 안에서 고유한 표정을 가집니다.
              </p>
            </div>

            <div className="about-pamphlet__panel about-pamphlet__panel--right">
              <span className="mono about-pamphlet__num">03 · SCALABLE ARCHIVE</span>
              <h3>계속 쌓이는 동아리 기록</h3>
              <p>
                새 작업물이 완성되면 데이터 레지스트리에 등록하는 것만으로 전시실, 아카이브 검색,
                제작자 분류에 즉시 반영되도록 설계했습니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Real Creators & Registered Works Collage Wall */}
      <section className="about-creators-band" aria-labelledby="creators-heading">
        <div className="container about-creators__layout">
          <div className="about-creators__main">
            <span className="paper-eyebrow mono">CREATORS &amp; WORKS · 2026</span>
            <h2 id="creators-heading">참여 부원과 등록 작품</h2>

            <div className="creator-collage-grid">
              {CREATOR_LIST.map((creator, idx) => {
                const works = PROJECTS.filter((p) => p.creatorIds.includes(creator.id));
                const accentColors = ['#EDD16F', '#72B5CA', '#E7A29A'];
                const accent = accentColors[idx % accentColors.length];
                return (
                  <article
                    key={creator.id}
                    className="creator-slip"
                    style={{ '--creator-accent': accent } as React.CSSProperties}
                  >
                    <div className="creator-slip__head">
                      <span className="mono creator-slip__count">
                        {works.length} WORK{works.length > 1 ? 'S' : ''}
                      </span>
                    </div>
                    <h3 className="creator-slip__name">{creator.displayName}</h3>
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
                      아카이브에서 모아보기 →
                    </button>
                  </article>
                );
              })}
            </div>
          </div>

          <aside className="about-facts-card">
            <span className="paper-eyebrow mono">CLUB INFORMATION</span>
            <dl className="about-facts-dl">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="mono">{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
              <div>
                <dt className="mono">호스팅 지원</dt>
                <dd>
                  <a
                    href={CLUB_INFO.hostPartner.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="about-partner-inline"
                  >
                    <img
                      src={CLUB_INFO.hostPartner.logoSrc}
                      alt="QuadraJ"
                      width={18}
                      height={19}
                    />
                    <span>QuadraJ ↗</span>
                  </a>
                </dd>
              </div>
            </dl>

            <p className="about-facts-card__notice">{CLUB_INFO.integrityNotice}</p>

            <div className="about-facts-card__actions">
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
          </aside>
        </div>
      </section>
    </div>
  );
}
