import type { CSSProperties } from 'react';
import type { ProjectRecord } from '../../data/projects/schema';

interface PaperPosterFallbackProps {
  project: ProjectRecord;
  compact?: boolean;
  className?: string;
}

/**
 * Typographic Paper Print Poster Fallback for projects registered without screenshots or cover artwork.
 * Never claims to be a gameplay capture — presents a refined handcrafted SONA exhibition poster
 * using the project's Presentation Config palette, index, creator credit, and category stamp.
 */
export function PaperPosterFallback({
  project,
  compact = false,
  className = '',
}: PaperPosterFallbackProps) {
  const { palette, typography } = project.presentation;

  return (
    <div
      className={`paper-poster-fallback ${compact ? 'is-compact' : ''} ${className}`.trim()}
      style={
        {
          '--pp-paper': palette.paper,
          '--pp-surface': palette.surface,
          '--pp-ink': palette.ink,
          '--pp-muted': palette.muted,
          '--pp-accent': palette.accent,
          '--pp-secondary': palette.secondary,
          '--pp-seal': palette.seal,
        } as CSSProperties
      }
      role="img"
      aria-label={`${project.title} — 이미지가 등록되지 않은 작품의 SONA 타이포그래피 포스터`}
    >
      <div className="paper-poster-fallback__grid-marks" aria-hidden="true">
        <span>+</span>
        <span>+</span>
      </div>

      <div className="paper-poster-fallback__top mono">
        <span>SONA PRINT · {project.indexLabel}</span>
        <span>{project.categoryEn}</span>
      </div>

      <div className="paper-poster-fallback__center">
        <span className="paper-poster-fallback__stamp mono">{typography.stampLabel}</span>
        <strong className="paper-poster-fallback__title">{project.title}</strong>
        <span className="paper-poster-fallback__en mono">{project.englishTitle}</span>
      </div>

      <div className="paper-poster-fallback__fold-corner" aria-hidden="true" />

      <div className="paper-poster-fallback__bottom mono">
        <span>{project.creatorDisplay}</span>
        <span>{project.year} · TYPOGRAPHIC POSTER</span>
      </div>
    </div>
  );
}
