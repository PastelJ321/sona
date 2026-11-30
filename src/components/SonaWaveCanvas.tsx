import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion/SignalMotion';

export type WaveCanvasVariant = 'about' | 'fallback' | 'archive' | 'arcade' | 'asterism';
export type WaveAccentMood = 'neutral' | 'arcade' | 'asterism' | 'arcade-mint' | 'arcade-yellow';

interface SonaWaveCanvasProps {
  variant?: WaveCanvasVariant;
  accentMood?: WaveAccentMood;
  pulseToken?: number;
  className?: string;
}

/**
 * 2D Fixed-Timestep Optical Wavefield Renderer (SONA — RESONANT LIGHT 2.0).
 *
 * Upgrades over 1.0:
 * - Strict 60Hz fixed-timestep accumulator (consistent wave speed on 60Hz & 120Hz displays)
 * - Swept directional pointer/drag wakes instead of circular dot stamps
 * - Higher crispness & zero blurry center artifacts
 * - 4 art-directed chromatic variants (about, archive, arcade, asterism) + external UI pulse coupling
 */
export function SonaWaveCanvas({
  variant = 'about',
  accentMood = 'neutral',
  pulseToken = 0,
  className = '',
}: SonaWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef<WaveAccentMood>(accentMood);
  const triggerExternalPulseRef = useRef<((u: number, v: number, strength: number) => void) | null>(
    null,
  );

  useEffect(() => {
    accentRef.current = accentMood;
  }, [accentMood]);

  useEffect(() => {
    if (pulseToken > 0) {
      const u = 0.28 + ((pulseToken * 0.23) % 0.46);
      const v = 0.38 + ((pulseToken * 0.17) % 0.28);
      triggerExternalPulseRef.current?.(u, v, 0.56);
    }
  }, [pulseToken]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const isRibbon = variant === 'archive' || variant === 'arcade' || variant === 'asterism';
    const gridW = isRibbon ? 156 : 152;
    const gridH = isRibbon ? 42 : 102;
    const total = gridW * gridH;

    const h = new Float32Array(total);
    const v = new Float32Array(total);
    const lapBuf = new Float32Array(total);

    const offscreen = document.createElement('canvas');
    offscreen.width = gridW;
    offscreen.height = gridH;
    const offCtx = offscreen.getContext('2d')!;
    const imgData = offCtx.createImageData(gridW, gridH);
    const pixels = imgData.data;

    let rafId = 0;
    let visible = true;
    let ambientTimer = 0;
    let elapsed = 0;
    let lastTs = performance.now();
    let accumulator = 0;
    const fixedStep = 1 / 60;
    let lastPtrUv: { u: number; v: number } | null = null;

    const addDrop = (u: number, vCoord: number, radRatio: number, strength: number) => {
      const cx = u * gridW;
      const cy = vCoord * gridH;
      const rad = Math.max(2, radRatio * Math.min(gridW, gridH));
      const x0 = Math.max(1, Math.floor(cx - rad));
      const x1 = Math.min(gridW - 2, Math.ceil(cx + rad));
      const y0 = Math.max(1, Math.floor(cy - rad));
      const y1 = Math.min(gridH - 2, Math.ceil(cy + rad));

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dist = Math.hypot(x - cx, y - cy);
          if (dist < rad) {
            const profile = 0.5 + 0.5 * Math.cos((dist / rad) * Math.PI);
            const idx = y * gridW + x;
            h[idx] += profile * strength * 0.48;
            v[idx] += profile * strength * 0.42;
          }
        }
      }
    };

    const addWake = (
      u0: number,
      v0: number,
      u1: number,
      v1: number,
      radRatio: number,
      strength: number,
    ) => {
      const ax = u0 * gridW;
      const ay = v0 * gridH;
      const bx = u1 * gridW;
      const by = v1 * gridH;
      const abx = bx - ax;
      const aby = by - ay;
      const abLenSq = abx * abx + aby * aby;
      const rad = Math.max(2, radRatio * Math.min(gridW, gridH));
      const x0 = Math.max(1, Math.floor(Math.min(ax, bx) - rad));
      const x1 = Math.min(gridW - 2, Math.ceil(Math.max(ax, bx) + rad));
      const y0 = Math.max(1, Math.floor(Math.min(ay, by) - rad));
      const y1 = Math.min(gridH - 2, Math.ceil(Math.max(ay, by) + rad));

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const proj =
            abLenSq > 1e-4 ? Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / abLenSq)) : 0;
          const dist = Math.hypot(x - (ax + abx * proj), y - (ay + aby * proj));
          if (dist < rad) {
            const profile = 0.5 + 0.5 * Math.cos((dist / rad) * Math.PI);
            const idx = y * gridW + x;
            h[idx] += profile * strength * 0.44;
            v[idx] += profile * strength * 0.38;
          }
        }
      }
    };

    const stepSimulation = () => {
      const speed = variant === 'arcade' ? 0.68 : variant === 'asterism' ? 0.52 : 0.6;
      const damp = variant === 'asterism' ? 0.98 : 0.984;
      for (let y = 1; y < gridH - 1; y++) {
        const row = y * gridW;
        for (let x = 1; x < gridW - 1; x++) {
          const i = row + x;
          const avg =
            (h[i - 1] + h[i + 1] + h[i - gridW] + h[i + gridW]) * 0.2 +
            (h[i - gridW - 1] + h[i - gridW + 1] + h[i + gridW - 1] + h[i + gridW + 1]) * 0.05;
          const lap = avg - h[i];
          lapBuf[i] = lap;
          v[i] = (v[i] + lap * speed) * damp;
        }
      }
      for (let y = 0; y < gridH; y++) {
        const ny = y / (gridH - 1);
        const by = Math.min(1, ny / 0.1, (1 - ny) / 0.1);
        for (let x = 0; x < gridW; x++) {
          const nx = x / (gridW - 1);
          const bx = Math.min(1, nx / 0.1, (1 - nx) / 0.1);
          const sponge = 0.85 + 0.15 * bx * by;
          const i = y * gridW + x;
          h[i] = Math.max(-1.2, Math.min(1.2, (h[i] + v[i]) * 0.9965 * sponge));
          v[i] *= sponge;
        }
      }
    };

    // Dual-source interference pre-seed (crisp sweeping interference arcs, zero blurry center dot!)
    addWake(0.22, 0.58, 0.38, 0.44, 0.11, 0.52);
    for (let k = 0; k < 18; k++) stepSimulation();
    addDrop(0.68, 0.42, 0.09, 0.56);
    for (let k = 0; k < 14; k++) stepSimulation();
    addWake(0.46, 0.62, 0.58, 0.48, 0.09, 0.36);
    for (let k = 0; k < 10; k++) stepSimulation();

    const renderOpticalWave = () => {
      const mood = accentRef.current;

      for (let y = 0; y < gridH; y++) {
        const ny = y / (gridH - 1);
        for (let x = 0; x < gridW; x++) {
          const nx = x / (gridW - 1);
          const i = y * gridW + x;

          const xL = Math.max(0, x - 1);
          const xR = Math.min(gridW - 1, x + 1);
          const yU = Math.max(0, y - 1);
          const yD = Math.min(gridH - 1, y + 1);

          const dx = (h[y * gridW + xR] - h[y * gridW + xL]) * 4.4;
          const dy = (h[yD * gridW + x] - h[yU * gridW + x]) * 4.4;
          const invLen = 1 / Math.hypot(dx, dy, 1);
          const nX = -dx * invLen;
          const nY = -dy * invLen;
          const nZ = invLen;

          const uRef = Math.max(0, Math.min(1, nx + nX * 0.24));
          const vRef = Math.max(0, Math.min(1, ny + nY * 0.24));

          let r: number;
          let g: number;
          let b: number;

          if (variant === 'arcade') {
            // Chromatic Pulse twilight water shifting subtly with selected game accent!
            const t = Math.sin(uRef * Math.PI * 1.15 + vRef * 0.6);
            if (mood === 'arcade-mint') {
              r = 28 + t * 24 + nX * 52;
              g = 56 + t * 76 + nY * 42;
              b = 112 + t * 56 - nX * 26;
            } else if (mood === 'arcade-yellow') {
              r = 46 + t * 88 + nX * 56;
              g = 54 + t * 72 + nY * 34;
              b = 114 - t * 18 - nX * 22;
            } else {
              r = 42 + t * 74 + nX * 58;
              g = 34 + t * 26 + nY * 34;
              b = 104 + t * 44 - nX * 22;
            }
          } else if (variant === 'asterism') {
            // Quiet Porcelain Ivory -> Sea Glass -> Soft Sky Reflection
            const t = Math.sin(uRef * Math.PI * 0.9 + vRef * 0.45);
            r = 242 - t * 26 + nX * 28;
            g = 238 - t * 6 + nY * 18;
            b = 230 + t * 14 - nX * 20;
          } else if (variant === 'archive') {
            // Editorial Neutrality reacting crisply to hovered project accent!
            const t = Math.sin(uRef * Math.PI * 1.1);
            if (mood === 'arcade') {
              r = 224 - t * 44 + nX * 48;
              g = 198 - t * 22 + nY * 32;
              b = 238 + t * 12 - nX * 26;
            } else if (mood === 'asterism') {
              r = 216 - t * 22 + nX * 32;
              g = 234 + t * 6 + nY * 22;
              b = 236 + t * 12 - nX * 24;
            } else {
              r = 242 - t * 28 + nX * 38;
              g = 218 + t * 8 + nY * 22;
              b = 216 + t * 26 - nX * 24;
            }
          } else {
            // Full SONA Shared Chromatic Foundation (Warm Rose, Peach, Lavender, Sky, Sea Glass)
            const roseW = Math.max(0, 1 - Math.hypot(uRef - 0.22, vRef - 0.68) * 1.08);
            const lavW = Math.max(0, 1 - Math.hypot(uRef - 0.52, vRef - 0.34) * 1.05);
            const skyW = Math.max(0, 1 - Math.hypot(uRef - 0.82, vRef - 0.24) * 1.02);
            const seaW = Math.max(0, 1 - Math.hypot(uRef - 0.7, vRef - 0.82) * 1.08);

            const sum = roseW + lavW + skyW + seaW + 0.32;
            r = (240 * 0.32 + 244 * roseW + 216 * lavW + 158 * skyW + 162 * seaW) / sum;
            g = (214 * 0.32 + 190 * roseW + 188 * lavW + 206 * skyW + 218 * seaW) / sum;
            b = (210 * 0.32 + 184 * roseW + 238 * lavW + 246 * skyW + 214 * seaW) / sum;
          }

          // Refined sunlit specular + Deep Ocean wave trough shading + Laplacian caustics
          const lightDot = Math.max(0, nX * 0.45 - nY * 0.52 + nZ * 0.72);
          const specPow = variant === 'arcade' ? 22 : 18;
          const specGain = variant === 'arcade' ? 115 : variant === 'asterism' ? 42 : 76;
          const spec = Math.pow(lightDot, specPow) * specGain;
          const caustic = Math.max(0, -lapBuf[i] * (variant === 'arcade' ? 390 : 300));
          const troughShade = Math.max(0, lapBuf[i] * (variant === 'asterism' ? 170 : 250));

          const pIdx = i * 4;
          pixels[pIdx] = Math.max(0, Math.min(255, r + spec + caustic * 0.92 - troughShade * 0.85 + nX * 22));
          pixels[pIdx + 1] = Math.max(0, Math.min(255, g + spec * 0.94 + caustic * 0.86 - troughShade * 0.58));
          pixels[pIdx + 2] = Math.max(0, Math.min(255, b + spec * 0.9 + caustic * 0.84 - troughShade * 0.24 - nX * 18));
          pixels[pIdx + 3] = 255;
        }
      }

      offCtx.putImageData(imgData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
    };

    triggerExternalPulseRef.current = (u: number, vCoord: number, strength: number) => {
      addDrop(u, vCoord, 0.12, strength);
      if (reduced) {
        stepSimulation();
        renderOpticalWave();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      renderOpticalWave();
    };

    const tick = (now: number) => {
      if (!visible || reduced) return;
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;
      ambientTimer += dt;

      if (ambientTimer > 2.8) {
        ambientTimer = 0;
        addDrop(
          0.24 + (Math.sin(elapsed * 0.82) + 1) * 0.26,
          0.34 + (Math.cos(elapsed * 0.61) + 1) * 0.18,
          0.09,
          variant === 'asterism' ? 0.16 : 0.24,
        );
      }

      accumulator += dt;
      let steps = 0;
      while (accumulator >= fixedStep && steps < 3) {
        stepSimulation();
        accumulator -= fixedStep;
        steps++;
      }
      if (accumulator > fixedStep * 2) accumulator = 0;

      renderOpticalWave();
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const u = (e.clientX - rect.left) / Math.max(1, rect.width);
      const vCoord = (e.clientY - rect.top) / Math.max(1, rect.height);
      const dragging = e.buttons > 0;
      if (lastPtrUv) {
        addWake(lastPtrUv.u, lastPtrUv.v, u, vCoord, dragging ? 0.11 : 0.075, dragging ? 0.42 : 0.22);
      } else {
        addDrop(u, vCoord, 0.08, 0.22);
      }
      lastPtrUv = { u, v: vCoord };
      if (reduced) {
        stepSimulation();
        renderOpticalWave();
      }
    };

    const onPointerLeave = () => {
      lastPtrUv = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const u = (e.clientX - rect.left) / Math.max(1, rect.width);
      const vCoord = (e.clientY - rect.top) / Math.max(1, rect.height);
      lastPtrUv = { u, v: vCoord };
      addDrop(u, vCoord, 0.11, 0.46);
      if (reduced) {
        stepSimulation();
        renderOpticalWave();
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const io = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !reduced && !rafId) {
          lastTs = performance.now();
          rafId = requestAnimationFrame(tick);
        } else if (!visible && rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { threshold: 0.05 },
    );
    io.observe(canvas);

    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown, { passive: true });
    canvas.addEventListener('pointerleave', onPointerLeave, { passive: true });

    resize();
    if (!reduced) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      triggerExternalPulseRef.current = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [variant]);

  return (
    <canvas
      ref={canvasRef}
      className={`sona-wave-canvas sona-wave-canvas--${variant} ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
