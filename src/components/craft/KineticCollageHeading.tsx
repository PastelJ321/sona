import { useRef, useState } from 'react';
import { prefersReducedMotion } from '../../motion/SignalMotion';

interface KineticCollageHeadingProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  variant?: 'cutout' | 'sliced';
  accentIndices?: number[];
  accentColor?: string;
  className?: string;
  id?: string;
}

const SLICE_COUNT = 5;

/**
 * Editorial Collage & Kinetic Typography — Interaction Family D (KINETIC COLLAGE).
 *
 * Cycle 2 A11y Upgrade:
 * - Renders a genuine visible semantic `<h1/h2/h3 aria-label={text}>` wrapping `aria-hidden="true"`
 *   visual slices/tiles, so assistive technologies, landmark navigation, and automated a11y
 *   auditors detect the real visible heading cleanly while never stuttering per-letter!
 */
export function KineticCollageHeading({
  text,
  as = 'h2',
  variant = 'cutout',
  accentIndices = [],
  accentColor = 'var(--accent-coral)',
  className = '',
  id,
}: KineticCollageHeadingProps) {
  const wrapRef = useRef<HTMLHeadingElement | null>(null);
  const [pointerShift, setPointerShift] = useState(0);
  const [hovered, setHovered] = useState(false);

  const Tag = as;

  const handleMove = (e: React.PointerEvent<HTMLHeadingElement>) => {
    if (prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    setPointerShift(nx);
  };

  const handleLeave = () => {
    setHovered(false);
    setPointerShift(0);
  };

  if (variant === 'sliced') {
    return (
      <Tag
        ref={wrapRef}
        id={id}
        aria-label={text}
        className={`collage-heading collage-heading--sliced ${hovered ? 'is-active' : ''} ${className}`.trim()}
        onPointerEnter={() => setHovered(!prefersReducedMotion())}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
      >
        <span className="sliced-text-stage" aria-hidden="true">
          <span className="sliced-text-stage__ghost">{text}</span>
          {Array.from({ length: SLICE_COUNT }).map((_, idx) => {
            const leftPct = (idx / SLICE_COUNT) * 100;
            const rightPct = 100 - ((idx + 1) / SLICE_COUNT) * 100;
            const sign = idx % 2 === 0 ? -1 : 1;
            const offsetPx = hovered ? sign * (4 + idx * 1.6) + pointerShift * (idx - 2) * 3 : 0;
            return (
              <span
                key={idx}
                className="sliced-text-stage__strip"
                style={{
                  clipPath: `inset(-8% ${rightPct.toFixed(2)}% -8% ${leftPct.toFixed(2)}%)`,
                  transform: `translate3d(0, ${offsetPx.toFixed(2)}px, 0)`,
                }}
              >
                {text}
              </span>
            );
          })}
        </span>
      </Tag>
    );
  }

  const words: { chars: { char: string; globalIdx: number }[] }[] = [];
  let cursor = 0;
  for (const rawWord of text.split(' ')) {
    const chars = Array.from(rawWord).map((char) => {
      const item = { char, globalIdx: cursor };
      cursor++;
      return item;
    });
    words.push({ chars });
    cursor++;
  }

  return (
    <Tag
      ref={wrapRef}
      id={id}
      aria-label={text}
      className={`collage-heading collage-heading--cutout ${className}`.trim()}
      onPointerEnter={() => setHovered(!prefersReducedMotion())}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
    >
      <span className="cutout-line" aria-hidden="true">
        {words.map((word, wIdx) => (
          <span key={wIdx} className="cutout-word">
            {word.chars.map(({ char, globalIdx }) => {
              const isAccent = accentIndices.includes(globalIdx);
              const baseRot = isAccent ? -5 : 0;
              const shiftY = hovered ? Math.sin(globalIdx * 1.15 + pointerShift * 2.2) * 3.5 : 0;
              const rot = baseRot * 0.65 + (hovered ? pointerShift * 2.2 : 0);

              return (
                <span
                  key={globalIdx}
                  className={`cutout-tile ${isAccent ? 'is-accent' : ''}`}
                  style={{
                    backgroundColor: isAccent ? accentColor : undefined,
                    transform: `translate3d(0, ${shiftY.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`,
                  }}
                >
                  {char}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </Tag>
  );
}
