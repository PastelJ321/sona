import { useEffect, useRef, useState } from 'react';
import type { ClayTokenShape } from '../../data/projects/schema';
import { prefersReducedMotion } from '../../motion/SignalMotion';
import { SpringValue } from '../../studio/SpringPhysics';

interface TactileClayTokenProps {
  shape: ClayTokenShape;
  color: string;
  label: string;
  glyph?: string;
  size?: number;
  draggable?: boolean;
  onSquish?: () => void;
  className?: string;
}

export function TactileClayToken({
  shape,
  color,
  label,
  glyph,
  size = 64,
  draggable = false,
  onSquish,
  className = '',
}: TactileClayTokenProps) {
  const keyTimer = useRef(0);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [pressCount, setPressCount] = useState(0);

  const scaleXSpring = useRef(new SpringValue(1, { stiffness: 260, damping: 12, mass: 0.75 }));
  const scaleYSpring = useRef(new SpringValue(1, { stiffness: 260, damping: 12, mass: 0.75 }));
  const rotSpring = useRef(new SpringValue(0, { stiffness: 180, damping: 11, mass: 0.9 }));
  const dragXSpring = useRef(new SpringValue(0, { stiffness: 140, damping: 14, mass: 1.0 }));
  const dragYSpring = useRef(new SpringValue(0, { stiffness: 140, damping: 14, mass: 1.0 }));

  const rafRef = useRef(0);
  const lastTsRef = useRef(0);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; pointerId: number }>({
    active: false,
    startX: 0,
    startY: 0,
    pointerId: -1,
  });

  const kickLoop = () => {
    if (prefersReducedMotion()) return;
    if (rafRef.current) return;
    lastTsRef.current = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.008, (now - lastTsRef.current) / 1000));
      lastTsRef.current = now;

      const sx = scaleXSpring.current.step(dt);
      const sy = scaleYSpring.current.step(dt);
      const rot = rotSpring.current.step(dt);
      const dx = dragXSpring.current.step(dt);
      const dy = dragYSpring.current.step(dt);

      const el = buttonRef.current;
      if (el) {
        el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      }

      const settled =
        !dragRef.current.active &&
        Math.abs(sx - 1) < 0.002 &&
        Math.abs(sy - 1) < 0.002 &&
        Math.abs(rot) < 0.05 &&
        Math.abs(dx) < 0.1 &&
        Math.abs(dy) < 0.1 &&
        Math.abs(scaleXSpring.current.velocity) < 0.01 &&
        Math.abs(scaleYSpring.current.velocity) < 0.01;

      if (settled) {
        if (el) el.style.transform = '';
        rafRef.current = 0;
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      clearTimeout(keyTimer.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const triggerSquish = (strength = 1) => {
    setPressCount((c) => c + 1);

    if (prefersReducedMotion()) return;

    // Volume-conserving clay compression: wider horizontally, shorter vertically
    scaleXSpring.current.setTarget(1.18 * strength);
    scaleYSpring.current.setTarget(0.82 / strength);
    rotSpring.current.impulse((Math.random() > 0.5 ? 1 : -1) * 42 * strength);
    kickLoop();
  };

  const releaseSquish = () => {
    if (prefersReducedMotion()) return;
    scaleXSpring.current.setTarget(1);
    scaleYSpring.current.setTarget(1);
    scaleXSpring.current.impulse(-1.4);
    scaleYSpring.current.impulse(1.6);
    dragXSpring.current.setTarget(0);
    dragYSpring.current.setTarget(0);
    rotSpring.current.setTarget(0);
    kickLoop();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    clearTimeout(keyTimer.current);
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--dent-x', ((e.clientX - rect.left) / rect.width) * 100 + '%');
    e.currentTarget.style.setProperty('--dent-y', ((e.clientY - rect.top) / rect.height) * 100 + '%');
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
    };
    if (draggable && e.pointerType !== 'touch') {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    triggerSquish(1.0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!draggable || !dragRef.current.active || e.pointerId !== dragRef.current.pointerId) return;
    const dx = Math.max(-42, Math.min(42, (e.clientX - dragRef.current.startX) * 0.65));
    const dy = Math.max(-36, Math.min(36, (e.clientY - dragRef.current.startY) * 0.65));
    dragXSpring.current.setTarget(dx);
    dragYSpring.current.setTarget(dy);
    rotSpring.current.setTarget(dx * 0.35);
    const stretch = Math.min(0.18, Math.hypot(dx, dy) / 220);
    scaleXSpring.current.setTarget(1 + stretch);
    scaleYSpring.current.setTarget(1 - stretch * 0.72);
    kickLoop();
  };

  const handlePointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    releaseSquish();
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`tactile-clay ${draggable ? 'is-draggable' : ''} ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-label={`${label} (눌러서 말랑하게 변형하기)`}
      data-squish-count={pressCount}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => {
        if (dragRef.current.active) onSquish?.();
        handlePointerUp();
      }}
      onPointerCancel={handlePointerUp}
      onLostPointerCapture={handlePointerUp}
      onPointerLeave={(e) => {
        if (!draggable && e.pointerType === 'mouse') handlePointerUp();
      }}
      onClick={(e) => {
        if (e.detail === 0) {
          onSquish?.();
          triggerSquish();
          clearTimeout(keyTimer.current);
          keyTimer.current = window.setTimeout(releaseSquish, 130);
        }
      }}
    >
      <span
        className="clay-piece"
        style={{ backgroundColor: color, maskImage: `url(/assets/print/${glyph || shape}.webp)` }}
      >
        <img loading="lazy" src={`/assets/print/${glyph || shape}.webp`} alt="" draggable={false} />
      </span>
    </button>
  );
}
