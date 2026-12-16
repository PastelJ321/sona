import { CLUB_INFO } from '../data/club';
import { PROJECTS } from '../data/projects';
import type { NavigateOptions } from '../lib/router';
import { useMagneticSignal } from '../motion/SignalMotion';
import { ResonantFieldSignature } from './ResonantFieldSignature';
import { SonaBrandMark } from './SonaBrandMark';

interface SiteFooterProps {
  onNavigate: (to: string, options?: NavigateOptions) => void;
}

/**
 * ACT VI — AFTERIMAGE (Nocturnal Matter Colophon).
 * Reinterprets SONA's daylight mineral horizon in deep nocturnal ink (#101A21 -> #142A35),
 * deep emerald reflection (#286A58), and a restrained champagne-light horizon line (#F3DBA5).
 */
export function SiteFooter({ onNavigate }: SiteFooterProps) {
  const topBtnRef = useMagneticSignal<HTMLButtonElement>(6);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };

  return (
    <footer className="site-footer">
      <div className="site-footer__horizon-line" aria-hidden="true" />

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
              <h2 className="site-footer__heading mono">INDEX</h2>
              <ul>
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/');
                    }}
                  >
                    홈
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
                    프로젝트 기록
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
                    소나 소개
                  </a>
                </li>
              </ul>
            </div>

            <div className="site-footer__col">
              <h2 className="site-footer__heading mono">WORKS</h2>
              <ul>
                {PROJECTS.map((project) => (
                  <li key={project.id}>
                    <a
                      href={`/works/${project.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(`/works/${project.slug}`);
                      }}
                    >
                      <span>{project.title}</span>
                      <span className="site-footer__creator mono"> · {project.creator} →</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="site-footer__col">
              <h2 className="site-footer__heading mono">HOST</h2>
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

        <div className="site-footer__monument">
          <div className="site-footer__wordmark-row">
            <span className="site-footer__wordmark" aria-hidden="true">
              SONA
            </span>
            <ResonantFieldSignature variant="footer" className="site-footer__signature" />
          </div>
          <div className="site-footer__bottom-bar">
            <p className="mono">SONA · RESONANT MATTER · YANGIL HIGH SCHOOL CODING CLUB · 2026</p>
            <button
              ref={topBtnRef}
              type="button"
              className="site-footer__top-btn mono magnetic-target"
              onClick={scrollToTop}
            >
              <span>TOP ↑</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
