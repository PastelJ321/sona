import { useEffect } from 'react';
import type { ProjectScreenshot } from '../data/projects/schema';

interface ProjectLightboxProps {
  projectTitle: string;
  screenshots: ProjectScreenshot[];
  activeIndex: number;
  open: boolean;
  onSelectIndex: (idx: number) => void;
  onClose: () => void;
}

/**
 * Optical Glass Full-Resolution Screenshot Lightbox — SONA 4.0.
 * Preserves sharp undistorted Korean UI & pixel-art readability with keyboard controls (Esc, ←, →).
 */
export function ProjectLightbox({
  projectTitle,
  screenshots,
  activeIndex,
  open,
  onSelectIndex,
  onClose,
}: ProjectLightboxProps) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    const close = document.querySelector<HTMLButtonElement>('.lightbox__close');
    close?.focus({ preventScroll: true });
    const trap = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const nodes = document.querySelectorAll<HTMLButtonElement>('.lightbox button');
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === close) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        close?.focus();
      }
    };
    document.addEventListener('keydown', trap);
    return () => {
      document.removeEventListener('keydown', trap);
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => {
    if (!open || screenshots.length === 0) return;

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
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${projectTitle} 원화 스크린샷 확대 보기`}
      onClick={onClose}
    >
      <div className="lightbox__panel" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox__header mono">
          <div className="lightbox__meta">
            <strong>{projectTitle}</strong>
            <span>·</span>
            <span>
              {String(activeIndex + 1).padStart(2, '0')} / {String(screenshots.length).padStart(2, '0')}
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
                {String(idx + 1).padStart(2, '0')} {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
