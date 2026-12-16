import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion/SignalMotion';

export type WaveCanvasVariant = 'about' | 'fallback' | 'archive' | 'arcade' | 'asterism';
export type WaveAccentMood = 'neutral' | 'arcade' | 'asterism' | 'arcade-copper' | 'arcade-vermilion';

interface SonaWaveCanvasProps {
  variant?: WaveCanvasVariant;
  accentMood?: WaveAccentMood;
  pulseToken?: number;
  className?: string;
}

/**
 * 2D Fixed-Timestep Architectural Mineral Wavefield Renderer — SONA 3.0 (Resonant Matter).
 *
 * Completely eliminates washed-out pastel pink/blue gradients:
 * - Renders high-contrast Petrol Slate, Midnight Cobalt, Warm Champagne specular, and Mineral Slate
 *   water optics sharing the exact same 60Hz Velocity-Verlet PDE solver as the WebGL stage.
 * - Looks crisp, sculpted, and tactile across /about, /archive, /works/:slug, and WebGL fallback.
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
      const u = 0.26 + ((pulseToken * 0.23) % 0.48);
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
    const gridW = isRibbon ? 180 : 176;
    const gridH = isRibbon ? 48 : 118;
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
      const speed = variant === 'arcade' ? 0.66 : variant === 'asterism' ? 0.5 : 0.58;
      const damp = variant === 'asterism' ? 0.981 : 0.985;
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
          h[i] = Math.max(-1.2, Math.min(1.2, (h[i] + v[i]) * 0.9966 * sponge));
          v[i] *= sponge;
        }
      }
    };

    // Sculpted smooth low-frequency dual-source interference seed (zero moire ringing!)
    addWake(0.18, 0.58, 0.4, 0.42, 0.15, 0.44);
    for (let k = 0; k < 22; k++) stepSimulation();
    addDrop(0.68, 0.44, 0.135, 0.46);
    for (let k = 0; k < 18; k++) stepSimulation();
    addWake(0.46, 0.64, 0.64, 0.46, 0.13, 0.34);
    for (let k = 0; k < 14; k++) stepSimulation();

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

          const dx = (h[y * gridW + xR] - h[y * gridW + xL]) * 4.1;
          const dy = (h[yD * gridW + x] - h[yU * gridW + x]) * 4.1;
          const invLen = 1 / Math.hypot(dx, dy, 1);
          const nX = -dx * invLen;
          const nY = -dy * invLen;
          const nZ = invLen;

          const uRef = Math.max(0, Math.min(1, nx + nX * 0.22));
          const vRef = Math.max(0, Math.min(1, ny + nY * 0.22));

          let r: number;
          let g: number;
          let b: number;
          let specR = 243;
          let specG = 219;
          let specB = 165;

          if (variant === 'arcade') {
            // Deep Midnight Cobalt basin with controlled Warm Amber / Copper / Vermilion refraction
            const band = Math.exp(-Math.pow((uRef - 0.54) * 2.1, 2));
            const depth = 0.45 + 0.55 * (1 - vRef);
            r = 16 + depth * 12 + band * (mood === 'arcade-vermilion' ? 46 : mood === 'arcade-copper' ? 38 : 30);
            g = 26 + depth * 22 + band * (mood === 'arcade-vermilion' ? 20 : 28);
            b = 58 + depth * 44 - band * 8;
            if (mood === 'arcade-vermilion') {
              specR = 236;
              specG = 132;
              specB = 98;
            } else {
              specR = 236;
              specG = 182;
              specB = 104;
            }
          } else if (variant === 'asterism') {
            // Calm Architectural Mineral Slate-Blue reflecting Chalk Horizon
            const skyGrad = Math.max(0, Math.min(1, 1 - vRef * 0.85));
            r = 68 + skyGrad * 94 + nX * 26;
            g = 94 + skyGrad * 92 + nY * 22;
            b = 112 + skyGrad * 88 - nX * 14;
            specR = 245;
            specG = 242;
            specB = 233;
          } else if (variant === 'archive') {
            // Deep Petrol Slate reacting subtly to focused project (Cobalt vs Warm Amber tint)
            const glow = Math.exp(-Math.pow((uRef - 0.5) * 2.2, 2));
            if (mood === 'arcade') {
              r = 22 + glow * 34;
              g = 38 + glow * 26;
              b = 72 + glow * 36;
              specR = 232;
              specG = 178;
              specB = 98;
            } else if (mood === 'asterism') {
              r = 34 + glow * 36;
              g = 62 + glow * 44;
              b = 84 + glow * 52;
              specR = 224;
              specG = 238;
              specB = 246;
            } else {
              r = 25 + glow * 26;
              g = 56 + glow * 32;
              b = 69 + glow * 34;
              specR = 243;
              specG = 219;
              specB = 165;
            }
          } else {
            // 'about' & WebGL 'fallback' — Resonant Matter Mineral Horizon & Deep Petrol Basin
            const horizonBand = Math.exp(-Math.pow((vRef - 0.34) * 3.4, 2));
            const warmSun = Math.exp(-Math.pow((uRef - 0.64) * 2.5, 2) - Math.pow((vRef - 0.32) * 3.2, 2));
            if (variant === 'fallback' && ny < 0.44) {
              // Architectural Mineral Daylight Sky above horizon
              const skyT = ny / 0.44;
              r = 127 + skyT * 108 + warmSun * 18;
              g = 159 + skyT * 68 + warmSun * 14;
              b = 176 + skyT * 36 - warmSun * 8;
            } else {
              // Deep Petrol Architectural Water Basin below horizon
              const waterT = variant === 'fallback' ? (ny - 0.44) / 0.56 : vRef;
              r = 20 + (1 - waterT) * 28 + horizonBand * 52 + warmSun * 46;
              g = 46 + (1 - waterT) * 38 + horizonBand * 48 + warmSun * 36;
              b = 59 + (1 - waterT) * 40 + horizonBand * 38 + warmSun * 12;
            }
          }

          // Directional warm key specular + crisp mineral troughs + subtle Laplacian caustics
          const lightDot = Math.max(0, nX * 0.48 - nY * 0.54 + nZ * 0.69);
          const specPow = variant === 'asterism' ? 20 : 26;
          const specGain = variant === 'asterism' ? 0.52 : 0.78;
          const spec = Math.pow(lightDot, specPow) * specGain;
          const caustic = Math.max(0, -lapBuf[i] * 2.15);
          const trough = Math.max(0, lapBuf[i] * 1.9);

          const pIdx = i * 4;
          pixels[pIdx] = Math.max(
            0,
            Math.min(255, r * (1 - trough * 0.45) + spec * specR + caustic * specR * 0.34),
          );
          pixels[pIdx + 1] = Math.max(
            0,
            Math.min(255, g * (1 - trough * 0.38) + spec * specG + caustic * specG * 0.32),
          );
          pixels[pIdx + 2] = Math.max(
            0,
            Math.min(255, b * (1 - trough * 0.28) + spec * specB + caustic * specB * 0.30),
          );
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

      if (ambientTimer > 2.9) {
        ambientTimer = 0;
        addDrop(
          0.22 + (Math.sin(elapsed * 0.78) + 1) * 0.28,
          0.34 + (Math.cos(elapsed * 0.58) + 1) * 0.18,
          0.09,
          variant === 'asterism' ? 0.15 : 0.24,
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

    let resizeRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(resize);
    });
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
      cancelAnimationFrame(resizeRaf);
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
