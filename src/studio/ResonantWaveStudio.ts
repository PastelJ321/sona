import * as THREE from 'three';
import {
  MATERIAL_STUDY_LIGHTS,
  type MaterialStudyLightingId,
} from '../design/scenePalettes';
import type { DeviceClass } from '../hooks/useViewportProfile';
import { ChromaticDirector } from './ChromaticDirector';
import { MaterialLibrary } from './MaterialLibrary';
import { MaterialStudyStage } from './MaterialStudyStage';
import { ResonantWaterSurface } from './ResonantWaterSurface';
import { PointerDynamics } from './SpringPhysics';
import { buildStudioEnvironments, type StudioEnvTextures } from './StudioEnvironment';
import { WaveHeightfieldSim } from './WaveHeightfieldSim';
import { ResonantMatterSculpture } from './sculptures/ResonantMatterSculpture';

export interface ScrollChapters {
  heroExit: number;        // 0 = Hero, 1 = exited Hero
  interludeFocus: number;  // 0..1 Kinetic Threshold Bridge
  arcadeFocus: number;     // 0..1 서준이네 오락실 (Chromatic Resonance)
  asterismFocus: number;   // 0..1 Asterism Write (Optical Precision)
  arcadeMood: number;      // 0..1 Midnight Cobalt & Amber mood blend
  asterismMood: number;    // 0..1 Chalk & Mineral Cobalt precision blend
}

export interface StudioEngineOptions {
  canvas: HTMLCanvasElement;
  deviceClass: DeviceClass;
  prefersReducedMotion: boolean;
  onWebGLFailed: () => void;
}

export interface StudioPerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  qualityTier: 'high' | 'medium' | 'low';
  toneMapping: 'agx' | 'aces';
  dpr: number;
  reflectionSize: [number, number];
  mode: 'sculpture' | 'material-study';
}

declare global {
  interface Window {
    __SONA_STUDIO_STATS__?: StudioPerfStats;
  }
}

const SKY_VERT = `
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA 3.0 — Continuous Linear Atmospheric Cyclorama Shader.
 * Driven purely by ChromaticDirector linear uniforms so sky horizon, water reflection melt,
 * directional skylight glow, and subtle film grain belong to ONE unified optical world.
 */
const SKY_FRAG = `
precision highp float;

uniform float u_time;
uniform float u_planeY;
uniform vec2 u_pointer;
uniform vec3 u_horizon;
uniform vec3 u_mid;
uniform vec3 u_zenith;
uniform vec3 u_sunGlow;
uniform float u_sunStrength;
uniform float u_bridge;
uniform float u_spectral;

varying vec2 vUv;
varying vec3 vWorldPos;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float h = clamp((vWorldPos.y - u_planeY) / 11.4, 0.0, 1.0);
  float az = clamp(vWorldPos.x / 18.0, -1.0, 1.0);

  vec3 col = mix(u_horizon, u_mid, smoothstep(0.0, 0.42, h));
  col = mix(col, u_zenith, smoothstep(0.36, 1.0, h));

  // Tighter directional skylight scatter behind sculpture (never washes out dark cobalt skies!)
  vec2 sunRel = vec2(az - (0.14 + u_pointer.x * 0.08), h - (0.24 - u_pointer.y * 0.05));
  float sunGlow = exp(-dot(sunRel, sunRel) * 9.5);
  col += u_sunGlow * sunGlow * u_sunStrength;

  // Controlled diagonal optical sweep strictly during Act II Bridge / State 05 Spectral Moment
  float diag = (az * 0.72 + h * 0.65) - (0.22 + sin(u_time * 0.18) * 0.06);
  float sweep = exp(-diag * diag * 22.0) * (u_bridge * 0.09 + u_spectral * 0.16);
  col += u_sunGlow * sweep;

  // Ultra-fine photographic film grain eliminates 8-bit sky banding
  float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 29.0) - 0.5) * 0.007;
  col = max(vec3(0.0), col + grain);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * SONA 3.0 — RESONANT MATTER Real-Time 3D Studio Engine.
 *
 * Architectural pillars:
 * 1. AgX Filmic Tone Mapping (with ?tm=aces comparison mode) & strict Linear-sRGB color pipeline
 * 2. Real-time PCFSoftShadowMap architectural self-shadowing across split mineral shells & ribs
 * 3. Multisampled WebGL2 Planar Reflection RT + 5-tap water filter (zero jagged aliasing!)
 * 4. Single Neutral High-Contrast Studio PMREM + 6-Role Cinematic Lighting Rig + ChromaticDirector
 * 5. Pure Unified Sculptural World (ResonantMatterSculpture) with zero fake 3D TV monitor boxes
 * 6. Built-in Material Study Lab (?studio=material&light=neutral|warm|cool|chromatic|lowkey|directional)
 */
export class ResonantWaveStudio {
  private readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private reflectionCamera!: THREE.PerspectiveCamera;
  private reflectionRT: THREE.WebGLRenderTarget | null = null;
  private reflW = 640;
  private reflH = 360;

  private envTextures: StudioEnvTextures | null = null;
  private materials: MaterialLibrary | null = null;
  private waveSim: WaveHeightfieldSim | null = null;
  private waterSurface: ResonantWaterSurface | null = null;
  private sculpture: ResonantMatterSculpture | null = null;
  private studyStage: MaterialStudyStage | null = null;

  private readonly chromatic = new ChromaticDirector();

  private skyMat!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;

  // 6-Role Cinematic Lighting Rig
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private bounceLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private coreAccentLight!: THREE.PointLight;

  private readonly pointer = new PointerDynamics();
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly waterPlaneMath = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.35);
  private readonly waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.35);
  private readonly hitPoint = new THREE.Vector3();
  private readonly reflVP = new THREE.Matrix4();
  private readonly camLookTarget = new THREE.Vector3(0, 0.15, -1.35);
  private readonly tmpVec = new THREE.Vector3();

  private deviceClass: DeviceClass;
  private prefersReducedMotion: boolean;
  private qualityTier: 'high' | 'medium' | 'low';
  private toneMappingMode: 'agx' | 'aces' = 'agx';
  private studyLightingId: MaterialStudyLightingId | null = null;

  private targetChapters: ScrollChapters = {
    heroExit: 0,
    interludeFocus: 0,
    arcadeFocus: 0,
    asterismFocus: 0,
    arcadeMood: 0,
    asterismMood: 0,
  };
  private smoothChapters: ScrollChapters = { ...this.targetChapters };

  private arcadeShotIndex = 0;
  private spectralImpulse = 0;

  private rafId = 0;
  private isRunning = false;
  private isVisible = true;
  private disposed = false;
  private elapsed = 0;
  private lastTs = 0;
  private ambientDropTimer = 0;
  private prevScrollSum = 0;

  private lastWaterUv: { u: number; v: number } | null = null;
  private pointerWorldXZ: [number, number] = [0, 0];
  private pointerActiveStrength = 0;

  // Adaptive performance telemetry
  private fpsAccum = 0;
  private fpsFrames = 0;
  private smoothFps = 60;
  private smoothFrameMs = 16.6;
  private slowFrameStreak = 0;

  constructor(options: StudioEngineOptions) {
    this.canvas = options.canvas;
    this.deviceClass = options.deviceClass;
    this.prefersReducedMotion = options.prefersReducedMotion;
    this.qualityTier =
      options.deviceClass === 'mobile'
        ? 'medium'
        : options.deviceClass === 'tablet-portrait'
          ? 'medium'
          : 'high';

    this.parseDiagnosticParams();

    if (!this.init()) {
      options.onWebGLFailed();
      return;
    }

    this.bindEvents();
    this.resize();

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    } else {
      this.start();
    }
  }

  private parseDiagnosticParams(): void {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tm') === 'aces') {
      this.toneMappingMode = 'aces';
    }
    if (params.get('studio') === 'material') {
      const lightParam = params.get('light') as MaterialStudyLightingId | null;
      const valid: MaterialStudyLightingId[] = [
        'neutral',
        'warm',
        'cool',
        'chromatic',
        'lowkey',
        'directional',
      ];
      this.studyLightingId = lightParam && valid.includes(lightParam) ? lightParam : 'neutral';
    }
  }

  private init(): boolean {
    try {
      const isMobile = this.deviceClass === 'mobile';
      const renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });

      renderer.toneMapping =
        this.toneMappingMode === 'aces'
          ? THREE.ACESFilmicToneMapping
          : THREE.AgXToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      // Real-time architectural soft shadows (key upgrade over 2.0!)
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.localClippingEnabled = true;
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#D9DFE1');

      this.envTextures = buildStudioEnvironments(renderer);
      this.scene.environment = this.envTextures.architectural.texture;
      this.scene.environmentIntensity = 0.92;

      this.camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);
      this.camera.position.set(0, 1.08, 8.8);
      this.camera.lookAt(this.camLookTarget);

      this.reflectionCamera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);

      const isWebGL2 = renderer.capabilities.isWebGL2;
      const canHalfFloat =
        isWebGL2 &&
        (renderer.extensions.has('EXT_color_buffer_half_float') ||
          renderer.extensions.has('EXT_color_buffer_float'));

      // Multisampled WebGL2 reflection target eliminates jagged stair-stepped water reflections!
      const reflSamples = isWebGL2 ? (isMobile ? 0 : this.deviceClass === 'desktop' ? 4 : 2) : 0;
      this.reflectionRT = new THREE.WebGLRenderTarget(this.reflW, this.reflH, {
        type: canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
        samples: reflSamples,
      });

      this.skyMat = new THREE.ShaderMaterial({
        depthWrite: false,
        uniforms: {
          u_time: { value: 0 },
          u_planeY: { value: -1.35 },
          u_pointer: { value: new THREE.Vector2(0, 0) },
          u_horizon: { value: new THREE.Color('#EAE2D4') },
          u_mid: { value: new THREE.Color('#CEDAE0') },
          u_zenith: { value: new THREE.Color('#7F9FB0') },
          u_sunGlow: { value: new THREE.Color('#F5DFBA') },
          u_sunStrength: { value: 0.24 },
          u_bridge: { value: 0 },
          u_spectral: { value: 0 },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      });
      this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(86, 56), this.skyMat);
      this.skyMesh.position.set(0, 6.2, -17.0);
      this.scene.add(this.skyMesh);

      // 6-Role Cinematic Studio Lighting Rig
      this.hemiLight = new THREE.HemisphereLight(0xd5e4ed, 0x1e3c4a, 0.68);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.DirectionalLight(0xfff0d6, 3.15);
      this.keyLight.position.set(6.2, 8.2, 5.8);
      this.keyLight.castShadow = true;
      const shadowSize = isMobile ? 512 : 1024;
      this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
      this.keyLight.shadow.camera.near = 1.5;
      this.keyLight.shadow.camera.far = 24;
      this.keyLight.shadow.camera.left = -5.2;
      this.keyLight.shadow.camera.right = 5.2;
      this.keyLight.shadow.camera.top = 5.2;
      this.keyLight.shadow.camera.bottom = -4.0;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.025;
      this.scene.add(this.keyLight);

      this.fillLight = new THREE.DirectionalLight(0x8fb4cc, 0.82);
      this.fillLight.position.set(-7.5, 3.6, 5.2);
      this.scene.add(this.fillLight);

      this.rimLight = new THREE.DirectionalLight(0xc5dce7, 1.25);
      this.rimLight.position.set(-2.4, 5.0, -7.8);
      this.scene.add(this.rimLight);

      // Upward bounce light simulating Petrol / Cobalt water reflection illuminating sculpture underside
      this.bounceLight = new THREE.DirectionalLight(0x254c5c, 0.72);
      this.bounceLight.position.set(0.0, -6.5, 2.5);
      this.scene.add(this.bounceLight);

      // Localized Practical Core Accent Light nested inside the Cast Optical Prism
      this.coreAccentLight = new THREE.PointLight(0xe3aa54, 3.2, 8.5, 1.6);
      this.coreAccentLight.position.set(0, 0.2, -1.1);
      this.scene.add(this.coreAccentLight);

      // Fixed-Timestep 60Hz GPU Wavefield Simulator + Architectural Mirror Basin
      const simSize = isMobile ? 128 : 192;
      this.waveSim = new WaveHeightfieldSim(renderer, simSize);
      this.waterSurface = new ResonantWaterSurface(this.waveSim.texture, simSize, isMobile);
      this.scene.add(this.waterSurface.mesh);

      // Tactile Architectural Material Library
      this.materials = new MaterialLibrary(isMobile);

      if (this.studyLightingId) {
        this.studyStage = new MaterialStudyStage(this.materials);
        this.scene.add(this.studyStage.group);
      } else {
        this.sculpture = new ResonantMatterSculpture(this.materials);
        this.scene.add(this.sculpture.group);
      }

      return true;
    } catch {
      return false;
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.stop();
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.resize();
    if (!this.prefersReducedMotion) this.start();
    else this.renderFrame(0.016);
  };

  private bindEvents(): void {
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  public updateEnvironment(env: {
    deviceClass: DeviceClass;
    prefersReducedMotion: boolean;
  }): void {
    const motionChanged = env.prefersReducedMotion !== this.prefersReducedMotion;
    this.deviceClass = env.deviceClass;
    this.prefersReducedMotion = env.prefersReducedMotion;
    this.resize();

    if (motionChanged) {
      if (this.prefersReducedMotion) {
        this.stop();
        this.renderFrame(0.016);
      } else if (this.isVisible) {
        this.start();
      }
    }
  }

  public resize(): void {
    if (!this.renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    const tierDprCap =
      this.qualityTier === 'low'
        ? 1.0
        : this.qualityTier === 'medium'
          ? 1.35
          : w >= 1800
            ? 1.45
            : 1.75;
    const dpr = Math.min(window.devicePixelRatio || 1, tierDprCap);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov =
      aspect < 0.65 ? 41 : aspect < 0.85 ? 39 : aspect < 1.15 ? 37 : aspect > 2.0 ? 33 : 35;
    this.camera.updateProjectionMatrix();

    if (this.reflectionRT) {
      const reflScale =
        this.qualityTier === 'low'
          ? 0.36
          : this.deviceClass === 'mobile'
            ? 0.48
            : this.deviceClass === 'desktop'
              ? 0.62
              : 0.54;
      const maxW = this.deviceClass === 'desktop' ? 960 : 640;
      const maxH = this.deviceClass === 'desktop' ? 540 : 440;
      this.reflW = Math.min(maxW, Math.max(224, Math.round(w * reflScale)));
      this.reflH = Math.min(maxH, Math.max(160, Math.round(h * reflScale)));
      this.reflectionRT.setSize(this.reflW, this.reflH);
    }

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    }
  }

  public setVisible(visible: boolean): void {
    this.isVisible = visible;
    if (visible && !this.prefersReducedMotion) {
      this.start();
    } else if (!visible) {
      this.stop();
    }
  }

  public setScrollChapters(next: ScrollChapters): void {
    const scrollSum = next.heroExit + next.arcadeFocus + next.asterismFocus;
    const scrollDelta = Math.abs(scrollSum - this.prevScrollSum);
    this.prevScrollSum = scrollSum;

    if (scrollDelta > 0.045 && !this.prefersReducedMotion) {
      this.waveSim?.addDrop(
        0.5 + (Math.random() - 0.5) * 0.14,
        0.48 + (Math.random() - 0.5) * 0.1,
        0.038,
        Math.min(0.16, scrollDelta * 0.34),
      );
    }

    this.targetChapters = next;
    if (this.prefersReducedMotion) {
      this.smoothChapters = { ...next };
      this.renderFrame(0.016);
    }
  }

  public setPointer(normX: number, normY: number, isDragging = false): void {
    this.pointer.setNormalized(normX, normY, isDragging);
    this.pointerActiveStrength = 1.0;

    if (!this.waveSim || !this.waterSurface || this.prefersReducedMotion) return;

    this.ndc.set(normX * 2 - 1, -(normY * 2 - 1));
    this.raycaster.setFromCamera(this.ndc, this.camera);

    if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
      this.pointerWorldXZ = [this.hitPoint.x, this.hitPoint.z];
      const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
      if (uv) {
        if (this.lastWaterUv) {
          const segDist = Math.hypot(uv.u - this.lastWaterUv.u, uv.v - this.lastWaterUv.v);
          if (segDist > 0.0025 && segDist < 0.22) {
            const speedFactor = Math.min(1, 0.22 + this.pointer.speed * 0.85);
            const dragMult = isDragging ? 1.55 : 1.0;
            const radius = (isDragging ? 0.023 : 0.017) + speedFactor * 0.01;
            const strength =
              (0.05 + speedFactor * 0.10) *
              dragMult *
              (1 - this.smoothChapters.asterismMood * 0.38);
            this.waveSim.addWakeSegment(
              this.lastWaterUv.u,
              this.lastWaterUv.v,
              uv.u,
              uv.v,
              radius,
              strength,
            );
          }
        }
        this.lastWaterUv = uv;
      } else {
        this.lastWaterUv = null;
      }
    }
  }

  public endDrag(): void {
    this.pointer.endDrag();
    this.lastWaterUv = null;
  }

  public clearPointer(): void {
    this.pointer.release();
    this.lastWaterUv = null;
  }

  public handleClick(clientX: number, clientY: number): void {
    if (!this.renderer || !this.sculpture) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    this.pointer.triggerClickImpulse(0.95);
    this.spectralImpulse = Math.min(1.0, this.spectralImpulse + 0.85);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const hits = this.raycaster.intersectObject(this.sculpture.hitMesh, false);
    if (hits.length > 0) {
      this.sculpture.triggerResonancePulse(1.08);
      const [cA, cB] = this.sculpture.getShorelineContacts();
      if (this.waveSim && this.waterSurface) {
        const uvA = this.waterSurface.worldToWaveUv(this.tmpVec.set(cA[0], -1.35, cA[1]));
        if (uvA) this.waveSim.addDrop(uvA.u, uvA.v, 0.036, 0.34);
        const uvB = this.waterSurface.worldToWaveUv(this.tmpVec.set(cB[0], -1.35, cB[1]));
        if (uvB) this.waveSim.addDrop(uvB.u, uvB.v, 0.032, 0.3);
      }
    } else if (this.waveSim && this.waterSurface) {
      if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
        const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
        if (uv) this.waveSim.addDrop(uv.u, uv.v, 0.036, 0.34);
      }
      this.sculpture.triggerResonancePulse(0.62);
    }

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    }
  }

  /**
   * Project tab switching triggers a coherent physical resonance & optical warmth shift
   * in the sculptural world without overlaying fake 3D TV screens!
   */
  public triggerProjectResonance(project: 'arcade' | 'asterism', shotIndex: number): void {
    if (project === 'arcade') {
      this.arcadeShotIndex = shotIndex;
      this.spectralImpulse = Math.min(1.0, this.spectralImpulse + 0.72);
      this.sculpture?.triggerResonancePulse(0.88);
      this.waveSim?.addDrop(0.58, 0.48, 0.04, 0.3);
    } else {
      this.spectralImpulse = Math.min(1.0, this.spectralImpulse + 0.38);
      this.sculpture?.triggerResonancePulse(0.55);
      this.waveSim?.addDrop(0.42, 0.48, 0.038, 0.18);
    }
    if (this.prefersReducedMotion) this.renderFrame(0.016);
  }

  public start(): void {
    if (this.isRunning || this.disposed || this.prefersReducedMotion) return;
    this.isRunning = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private tick = (now: number): void => {
    if (!this.isRunning || this.disposed) return;
    const rawMs = Math.min(48, Math.max(4, now - this.lastTs));
    this.lastTs = now;
    this.updatePerfTelemetry(rawMs);
    this.renderFrame(rawMs / 1000);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private updatePerfTelemetry(frameMs: number): void {
    this.fpsAccum += frameMs;
    this.fpsFrames++;
    if (this.fpsAccum >= 500) {
      this.smoothFrameMs = this.fpsAccum / this.fpsFrames;
      this.smoothFps = Math.round(1000 / Math.max(1, this.smoothFrameMs));
      this.fpsAccum = 0;
      this.fpsFrames = 0;

      // Adaptive quality downscale only if persistently sluggish (never alters artistic palette!)
      if (this.smoothFps < 26 && this.qualityTier !== 'low') {
        this.slowFrameStreak++;
        if (this.slowFrameStreak >= 4) {
          this.qualityTier = this.qualityTier === 'high' ? 'medium' : 'low';
          this.slowFrameStreak = 0;
          this.resize();
        }
      } else {
        this.slowFrameStreak = 0;
      }

      if (typeof window !== 'undefined' && this.renderer) {
        window.__SONA_STUDIO_STATS__ = {
          fps: this.smoothFps,
          frameMs: Number(this.smoothFrameMs.toFixed(1)),
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          qualityTier: this.qualityTier,
          toneMapping: this.toneMappingMode,
          dpr: Number(this.renderer.getPixelRatio().toFixed(2)),
          reflectionSize: [this.reflW, this.reflH],
          mode: this.studyStage ? 'material-study' : 'sculpture',
        };
      }
    }
  }

  private renderPlanarReflectionPass(planeY: number): void {
    if (!this.renderer || !this.reflectionRT || !this.waterSurface) return;

    this.reflectionCamera.fov = this.camera.fov;
    this.reflectionCamera.aspect = this.camera.aspect;
    this.reflectionCamera.near = this.camera.near;
    this.reflectionCamera.far = this.camera.far;
    this.reflectionCamera.position.set(
      this.camera.position.x,
      2 * planeY - this.camera.position.y,
      this.camera.position.z,
    );
    this.reflectionCamera.up.set(0, 1, 0);
    this.reflectionCamera.lookAt(
      this.camLookTarget.x,
      2 * planeY - this.camLookTarget.y,
      this.camLookTarget.z,
    );
    this.reflectionCamera.updateProjectionMatrix();
    this.reflectionCamera.updateMatrixWorld();

    this.reflVP.multiplyMatrices(
      this.reflectionCamera.projectionMatrix,
      this.reflectionCamera.matrixWorldInverse,
    );

    this.waterSurface.mesh.visible = false;
    this.sculpture?.setReflectionPassMode(true);
    this.studyStage?.setReflectionPassMode(true);

    const prevClipping = this.renderer.clippingPlanes;
    this.renderer.clippingPlanes = [this.waterClipPlane];

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.reflectionRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.reflectionCamera);
    this.renderer.setRenderTarget(prevTarget);

    this.renderer.clippingPlanes = prevClipping;
    this.sculpture?.setReflectionPassMode(false);
    this.studyStage?.setReflectionPassMode(false);
    this.waterSurface.mesh.visible = true;

    this.waterSurface.setReflection(this.reflectionRT.texture, this.reflVP, this.reflW, this.reflH);
  }

  private renderMaterialStudyFrame(dt: number): void {
    if (!this.renderer || !this.studyStage || !this.studyLightingId) return;
    const preset = MATERIAL_STUDY_LIGHTS[this.studyLightingId];
    const planeY = this.waterSurface!.planeY;

    this.skyMesh.visible = false;
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.set(preset.bg);
    }

    this.keyLight.color.set(preset.keyColor);
    this.keyLight.intensity = preset.keyIntensity;
    this.keyLight.position.set(...preset.keyPos);

    this.fillLight.color.set(preset.fillColor);
    this.fillLight.intensity = preset.fillIntensity;
    this.fillLight.position.set(...preset.fillPos);

    this.rimLight.color.set(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
    this.rimLight.position.set(...preset.rimPos);

    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.hemiLight.intensity = preset.hemiIntensity;
    this.bounceLight.intensity = 0.28;
    this.coreAccentLight.position.set(2.7, planeY + 1.05, -0.5);
    this.coreAccentLight.intensity = preset.id === 'chromatic' ? 6.5 : 2.2;

    this.scene.environmentIntensity = preset.envIntensity;
    this.renderer.toneMappingExposure = preset.exposure;

    this.camera.position.set(0, 0.72, 7.6);
    this.camLookTarget.set(0, -0.45, -0.6);
    this.camera.lookAt(this.camLookTarget);

    this.waveSim?.update(dt);
    this.studyStage.update(this.elapsed, planeY);
    this.renderPlanarReflectionPass(planeY);

    const chromaticFrame = this.chromatic.update({
      heroExit: 0,
      interludeFocus: 0,
      arcadeFocus: preset.id === 'chromatic' ? 1 : 0,
      asterismFocus: preset.id === 'cool' ? 1 : 0,
      arcadeMood: preset.id === 'chromatic' || preset.id === 'lowkey' ? 0.9 : 0,
      asterismMood: preset.id === 'cool' ? 0.85 : 0,
      spectralImpulse: 0,
      arcadeShotIndex: 0,
    });
    chromaticFrame.skyHorizon.set(preset.bg);
    chromaticFrame.skyZenith.set(preset.bg);

    this.waterSurface?.update({
      waveTexture: this.waveSim!.texture,
      elapsed: this.elapsed,
      chromatic: chromaticFrame,
      monumentContact: 0,
      contactA: [0, 0],
      contactB: [0, 0],
      pointerWorldXZ: [0, 0],
      pointerActive: 0,
      energy: 0.2,
      reducedMotion: this.prefersReducedMotion,
    });

    this.renderer.render(this.scene, this.camera);
  }

  private renderFrame(dt: number): void {
    if (!this.renderer) return;
    this.elapsed += dt;
    this.pointerActiveStrength *= Math.exp(-dt * 2.1);
    this.spectralImpulse *= Math.exp(-dt * 1.9);

    if (this.studyStage && this.studyLightingId) {
      this.renderMaterialStudyFrame(dt);
      return;
    }

    const maxDelta = Math.max(
      Math.abs(this.targetChapters.heroExit - this.smoothChapters.heroExit),
      Math.abs(this.targetChapters.arcadeFocus - this.smoothChapters.arcadeFocus),
      Math.abs(this.targetChapters.asterismFocus - this.smoothChapters.asterismFocus),
      Math.abs(this.targetChapters.arcadeMood - this.smoothChapters.arcadeMood),
      Math.abs(this.targetChapters.asterismMood - this.smoothChapters.asterismMood),
    );
    const chLerp = this.prefersReducedMotion ? 1 : Math.min(1, dt * (maxDelta > 0.35 ? 22.0 : 11.5));

    this.smoothChapters.heroExit += (this.targetChapters.heroExit - this.smoothChapters.heroExit) * chLerp;
    this.smoothChapters.interludeFocus +=
      (this.targetChapters.interludeFocus - this.smoothChapters.interludeFocus) * chLerp;
    this.smoothChapters.arcadeFocus +=
      (this.targetChapters.arcadeFocus - this.smoothChapters.arcadeFocus) * chLerp;
    this.smoothChapters.asterismFocus +=
      (this.targetChapters.asterismFocus - this.smoothChapters.asterismFocus) * chLerp;
    this.smoothChapters.arcadeMood +=
      (this.targetChapters.arcadeMood - this.smoothChapters.arcadeMood) * chLerp;
    this.smoothChapters.asterismMood +=
      (this.targetChapters.asterismMood - this.smoothChapters.asterismMood) * chLerp;

    if (this.targetChapters.arcadeFocus < 0.02 && this.smoothChapters.asterismMood > 0.35) {
      this.smoothChapters.arcadeFocus = 0;
    }

    this.pointer.update(dt);

    const { heroExit, interludeFocus, arcadeFocus, asterismFocus, arcadeMood, asterismMood } =
      this.smoothChapters;

    // 1. Fixed-Timestep 60Hz Wave Physics
    if (this.waveSim && !this.prefersReducedMotion) {
      const waveSpeed = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.56, 0.74, arcadeMood),
        0.44,
        asterismMood,
      );
      const waveDamp = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.986, 0.984, arcadeMood),
        0.979,
        asterismMood,
      );
      this.waveSim.setDynamics(waveSpeed, waveDamp);

      this.ambientDropTimer += dt;
      const dropInterval = arcadeMood > 0.5 ? 2.5 : asterismMood > 0.5 ? 4.4 : 3.6;
      if (this.ambientDropTimer > dropInterval) {
        this.ambientDropTimer = 0;
        const dropU = 0.44 + Math.sin(this.elapsed * 0.62) * 0.16;
        const dropV = 0.47 + Math.cos(this.elapsed * 0.46) * 0.11;
        this.waveSim.addDrop(dropU, dropV, 0.024, asterismMood > 0.5 ? 0.08 : 0.14);
      }
      this.waveSim.update(dt);
    }

    // 2. Unified Chromatic Director Evaluation (Linear 3D + OKLab DOM Sync)
    const chromaticState = this.chromatic.update({
      heroExit,
      interludeFocus,
      arcadeFocus,
      asterismFocus,
      arcadeMood,
      asterismMood,
      spectralImpulse: this.spectralImpulse,
      arcadeShotIndex: this.arcadeShotIndex,
    });

    // 3. Sky Cyclorama & Environment Continuity (Smooth Environment Rotation — Zero PMREM Popping!)
    const su = this.skyMat.uniforms;
    su.u_time.value = this.prefersReducedMotion ? 0 : this.elapsed;
    (su.u_pointer.value as THREE.Vector2).set(this.pointer.heavyX.value, this.pointer.heavyY.value);
    (su.u_horizon.value as THREE.Color).copy(chromaticState.skyHorizon);
    (su.u_mid.value as THREE.Color).copy(chromaticState.skyMid);
    (su.u_zenith.value as THREE.Color).copy(chromaticState.skyZenith);
    (su.u_sunGlow.value as THREE.Color).copy(chromaticState.sunGlow);
    su.u_sunStrength.value = chromaticState.sunGlowStrength;
    su.u_bridge.value = interludeFocus;
    su.u_spectral.value = this.spectralImpulse;

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(chromaticState.sceneBackground);
    }
    this.scene.environmentIntensity = chromaticState.envIntensity;
    this.scene.environmentRotation.set(
      0,
      arcadeMood * 0.65 - asterismMood * 0.55 + this.pointer.heavyX.value * 0.18,
      0,
    );
    this.renderer.toneMappingExposure = chromaticState.exposure;

    // 4. 6-Role Cinematic Lighting Rig Sync
    this.hemiLight.color.copy(chromaticState.hemiSky);
    this.hemiLight.groundColor.copy(chromaticState.hemiGround);
    this.hemiLight.intensity = chromaticState.hemiIntensity;

    this.keyLight.color.copy(chromaticState.keyColor);
    this.keyLight.intensity = chromaticState.keyIntensity;
    this.keyLight.position.set(
      THREE.MathUtils.lerp(6.4, -5.8, asterismMood) + this.pointer.heavyX.value * 1.4,
      8.2 - arcadeMood * 1.1 - this.pointer.heavyY.value * 0.8,
      5.8 + arcadeMood * 0.8,
    );

    this.fillLight.color.copy(chromaticState.fillColor);
    this.fillLight.intensity = chromaticState.fillIntensity;

    this.rimLight.color.copy(chromaticState.rimColor);
    this.rimLight.intensity = chromaticState.rimIntensity;
    this.rimLight.position.set(
      -2.4 + arcadeMood * 4.2 + this.pointer.midX.value * 1.8,
      5.0,
      -7.8,
    );

    this.bounceLight.color.copy(chromaticState.bounceColor);
    this.bounceLight.intensity = chromaticState.bounceIntensity;

    // 5. Independent Aspect-Aware Camera Choreography (Fixes Portrait Empty-Sky Bug!)
    const aspect = this.camera.aspect;
    const isMobile = this.deviceClass === 'mobile';
    const isTabletPort = this.deviceClass === 'tablet-portrait';
    const isPortrait = isMobile || isTabletPort;
    const isTabletLand = this.deviceClass === 'tablet-landscape';
    const exhWeight = Math.max(arcadeFocus, asterismFocus);

    const camZ =
      (isMobile ? 8.3 : isTabletPort ? 8.1 : isTabletLand ? 9.1 : aspect > 2.0 ? 9.2 : 8.65) +
      interludeFocus * 0.65 -
      exhWeight * 0.2;

    // Portrait framing positions sculpture & reflection cleanly in upper-mid gallery zone (zero 250px empty sky!)
    const camY = isPortrait
      ? THREE.MathUtils.lerp(0.92, 1.05, exhWeight)
      : THREE.MathUtils.lerp(1.06, 0.92, exhWeight);

    const ptrCamX = this.pointer.heavyX.value * (isPortrait ? 0.14 : 0.44);
    const ptrCamY = -this.pointer.heavyY.value * (isPortrait ? 0.08 : 0.2);

    this.camera.position.set(ptrCamX, camY + ptrCamY, camZ);
    this.camLookTarget.set(
      THREE.MathUtils.lerp(0, isPortrait ? 0 : arcadeMood > asterismMood ? -0.26 : 0.26, exhWeight),
      isPortrait
        ? THREE.MathUtils.lerp(-0.92, -1.65, exhWeight)
        : THREE.MathUtils.lerp(0.08, 0.12, exhWeight),
      -1.35,
    );
    this.camera.lookAt(this.camLookTarget);

    // 6. Update Unified Sculptural World BEFORE Planar Reflection Pass
    const planeY = this.waterSurface!.planeY;
    this.sculpture?.update({
      dt,
      elapsed: this.elapsed,
      pointer: this.pointer,
      chromatic: chromaticState,
      heroExit,
      interludeFocus,
      arcadeFocus,
      asterismFocus,
      arcadeMood,
      asterismMood,
      waterPlaneY: planeY,
      deviceClass: this.deviceClass,
      aspect,
      reducedMotion: this.prefersReducedMotion,
    });

    // Lock internal practical Core Accent Light cleanly inside the optical prism cavity
    if (this.sculpture) {
      this.coreAccentLight.position.copy(this.sculpture.coreWorldPos);
      this.coreAccentLight.position.z += 0.45;
      this.coreAccentLight.color.copy(chromaticState.coreColor);
      this.coreAccentLight.intensity = chromaticState.coreIntensity;
    }

    // 7. Render Multisampled Real-Time 3D Planar Reflection Pass
    this.renderPlanarReflectionPass(planeY);

    // 8. Sync Architectural Water Basin with Shoreline Contacts & Continuous Chromatic State
    const [contactA, contactB] = this.sculpture
      ? this.sculpture.getShorelineContacts()
      : ([[-1.3, -1.2], [1.3, -1.2]] as [[number, number], [number, number]]);

    this.waterSurface?.update({
      waveTexture: this.waveSim!.texture,
      elapsed: this.elapsed,
      chromatic: chromaticState,
      monumentContact: 1.0,
      contactA,
      contactB,
      pointerWorldXZ: this.pointerWorldXZ,
      pointerActive: this.pointerActiveStrength,
      energy: this.pointer.energy.value + this.spectralImpulse * 0.5,
      reducedMotion: this.prefersReducedMotion,
    });

    // 9. Final Main Pass
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    this.chromatic.resetDomTokens();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.sculpture?.dispose();
    this.studyStage?.dispose();

    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
      }
    });
    this.reflectionRT?.dispose();
    this.skyMat?.dispose();
    this.waterSurface?.dispose();
    this.waveSim?.dispose();
    this.materials?.dispose();
    this.envTextures?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}
