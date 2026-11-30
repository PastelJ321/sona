import { useState } from 'react';

interface WaveRevealImageProps {
  src: string;
  alt: string;
  revealKey: string;
  width?: number;
  height?: number;
  tone?: 'luminous' | 'arcade' | 'asterism';
  className?: string;
  loading?: 'eager' | 'lazy';
}

/**
 * Interaction G — SONA Wave Signature Image Reveal.
 * Replaces flat opacity/vertical wipes with a curved phase-wavefront optical reveal,
 * directional specular sheen sweep, and subtle pointer depth parallax.
 */
export function WaveRevealImage({
  src,
  alt,
  revealKey,
  width,
  height,
  tone = 'luminous',
  className = '',
  loading = 'eager',
}: WaveRevealImageProps) {
  const [shift, setShift] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setShift({ x: nx * 5, y: ny * 4 });
  };

  return (
    <div
      className={`wave-reveal wave-reveal--${tone} ${className}`.trim()}
      onPointerMove={handleMove}
      onPointerLeave={() => setShift({ x: 0, y: 0 })}
      style={
        {
          '--img-px': `${(-shift.x).toFixed(2)}px`,
          '--img-py': `${(-shift.y).toFixed(2)}px`,
          '--glint-x': `${(50 + shift.x * 7).toFixed(1)}%`,
        } as React.CSSProperties
      }
    >
      <img
        key={revealKey}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        draggable={false}
        className="wave-reveal__img"
      />
      <span key={`${revealKey}-sheen`} className="wave-reveal__sheen" aria-hidden="true" />
    </div>
  );
}
