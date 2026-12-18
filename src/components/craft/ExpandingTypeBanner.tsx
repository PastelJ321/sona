import { useEffect, useRef } from 'react';
import type { ProjectRecord } from '../../data/projects/schema';
import { prefersReducedMotion } from '../../motion/SignalMotion';

interface ExpandingTypeBannerProps {
  projects: readonly ProjectRecord[];
  onOpenProject: (slug: string, options?: { sharedSlug?: string }) => void;
}

/**
 * Adapts Codrops "On-Scroll Expanding Image Animation within Typography".
 * Inline archival apertures embedded directly inside a Korean editorial statement
 * expand horizontally as the user scrolls from the Fluid Hero into the Paper Exhibition,
 * smoothly parting adjacent typography and doubling as direct interactive doorways to works.
 */
export function ExpandingTypeBanner({ projects, onOpenProject }: ExpandingTypeBannerProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      el.style.setProperty('--expand-p', '1');
      return;
    }

    let rafId = 0;
    const sync = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = Math.max(1, window.innerHeight);
      // 0 when entering bottom, 1 when comfortably in middle-upper viewport
      const raw = (vh * 0.92 - rect.top) / (vh * 0.62);
      const p = Math.max(0, Math.min(1, raw));
      const eased = p * p * (3 - 2 * p);
      el.style.setProperty('--expand-p', eased.toFixed(4));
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
  }, []);

  const pick = (idx: number) => projects[idx % Math.max(1, projects.length)];
  const p0 = pick(0);
  const p1 = pick(1);
  const p2 = pick(2);
  const insert = projects[3];

  const renderAperture = (project: ProjectRecord | undefined, shapeClass: string) => {
    if (!project) return null;
    const cover = project.artwork?.coverSrc ?? project.screenshots[0]?.src;
    return (
      <button
        type="button"
        className={`inline-type-aperture ${shapeClass}`}
        onClick={() => onOpenProject(project.slug, { sharedSlug: project.slug })}
        aria-label={`${project.title} 작품 전시 바로 보기`}
      >
        {cover ? (
          <img src={cover} alt="" loading="lazy" decoding="async" />
        ) : (
          <span
            className="inline-type-aperture__typo mono"
            style={{ background: project.presentation.palette.accent }}
          >
            {project.indexLabel}
          </span>
        )}
        <span className="inline-type-aperture__tag mono">{project.shortTitle}</span>
      </button>
    );
  };

  return (
    <div ref={sectionRef} className="expanding-type-banner">
      <p className="expanding-type-banner__sentence">
        <span className="expanding-type-word">코드로</span>
        {renderAperture(p0, 'inline-type-aperture--pill')}
        <span className="expanding-type-word">만들고,</span>
        <span className="expanding-type-word">손으로</span>
        {renderAperture(p1, 'inline-type-aperture--arch')}
        <span className="expanding-type-word">펼치는</span>
        <span className="expanding-type-word">소나의</span>
        {renderAperture(p2, 'inline-type-aperture--ticket')}
        <span className="expanding-type-word">전시실.</span>
      </p>
      {insert?.artwork?.posterSrc && (
        <button
          type="button"
          className="folio-insert"
          onClick={() => onOpenProject(insert.slug)}
          aria-label={insert.title + ' 상세 전시 보기'}
        >
          <img src={insert.artwork.posterSrc} alt="" loading="lazy" />
          <span className="mono">
            {insert.indexLabel} / {insert.title} ↗
          </span>
        </button>
      )}
    </div>
  );
}
