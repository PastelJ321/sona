import { useRef, type CSSProperties } from 'react';
import type { GalleryTransitionKind, ProjectScreenshot } from '../../data/projects/schema';

interface PaperGalleryStageProps {
  shot: ProjectScreenshot;
  transitionKind: GalleryTransitionKind;
  sharedTransitionName?: string;
  onExpand?: () => void;
  onStep?: (n: number) => void;
}

/**
 * Tactile Paper-Craft Gallery Frame for Project Detail pages.
 * Replaces repetitive wave-ripple transitions with 4 distinct print/paper transitions:
 * - `paper-flip`: hinged book page turn from left spine
 * - `poster-unfold`: horizontal crease poster unfold
 * - `photo-slide`: printed card sliding into archival mount
 * - `collage-slice`: 4-strip sliced paper reassembly
 *
 * Once settled (~420ms), the screenshot rests 100% flat, crisp, and legible.
 */
export function PaperGalleryStage({
  shot,
  transitionKind,
  sharedTransitionName,
  onExpand,
  onStep,
}: PaperGalleryStageProps) {
  const start = useRef<number | null>(null);
  const isTall = shot.height > shot.width * 1.15;

  return (
    <div
      onPointerDown={(e) => {
        if (e.isPrimary && e.pointerType !== 'mouse') start.current = e.clientX;
      }}
      onPointerCancel={() => (start.current = null)}
      onPointerUp={(e) => {
        if (start.current === null || !e.isPrimary) return;
        const dx = e.clientX - start.current;
        if (Math.abs(dx) > 45) onStep?.(dx < 0 ? 1 : -1);
        start.current = null;
      }}
      className={`paper-gallery paper-gallery--${transitionKind} ${isTall ? 'is-tall' : ''}`}
      style={
        sharedTransitionName
          ? ({ viewTransitionName: sharedTransitionName } as CSSProperties)
          : undefined
      }
    >
      <div key={shot.id} className="paper-gallery__sheet">
        <img
          src={shot.src}
          alt={shot.alt}
          width={shot.width}
          height={shot.height}
          decoding="async"
          className="paper-gallery__img"
        />
        <span className="paper-gallery__crease" aria-hidden="true" />
      </div>

      {onExpand && (
        <button
          type="button"
          className="paper-gallery__expand glass-pill mono"
          onClick={onExpand}
          aria-label={`${shot.label} 원본 크기 확대 보기`}
        >
          <span>EXPAND +</span>
        </button>
      )}
    </div>
  );
}
