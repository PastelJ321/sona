import * as THREE from 'three';

interface WaveDrop {
  u: number;
  v: number;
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
 * 2D Damped Wave Equation Solver (Velocity-Verlet integration in RG channels).
 * R = surface height h, G = vertical velocity v.
 * Includes PML edge sponge absorption so ripples dissipate naturally without harsh wall bounces.
 */
const SIM_FRAG = `
precision highp float;

uniform sampler2D u_prev;
uniform vec2 u_texel;
uniform float u_speed;
uniform float u_damping;
uniform vec4 u_dropA; // xy = uv, z = radius, w = strength
uniform vec4 u_dropB;

varying vec2 vUv;

float addDrop(vec2 uv, vec4 drop) {
  if (abs(drop.w) < 0.0001 || drop.z <= 0.0) return 0.0;
  float d = length(uv - drop.xy);
  if (d >= drop.z) return 0.0;
  float t = clamp(d / drop.z, 0.0, 1.0);
  float profile = 0.5 + 0.5 * cos(t * 3.14159265);
  return profile * drop.w;
}

void main() {
  vec4 state = texture2D(u_prev, vUv);
  float h = state.r;
  float v = state.g;

  // 8-tap isotropic Laplacian kernel for clean circular wavefronts (zero square diamond artifacts!)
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

  float impulse = addDrop(vUv, u_dropA) + addDrop(vUv, u_dropB);
  h += v + impulse * 0.55;
  v += impulse * 0.45;

  // Gentle equilibrium restoring force prevents DC drift
  h *= 0.9965;

  // Soft PML boundary sponge absorbs energy cleanly near texture borders
  float bx = smoothstep(0.0, 0.085, vUv.x) * smoothstep(0.0, 0.085, 1.0 - vUv.x);
  float by = smoothstep(0.0, 0.085, vUv.y) * smoothstep(0.0, 0.085, 1.0 - vUv.y);
  float sponge = mix(0.84, 1.0, bx * by);
  h *= sponge;
  v *= sponge;

  // Clamp safely against extreme impulses
  h = clamp(h, -1.6, 1.6);
  v = clamp(v, -1.2, 1.2);

  gl_FragColor = vec4(h, v, lap, 1.0);
}
`;

/**
 * Real-time GPU Ping-Pong FBO 2D Wavefield Simulator with automatic Float32 DataTexture fallback.
 * Drives circular wavefront propagation, interference, surface normals, refraction, and caustics.
 */
export class WaveHeightfieldSim {
  public readonly size: number;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly useGpuFbo: boolean;

  // GPU FBO ping-pong state
  private rtA: THREE.WebGLRenderTarget | null = null;
  private rtB: THREE.WebGLRenderTarget | null = null;
  private simScene: THREE.Scene | null = null;
  private simCamera: THREE.OrthographicCamera | null = null;
  private simMat: THREE.ShaderMaterial | null = null;
  private simQuad: THREE.Mesh | null = null;

  // CPU fallback state (identical 8-tap isotropic Velocity-Verlet PDE)
  private cpuH: Float32Array | null = null;
  private cpuV: Float32Array | null = null;
  private cpuPixels: Float32Array | null = null;
  private cpuTex: THREE.DataTexture | null = null;

  private readonly pendingDrops: WaveDrop[] = [];
  private waveSpeed = 0.72;
  private waveDamping = 0.984;

  constructor(renderer: THREE.WebGLRenderer, size: number) {
    this.renderer = renderer;
    this.size = size;
    this.useGpuFbo = this.tryInitGpuFbo();

    if (!this.useGpuFbo) {
      this.initCpuFallback();
    }

    // Seed gentle calm harmonic ripples so even frame 0 / reduced-motion has photographic optical depth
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

      // Verify framebuffer completeness explicitly before trusting HalfFloat FBO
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
        },
      });
      this.simQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simMat);
      this.simScene.add(this.simQuad);

      // Clear both targets cleanly to zero height/velocity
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
    // Three crisp multi-scale harmonic ripples create immediate, unmistakable water physics & caustics
    this.addDrop(0.58, 0.44, 0.044, 0.44);
    for (let i = 0; i < 16; i++) this.step();
    this.addDrop(0.38, 0.56, 0.038, 0.36);
    for (let i = 0; i < 14; i++) this.step();
    this.addDrop(0.50, 0.36, 0.030, 0.28);
    for (let i = 0; i < 10; i++) this.step();
  }

  public setDynamics(speed: number, damping: number): void {
    this.waveSpeed = speed;
    this.waveDamping = damping;
  }

  public addDrop(u: number, v: number, radius: number, strength: number): void {
    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return;
    if (this.pendingDrops.length >= 4) this.pendingDrops.shift();
    this.pendingDrops.push({ u, v, radius, strength });
  }

  public get texture(): THREE.Texture {
    if (this.useGpuFbo && this.rtA) {
      return this.rtA.texture;
    }
    return this.cpuTex!;
  }

  public step(): void {
    const dropA = this.pendingDrops.shift();
    const dropB = this.pendingDrops.shift();

    if (this.useGpuFbo && this.rtA && this.rtB && this.simMat && this.simScene && this.simCamera) {
      this.simMat.uniforms.u_prev.value = this.rtA.texture;
      this.simMat.uniforms.u_speed.value = this.waveSpeed;
      this.simMat.uniforms.u_damping.value = this.waveDamping;

      const uA = this.simMat.uniforms.u_dropA.value as THREE.Vector4;
      const uB = this.simMat.uniforms.u_dropB.value as THREE.Vector4;
      if (dropA) uA.set(dropA.u, dropA.v, dropA.radius, dropA.strength);
      else uA.set(0.5, 0.5, 0, 0);

      if (dropB) uB.set(dropB.u, dropB.v, dropB.radius, dropB.strength);
      else uB.set(0.5, 0.5, 0, 0);

      const prevTarget = this.renderer.getRenderTarget();
      this.renderer.setRenderTarget(this.rtB);
      this.renderer.render(this.simScene, this.simCamera);
      this.renderer.setRenderTarget(prevTarget);

      // Ping-pong swap so rtA always holds the freshest simulation texture
      const tmp = this.rtA;
      this.rtA = this.rtB;
      this.rtB = tmp;
      return;
    }

    // CPU Fallback: identical Velocity-Verlet 8-tap isotropic PDE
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
            h[idx] += p * d.strength * 0.55;
            v[idx] += p * d.strength * 0.45;
          }
        }
      }
    };
    applyDropCpu(dropA);
    applyDropCpu(dropB);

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
        h[i] = Math.max(-1.6, Math.min(1.6, (h[i] + v[i]) * 0.9965 * sponge));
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
