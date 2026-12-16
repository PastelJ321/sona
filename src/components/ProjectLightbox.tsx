import { useEffect } from 'react';
import type { ProjectScreenshot } from '../data/projects';

interface ProjectLightboxProps {
  projectTitle: string;
  screenshots: ProjectScreenshot[];
  activeIndex: number;
  open: boolean;
  polarity: 'dark' | 'light';
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
}

/**
 * Museum-Grade Full-Resolution Screenshot Inspection Lightbox.
 * Guarantees visitors can always inspect dense Korean UI & tall PDF captures completely undistorted,
 * razor-sharp, and accessible via keyboard (Escape, Left/Right arrows).
 */
export function ProjectLightbox({
  projectTitle,
  screenshots,
  activeIndex,
  open,
  polarity,
  onSelectIndex,
  onClose,
}: ProjectLightboxProps) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onSelectIndex((activeIndex + 1) % screenshots.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onSelectIndex((activeIndex - 1 + screenshots.length) % screenshots.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, activeIndex, screenshots.length, onClose, onSelectIndex]);

  if (!open) return null;
  const shot = screenshots[activeIndex] ?? screenshots[0];
  if (!shot) return null;

  return (
    <div
      className={`lightbox lightbox--${polarity}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${projectTitle} 원화 스크린샷 보기`}
      onClick={onClose}
    >
      <div className="lightbox__panel" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox__header mono">
          <div className="lightbox__meta">
            <span>{projectTitle}</span>
            <span>·</span>
            <span>
              0{activeIndex + 1} / 0{screenshots.length}
            </span>
            <span>·</span>
            <span>{shot.label}</span>
          </div>
          <button
            type="button"
            className="lightbox__close"
            onClick={onClose}
            aria-label="원화 보기 닫기"
          >
            CLOSE ×
          </button>
        </div>

        <div className="lightbox__stage">
          <img
            src={shot.src}
            alt={shot.alt}
            width={shot.width}
            height={shot.height}
            className="lightbox__img"
          />
        </div>

        <div className="lightbox__footer">
          <p className="lightbox__caption">{shot.caption}</p>
          <div className="lightbox__nav mono">
            {screenshots.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`lightbox__tab ${idx === activeIndex ? 'is-active' : ''}`}
                onClick={() => onSelectIndex(idx)}
              >
                0{idx + 1} {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
