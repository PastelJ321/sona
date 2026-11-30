import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion/SignalMotion';

interface SonaWaveCanvasProps {
  variant?: 'about' | 'fallback' | 'archive';
  className?: string;
}

/**
 * 2D Optical Wavefield Canvas Renderer (SONA — RESONANT LIGHT).
 * Solves the exact same 8-tap isotropic 2D damped wave equation as the WebGL studio
 * and shades each cell with Warm Rose, Soft Peach, Lavender Mist, Sky Reflection,
 * Sea Glass, specular highlights, and converging caustics — carrying SONA's wave identity
 * effortlessly into About, Archive, and WebGL fallback environments.
 */
export function SonaWaveCanvas({
  variant = 'about',
  className = '',
}: SonaWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const gridW = variant === 'archive' ? 120 : 108;
    const gridH = variant === 'archive' ? 28 : 72;
    const total = gridW * gridH;

    const h = new Float32Array(total);
    const v = new Float32Array(total);
    const lapBuf = new Float32Array(total);

    // Offscreen simulation pixel buffer scaled smoothly onto the visible canvas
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
            h[idx] += profile * strength * 0.55;
            v[idx] += profile * strength * 0.45;
          }
        }
      }
    };

    const stepSimulation = () => {
      const speed = 0.64;
      const damp = 0.982;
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
          h[i] = Math.max(-1.4, Math.min(1.4, (h[i] + v[i]) * 0.996 * sponge));
          v[i] *= sponge;
        }
      }
    };

    // Pre-seed 3 multi-scale concentric wave rings so static & initial views show crisp optical interference!
    addDrop(0.64, 0.46, 0.15, 0.72);
    for (let k = 0; k < 16; k++) stepSimulation();
    addDrop(0.34, 0.56, 0.13, 0.58);
    for (let k = 0; k < 12; k++) stepSimulation();
    addDrop(0.52, 0.38, 0.10, 0.46);
    for (let k = 0; k < 8; k++) stepSimulation();

    const renderOpticalWave = () => {
      const isArchive = variant === 'archive';
      for (let y = 0; y < gridH; y++) {
        const ny = y / (gridH - 1);
        for (let x = 0; x < gridW; x++) {
          const nx = x / (gridW - 1);
          const i = y * gridW + x;

          const xL = Math.max(0, x - 1);
          const xR = Math.min(gridW - 1, x + 1);
          const yU = Math.max(0, y - 1);
          const yD = Math.min(gridH - 1, y + 1);

          const dx = (h[y * gridW + xR] - h[y * gridW + xL]) * 4.2;
          const dy = (h[yD * gridW + x] - h[yU * gridW + x]) * 4.2;
          const invLen = 1 / Math.hypot(dx, dy, 1);
          const nX = -dx * invLen;
          const nY = -dy * invLen;
          const nZ = invLen;

          const uRef = Math.max(0, Math.min(1, nx + nX * 0.28));
          const vRef = Math.max(0, Math.min(1, ny + nY * 0.28));

          let r: number;
          let g: number;
          let b: number;

          if (isArchive) {
            // Luminous Rose -> Lavender -> Sky Reflection -> Sea Glass optical wave ribbon
            const t1 = Math.sin(uRef * Math.PI * 1.15);
            const t2 = Math.cos(uRef * Math.PI * 0.85);
            r = 242 * (1 - t1 * 0.22) + 178 * (t1 * 0.22) + nX * 42;
            g = 212 * (1 - t1 * 0.08) + 216 * (t1 * 0.08) + t2 * 10 + nY * 26;
            b = 204 * (1 - t1 * 0.22) + 244 * (t1 * 0.22) - nX * 26;
          } else {
            // Vivid Unseen-inspired Rose -> Peach -> Lavender -> Sky Reflection -> Sea Glass
            const roseW = Math.max(0, 1 - Math.hypot(uRef - 0.24, vRef - 0.65) * 1.1);
            const lavW = Math.max(0, 1 - Math.hypot(uRef - 0.54, vRef - 0.34) * 1.05);
            const skyW = Math.max(0, 1 - Math.hypot(uRef - 0.8, vRef - 0.24) * 1.0);
            const seaW = Math.max(0, 1 - Math.hypot(uRef - 0.68, vRef - 0.82) * 1.1);

            const sum = roseW + lavW + skyW + seaW + 0.35;
            r = (242 * 0.35 + 246 * roseW + 218 * lavW + 162 * skyW + 164 * seaW) / sum;
            g = (212 * 0.35 + 190 * roseW + 190 * lavW + 208 * skyW + 218 * seaW) / sum;
            b = (206 * 0.35 + 182 * roseW + 240 * lavW + 246 * skyW + 212 * seaW) / sum;
          }

          // Crisp sunlit specular highlight + Deep Ocean wave trough shading + converging caustics
          const lightDot = Math.max(0, nX * 0.45 - nY * 0.52 + nZ * 0.72);
          const spec = Math.pow(lightDot, 16) * (isArchive ? 62 : 92);
          const caustic = Math.max(0, -lapBuf[i] * 340);
          const troughShade = Math.max(0, lapBuf[i] * 260);

          const pIdx = i * 4;
          pixels[pIdx] = Math.max(0, Math.min(255, r + spec + caustic * 0.95 - troughShade * 0.9 + nX * 24));
          pixels[pIdx + 1] = Math.max(0, Math.min(255, g + spec * 0.94 + caustic * 0.86 - troughShade * 0.62));
          pixels[pIdx + 2] = Math.max(0, Math.min(255, b + spec * 0.9 + caustic * 0.8 - troughShade * 0.25 - nX * 20));
          pixels[pIdx + 3] = 255;
        }
      }

      offCtx.putImageData(imgData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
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
      const dt = Math.min(0.04, Math.max(0.008, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;
      ambientTimer += dt;

      if (ambientTimer > 2.6) {
        ambientTimer = 0;
        addDrop(
          0.25 + ((Math.sin(elapsed * 0.85) + 1) * 0.25),
          0.35 + ((Math.cos(elapsed * 0.63) + 1) * 0.18),
          0.11,
          0.24,
        );
      }

      stepSimulation();
      renderOpticalWave();
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const u = (e.clientX - rect.left) / Math.max(1, rect.width);
      const vCoord = (e.clientY - rect.top) / Math.max(1, rect.height);
      addDrop(u, vCoord, 0.085, 0.22);
      if (reduced) {
        stepSimulation();
        renderOpticalWave();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const u = (e.clientX - rect.left) / Math.max(1, rect.width);
      const vCoord = (e.clientY - rect.top) / Math.max(1, rect.height);
      addDrop(u, vCoord, 0.13, 0.48);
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

    resize();
    if (!reduced) {
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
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
