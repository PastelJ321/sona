import { letters } from '../design/signal';
import { useState } from 'react';
import { CLUB_INFO } from '../data/club';
import { PROJECTS } from '../data/projects/registry';
import type { NavigateOptions } from '../lib/router';
import { SonaBrandMark } from './SonaBrandMark';

interface SiteFooterProps {
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

const WORDMARK_LETTERS = [
  { char: 'S', tilt: -3.2, bg: '#FFFCF4', ink: '#213E50', accent: '#72B5CA' },
  { char: 'O', tilt: 2.1, bg: '#D8EFF5', ink: '#213E50', accent: '#397E9B' },
  { char: 'N', tilt: -1.8, bg: '#F7E7C4', ink: '#213E50', accent: '#E5AC79' },
  { char: 'A', tilt: 2.8, bg: '#F5DDD8', ink: '#213E50', accent: '#E7A29A' },
] as const;

/**
 * Curated Footer Signature — Paper Cut-Out SONA Wordmark Assembly + Ribbon Hairline.
 * Keeps one focused craft composition rather than stacking competing effects,
 * while preserving QuadraJ hosting partner attribution and dynamic registry links.
 */
export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const [aligned, setAligned] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  return (
    <footer className="site-footer">
      <div className="site-footer__deckle" aria-hidden="true" />

      <div className="container site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <div className="site-footer__logo-row">
              <SonaBrandMark size={30} />
              <div>
                <strong className="site-footer__title">{CLUB_INFO.name}</strong>
                <span className="site-footer__affil">{CLUB_INFO.affiliation}</span>
              </div>
            </div>
            <p className="site-footer__desc">{CLUB_INFO.shortLine}</p>
            <p className="site-footer__notice">{CLUB_INFO.integrityNotice}</p>
          </div>

          <div className="site-footer__columns">
            <div className="site-footer__col">
              <h2 className="site-footer__heading mono">EXHIBITION</h2>
              <ul>
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/');
                    }}
                  >
                    전시실 홈
                  </a>
                </li>
                <li>
                  <a
                    href="/archive"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/archive');
                    }}
                  >
                    전체 작품 기록 ({PROJECTS.length})
                  </a>
                </li>
                <li>
                  <a
                    href="/about"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/about');
                    }}
                  >
                    소나 동아리 소개
                  </a>
                </li>
              </ul>
            </div>

            <div className="site-footer__col">
              <h2 className="site-footer__heading mono">WORKS</h2>
              <ul>
                {PROJECTS.slice(0,12).map((project) => (
                  <li key={project.id}>
                    <a
                      href={`/works/${project.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/works/${project.slug}`, { sharedSlug: project.slug });
                      }}
                    >
                      <span>{project.title}</span>
                      <span className="site-footer__creator mono"> · {project.creatorDisplay} →</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="site-footer__col">
              <h2 className="site-footer__heading mono">HOSTING</h2>
              <a
                href={CLUB_INFO.hostPartner.url}
                target="_blank"
                rel="noopener noreferrer"
                className="partner-link"
              >
                <img
                  src={CLUB_INFO.hostPartner.logoSrc}
                  alt="QuadraJ"
                  width={20}
                  height={21}
                  loading="lazy"
                />
                <span className="partner-link__text">
                  <strong>{CLUB_INFO.hostPartner.name} ↗</strong>
                  <small>{CLUB_INFO.hostPartner.note}</small>
                </span>
              </a>
              <p className="site-footer__domain mono">sona.quadraj.com</p>
            </div>
          </div>
        </div>

        {/* Single Signature Footer Composition: Paper Cut-Out Wordmark Aligning Along Ribbon Curve */}
        <div
          className={`site-footer__wordmark-stage ${aligned ? 'is-aligned' : ''}`}
          onPointerEnter={() => setAligned(true)}
          onPointerLeave={() => setAligned(false)}
        >
          <svg
            className="site-footer__ribbon-line"
            viewBox="0 0 920 90"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M6 54 C 148 16, 286 82, 460 44 C 632 8, 766 74, 914 34"
              stroke="url(#footer-ribbon-grad)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient
                id="footer-ribbon-grad"
                x1="0"
                y1="45"
                x2="920"
                y2="45"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#72B5CA" stopOpacity="0.2" />
                <stop offset="38%" stopColor="#397E9B" stopOpacity="0.72" />
                <stop offset="72%" stopColor="#E7A29A" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#EDD16F" stopOpacity="0.3" />
              </linearGradient>
            </defs>
          </svg>

          <button
            type="button"
            className="site-footer__cutout-wordmark"
            onClick={() => setAligned((v) => !v)}
            aria-label="SONA 종이 글자 정렬 전환"
          >
            {WORDMARK_LETTERS.map((item, idx) => (
              <span
                key={item.char}
                className="site-footer__letter-tile"
                style={{
                  backgroundColor: item.bg,
                  color: item.ink,
                  borderBottomColor: item.accent,
                  transform: aligned ? 'rotate(0deg) translateY(0px)' : `rotate(${item.tilt}deg)`,
                }}
              >
                <svg viewBox={`${[0, 95, 207, 306][idx]} 0 ${[96, 109, 99, 117][idx]} 100`} aria-hidden>
                  <path fill="currentColor" fillRule="evenodd" d={letters[idx]} />
                </svg>
              </span>
            ))}
          </button>

          <div className="site-footer__bottom-bar">
            <p className="mono">SONA · A PLAYFUL CURRENT · YANGIL HIGH SCHOOL CODING CLUB · 2026</p>
            <button type="button" className="site-footer__top-btn mono" onClick={scrollToTop}>
              <span>TOP ↑</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
