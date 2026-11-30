import * as THREE from 'three';

interface WaveDrop {
  u: number;
  v: number;
  radius: number;
  strength: number;
}

interface WaveWakeSegment {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  radius: number;
  strength: number;
}

const SIM_VERT = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * 2D Damped Wave Equation Solver (Fixed-Timestep Velocity-Verlet in RG channels, Laplacian in B).
 * Supports BOTH isotropic point drops AND continuous directional swept-segment wakes
 * (bow crest ahead + subtle suction trough behind) so pointer drags carve fluid Kelvin wakes
 * instead of stamped circles. Includes PML edge sponge absorption.
 */
const SIM_FRAG = `
precision highp float;

uniform sampler2D u_prev;
uniform vec2 u_texel;
uniform float u_speed;
uniform float u_damping;
uniform vec4 u_dropA;    // xy = uv, z = radius, w = strength
uniform vec4 u_dropB;    // xy = uv, z = radius, w = strength
uniform vec4 u_wakeSeg;  // xy = start uv, zw = end uv
uniform vec4 u_wakeMeta; // x = radius, y = strength, zw = unit direction

varying vec2 vUv;

float evalDrop(vec2 uv, vec4 drop) {
  if (abs(drop.w) < 0.0001 || drop.z <= 0.0) return 0.0;
  float d = length(uv - drop.xy);
  if (d >= drop.z) return 0.0;
  float t = clamp(d / drop.z, 0.0, 1.0);
  float profile = 0.5 + 0.5 * cos(t * 3.14159265);
  return profile * drop.w;
}

float evalWakeSegment(vec2 uv, vec4 seg, vec4 meta) {
  float rad = meta.x;
  float str = meta.y;
  if (abs(str) < 0.0001 || rad <= 0.0) return 0.0;

  vec2 a = seg.xy;
  vec2 b = seg.zw;
  vec2 ab = b - a;
  float abLenSq = dot(ab, ab);
  float proj = abLenSq > 1e-7 ? clamp(dot(uv - a, ab) / abLenSq, 0.0, 1.0) : 0.0;
  vec2 closest = a + ab * proj;
  vec2 rel = uv - closest;
  float d = length(rel);
  if (d >= rad * 1.45) return 0.0;

  // Smooth core displacement plus subtle directional bow-crest / trailing-trough asymmetry
  float normD = clamp(d / rad, 0.0, 1.0);
  float core = 0.5 + 0.5 * cos(normD * 3.14159265);

  vec2 dir = meta.zw;
  float along = dot(rel, dir) / max(rad, 0.001);
  // Subtle wake shaping: push forward-and-outward bow crest, gentle trough in wake center
  float bowWave = smoothstep(-0.3, 0.9, along) * 0.65 - exp(-normD * normD * 3.6) * 0.42;
  float outerFade = 1.0 - smoothstep(rad * 0.7, rad * 1.45, d);

  return (core * 0.62 + bowWave * outerFade * 0.55) * str;
}

void main() {
  vec4 state = texture2D(u_prev, vUv);
  float h = state.r;
  float v = state.g;

  // 8-tap isotropic Laplacian kernel for circular wavefronts without diamond grid bias
  float hL  = texture2D(u_prev, vUv + vec2(-u_texel.x, 0.0)).r;
  float hR  = texture2D(u_prev, vUv + vec2( u_texel.x, 0.0)).r;
  float hD  = texture2D(u_prev, vUv + vec2(0.0, -u_texel.y)).r;
  float hU  = texture2D(u_prev, vUv + vec2(0.0,  u_texel.y)).r;

  float hDL = texture2D(u_prev, vUv + vec2(-u_texel.x, -u_texel.y)).r;
  float hDR = texture2D(u_prev, vUv + vec2( u_texel.x, -u_texel.y)).r;
  float hUL = texture2D(u_prev, vUv + vec2(-u_texel.x,  u_texel.y)).r;
  float hUR = texture2D(u_prev, vUv + vec2( u_texel.x,  u_texel.y)).r;

  float avg = (hL + hR + hD + hU) * 0.2 + (hDL + hDR + hUL + hUR) * 0.05;
  float lap = avg - h;

  v += lap * u_speed;
  v *= u_damping;

  float impulse =
    evalDrop(vUv, u_dropA) +
    evalDrop(vUv, u_dropB) +
    evalWakeSegment(vUv, u_wakeSeg, u_wakeMeta);

  h += v + impulse * 0.48;
  v += impulse * 0.42;

  // Gentle equilibrium restoring force prevents DC drift
  h *= 0.9968;

  // Soft PML boundary sponge absorbs energy cleanly near texture borders
  float bx = smoothstep(0.0, 0.085, vUv.x) * smoothstep(0.0, 0.085, 1.0 - vUv.x);
  float by = smoothstep(0.0, 0.085, vUv.y) * smoothstep(0.0, 0.085, 1.0 - vUv.y);
  float sponge = mix(0.84, 1.0, bx * by);
  h *= sponge;
  v *= sponge;

  h = clamp(h, -1.25, 1.25);
  v = clamp(v, -0.95, 0.95);

  gl_FragColor = vec4(h, v, lap, 1.0);
}
`;

/**
 * Fixed-Timestep GPU Ping-Pong FBO 2D Wavefield Simulator (Resonant Light 2.0).
 * Runs physics strictly at 60Hz fixed timesteps via accumulator (max 3 substeps/frame)
 * so 60Hz, 120Hz, and 144Hz displays share identical physical wave speed and dissipation.
 */
export class WaveHeightfieldSim {
  public readonly size: number;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly useGpuFbo: boolean;

  private rtA: THREE.WebGLRenderTarget | null = null;
  private rtB: THREE.WebGLRenderTarget | null = null;
  private simScene: THREE.Scene | null = null;
  private simCamera: THREE.OrthographicCamera | null = null;
  private simMat: THREE.ShaderMaterial | null = null;
  private simQuad: THREE.Mesh | null = null;

  private cpuH: Float32Array | null = null;
  private cpuV: Float32Array | null = null;
  private cpuPixels: Float32Array | null = null;
  private cpuTex: THREE.DataTexture | null = null;

  private readonly pendingDrops: WaveDrop[] = [];
  private readonly pendingWakes: WaveWakeSegment[] = [];

  private readonly fixedStep = 1 / 60;
  private accumulator = 0;

  private waveSpeed = 0.62;
  private waveDamping = 0.985;

  constructor(renderer: THREE.WebGLRenderer, size: number) {
    this.renderer = renderer;
    this.size = size;
    this.useGpuFbo = this.tryInitGpuFbo();

    if (!this.useGpuFbo) {
      this.initCpuFallback();
    }

    this.seedInitialState();
  }

  private tryInitGpuFbo(): boolean {
    try {
      const gl = this.renderer.getContext();
      const isWebGL2 = this.renderer.capabilities.isWebGL2;
      const canHalfFloat =
        isWebGL2 &&
        (this.renderer.extensions.has('EXT_color_buffer_half_float') ||
          this.renderer.extensions.has('EXT_color_buffer_float'));

      if (!canHalfFloat) return false;

      const opts: THREE.RenderTargetOptions = {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
        stencilBuffer: false,
      };

      const rtA = new THREE.WebGLRenderTarget(this.size, this.size, opts);
      const rtB = new THREE.WebGLRenderTarget(this.size, this.size, opts);

      const prevTarget = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(rtA);
      const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      this.renderer.setRenderTarget(prevTarget);

      if (status !== gl.FRAMEBUFFER_COMPLETE) {
        rtA.dispose();
        rtB.dispose();
        return false;
      }

      this.rtA = rtA;
      this.rtB = rtB;

      this.simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.simScene = new THREE.Scene();
      this.simMat = new THREE.ShaderMaterial({
        vertexShader: SIM_VERT,
        fragmentShader: SIM_FRAG,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          u_prev: { value: rtA.texture },
          u_texel: { value: new THREE.Vector2(1 / this.size, 1 / this.size) },
          u_speed: { value: this.waveSpeed },
          u_damping: { value: this.waveDamping },
          u_dropA: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
          u_dropB: { value: new THREE.Vector4(0.5, 0.5, 0, 0) },
          u_wakeSeg: { value: new THREE.Vector4(0.5, 0.5, 0.5, 0.5) },
          u_wakeMeta: { value: new THREE.Vector4(0, 0, 1, 0) },
        },
      });
      this.simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simMat);
      this.simScene.add(this.simQuad);

      const prevClearColor = new THREE.Color();
      this.renderer.getClearColor(prevClearColor);
      const prevClearAlpha = this.renderer.getClearAlpha();
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setRenderTarget(rtA);
      this.renderer.clear();
      this.renderer.setRenderTarget(rtB);
      this.renderer.clear();
      this.renderer.setRenderTarget(prevTarget);
      this.renderer.setClearColor(prevClearColor, prevClearAlpha);

      return true;
    } catch {
      return false;
    }
  }

  private initCpuFallback(): void {
    const n = this.size * this.size;
    this.cpuH = new Float32Array(n);
    this.cpuV = new Float32Array(n);
    this.cpuPixels = new Float32Array(n * 4);
    const tex = new THREE.DataTexture(
      this.cpuPixels,
      this.size,
      this.size,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this.cpuTex = tex;
  }

  private seedInitialState(): void {
    // Refined dual-source harmonic ripples emanating cleanly from the interlocking arch piers
    this.addDrop(0.57, 0.46, 0.024, 0.46);
    this.addDrop(0.47, 0.48, 0.022, 0.40);
    for (let i = 0; i < 18; i++) this.stepOnce();
    this.addDrop(0.53, 0.44, 0.020, 0.34);
    for (let i = 0; i < 14; i++) this.stepOnce();
    this.addWakeSegment(0.32, 0.56, 0.48, 0.50, 0.020, 0.24);
    for (let i = 0; i < 10; i++) this.stepOnce();
  }

  public setDynamics(speed: number, damping: number): void {
    this.waveSpeed = speed;
    this.waveDamping = damping;
  }

  public addDrop(u: number, v: number, radius: number, strength: number): void {
    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return;
    if (this.pendingDrops.length >= 6) this.pendingDrops.shift();
    this.pendingDrops.push({ u, v, radius, strength });
  }

  /**
   * Queues a continuous directional wake segment from (u0,v0) -> (u1,v1).
   * Carves smooth fluid wakes along pointer motion or drag trajectories without circular stamping.
   */
  public addWakeSegment(
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    radius: number,
    strength: number,
  ): void {
    if (u1 < 0.02 || u1 > 0.98 || v1 < 0.02 || v1 > 0.98) return;
    if (this.pendingWakes.length >= 4) this.pendingWakes.shift();
    this.pendingWakes.push({ u0, v0, u1, v1, radius, strength });
  }

  public get texture(): THREE.Texture {
    if (this.useGpuFbo && this.rtA) {
      return this.rtA.texture;
    }
    return this.cpuTex!;
  }

  /**
   * Fixed-timestep physics update (60Hz simulation clock, clamped accumulator max 3 substeps).
   */
  public update(dt: number): number {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.accumulator += safeDt;
    let steps = 0;
    const maxSteps = 3;

    while (this.accumulator >= this.fixedStep && steps < maxSteps) {
      this.stepOnce();
      this.accumulator -= this.fixedStep;
      steps++;
    }

    // Prevent runaway backlog after long tab pauses
    if (this.accumulator > this.fixedStep * 2) {
      this.accumulator = 0;
    }

    return steps;
  }

  public stepOnce(): void {
    const dropA = this.pendingDrops.shift();
    const dropB = this.pendingDrops.shift();
    const wake = this.pendingWakes.shift();

    if (this.useGpuFbo && this.rtA && this.rtB && this.simMat && this.simScene && this.simCamera) {
      this.simMat.uniforms.u_prev.value = this.rtA.texture;
      this.simMat.uniforms.u_speed.value = this.waveSpeed;
      this.simMat.uniforms.u_damping.value = this.waveDamping;

      const uA = this.simMat.uniforms.u_dropA.value as THREE.Vector4;
      const uB = this.simMat.uniforms.u_dropB.value as THREE.Vector4;
      const uSeg = this.simMat.uniforms.u_wakeSeg.value as THREE.Vector4;
      const uMeta = this.simMat.uniforms.u_wakeMeta.value as THREE.Vector4;

      if (dropA) uA.set(dropA.u, dropA.v, dropA.radius, dropA.strength);
      else uA.set(0.5, 0.5, 0, 0);

      if (dropB) uB.set(dropB.u, dropB.v, dropB.radius, dropB.strength);
      else uB.set(0.5, 0.5, 0, 0);

      if (wake) {
        const dx = wake.u1 - wake.u0;
        const dy = wake.v1 - wake.v0;
        const len = Math.hypot(dx, dy);
        const ux = len > 1e-5 ? dx / len : 1;
        const uy = len > 1e-5 ? dy / len : 0;
        uSeg.set(wake.u0, wake.v0, wake.u1, wake.v1);
        uMeta.set(wake.radius, wake.strength, ux, uy);
      } else {
        uSeg.set(0.5, 0.5, 0.5, 0.5);
        uMeta.set(0, 0, 1, 0);
      }

      const prevTarget = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(this.rtB);
      this.renderer.render(this.simScene, this.simCamera);
      this.renderer.setRenderTarget(prevTarget);

      const tmp = this.rtA;
      this.rtA = this.rtB;
      this.rtB = tmp;
      return;
    }

    // CPU Fallback: identical fixed-step 8-tap isotropic PDE + swept wake
    if (!this.cpuH || !this.cpuV || !this.cpuPixels || !this.cpuTex) return;
    const S = this.size;
    const h = this.cpuH;
    const v = this.cpuV;
    const px = this.cpuPixels;

    const applyDropCpu = (d?: WaveDrop) => {
      if (!d) return;
      const cx = d.u * S;
      const cy = d.v * S;
      const radPx = Math.max(1, d.radius * S);
      const minX = Math.max(1, Math.floor(cx - radPx));
      const maxX = Math.min(S - 2, Math.ceil(cx + radPx));
      const minY = Math.max(1, Math.floor(cy - radPx));
      const maxY = Math.min(S - 2, Math.ceil(cy + radPx));
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const dist = Math.hypot(x - cx, y - cy);
          if (dist < radPx) {
            const p = 0.5 + 0.5 * Math.cos((dist / radPx) * Math.PI);
            const idx = y * S + x;
            h[idx] += p * d.strength * 0.48;
            v[idx] += p * d.strength * 0.42;
          }
        }
      }
    };

    const applyWakeCpu = (w?: WaveWakeSegment) => {
      if (!w) return;
      const ax = w.u0 * S;
      const ay = w.v0 * S;
      const bx = w.u1 * S;
      const by = w.v1 * S;
      const abx = bx - ax;
      const aby = by - ay;
      const abLenSq = abx * abx + aby * aby;
      const radPx = Math.max(1.5, w.radius * S);
      const minX = Math.max(1, Math.floor(Math.min(ax, bx) - radPx));
      const maxX = Math.min(S - 2, Math.ceil(Math.max(ax, bx) + radPx));
      const minY = Math.max(1, Math.floor(Math.min(ay, by) - radPx));
      const maxY = Math.min(S - 2, Math.ceil(Math.max(ay, by) + radPx));
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const proj = abLenSq > 1e-5 ? Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / abLenSq)) : 0;
          const dist = Math.hypot(x - (ax + abx * proj), y - (ay + aby * proj));
          if (dist < radPx) {
            const p = 0.5 + 0.5 * Math.cos((dist / radPx) * Math.PI);
            const idx = y * S + x;
            h[idx] += p * w.strength * 0.42;
            v[idx] += p * w.strength * 0.38;
          }
        }
      }
    };

    applyDropCpu(dropA);
    applyDropCpu(dropB);
    applyWakeCpu(wake);

    const speed = this.waveSpeed;
    const damp = this.waveDamping;
    for (let y = 1; y < S - 1; y++) {
      const row = y * S;
      for (let x = 1; x < S - 1; x++) {
        const i = row + x;
        const avg =
          (h[i - 1] + h[i + 1] + h[i - S] + h[i + S]) * 0.2 +
          (h[i - S - 1] + h[i - S + 1] + h[i + S - 1] + h[i + S + 1]) * 0.05;
        const lap = avg - h[i];
        v[i] = (v[i] + lap * speed) * damp;
        px[i * 4 + 2] = lap;
      }
    }
    for (let y = 0; y < S; y++) {
      const ny = y / (S - 1);
      const by = Math.min(1, ny / 0.085, (1 - ny) / 0.085);
      for (let x = 0; x < S; x++) {
        const nx = x / (S - 1);
        const bx = Math.min(1, nx / 0.085, (1 - nx) / 0.085);
        const sponge = 0.84 + 0.16 * bx * by;
        const i = y * S + x;
        h[i] = Math.max(-1.25, Math.min(1.25, (h[i] + v[i]) * 0.9968 * sponge));
        v[i] *= sponge;
        px[i * 4] = h[i];
        px[i * 4 + 1] = v[i];
        px[i * 4 + 3] = 1;
      }
    }
    this.cpuTex.needsUpdate = true;
  }

  public dispose(): void {
    this.rtA?.dispose();
    this.rtB?.dispose();
    this.simQuad?.geometry.dispose();
    this.simMat?.dispose();
    this.cpuTex?.dispose();
  }
}
