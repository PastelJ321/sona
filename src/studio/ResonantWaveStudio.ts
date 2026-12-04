import * as THREE from 'three';
import type { DeviceClass } from '../hooks/useViewportProfile';
import { MaterialLibrary } from './MaterialLibrary';
import { ResonantWaterSurface } from './ResonantWaterSurface';
import { PointerDynamics } from './SpringPhysics';
import { buildStudioEnvironments, type StudioEnvTextures } from './StudioEnvironment';
import { WaveHeightfieldSim } from './WaveHeightfieldSim';
import { ResonantMonument } from './sculptures/ResonantMonument';

export interface ScrollChapters {
  heroExit: number;        // 0 = Hero, 1 = exited Hero
  interludeFocus: number;  // 0..1 Wave propagation bridge
  arcadeFocus: number;     // 0..1 서준이네 오락실 (Chromatic Pulse)
  asterismFocus: number;   // 0..1 Asterism Write (Quiet Daylight)
  arcadeMood: number;      // 0..1 Chromatic cobalt-rose palette blend
  asterismMood: number;    // 0..1 Porcelain ivory & sea-glass calm blend
}

export interface StudioEngineOptions {
  canvas: HTMLCanvasElement;
  deviceClass: DeviceClass;
  prefersReducedMotion: boolean;
  onWebGLFailed: () => void;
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
 * World-Elevation Linear Atmospheric Sky Cyclorama.
 * Unifies Hero Luminous Pastel, Arcade Chromatic Pulse, and Asterism Quiet Porcelain
 * through one continuous elevation-matched light horizon with zero seam across water reflections.
 */
const SKY_FRAG = `
precision highp float;

uniform float u_time;
uniform float u_arcade;
uniform float u_asterism;
uniform float u_interlude;
uniform float u_planeY;
uniform vec2 u_pointer;
uniform vec3 u_arcadeAccent;

varying vec2 vUv;
varying vec3 vWorldPos;

vec3 srgbToLin(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float h = clamp((vWorldPos.y - u_planeY) / 10.6, 0.0, 1.0);
  float az = clamp(vWorldPos.x / 18.0, -1.0, 1.0);

  // HERO: Soft Peach horizon -> Warm Rose -> Lavender Mist -> Sky Reflection Blue
  vec3 hBot = srgbToLin(vec3(0.985, 0.765, 0.695));
  vec3 hLow = srgbToLin(vec3(0.980, 0.725, 0.745));
  vec3 hMid = srgbToLin(vec3(0.835, 0.735, 0.965));
  vec3 hTop = srgbToLin(vec3(0.545, 0.795, 0.985));
  vec3 heroCol = mix(hBot, hLow, smoothstep(0.0, 0.26, h));
  heroCol = mix(heroCol, hMid, smoothstep(0.22, 0.60, h));
  heroCol = mix(heroCol, hTop, smoothstep(0.54, 1.0, h));

  // Soft apricot atmospheric sunlight glow behind the Monument
  vec2 sunRel = vec2(az - (0.12 + u_pointer.x * 0.08), h - (0.28 - u_pointer.y * 0.04));
  float sunGlow = exp(-dot(sunRel, sunRel) * 4.8);
  heroCol += srgbToLin(vec3(1.0, 0.86, 0.72)) * sunGlow * 0.24;

  // ARCADE: Deep Cobalt-Indigo sky melting into Twilight Plum horizon with game-reactive rim bloom
  vec3 aBot = srgbToLin(vec3(0.21, 0.17, 0.44));
  vec3 aMid = srgbToLin(vec3(0.13, 0.16, 0.40));
  vec3 aTop = srgbToLin(vec3(0.07, 0.10, 0.26));
  vec3 arcCol = mix(aBot, aMid, smoothstep(0.0, 0.40, h));
  arcCol = mix(arcCol, aTop, smoothstep(0.36, 1.0, h));

  vec2 arcRel = vec2(az - 0.34, h - 0.26);
  arcCol += u_arcadeAccent * exp(-dot(arcRel, arcRel) * 6.0) * 0.24;

  // ASTERISM: Warm Sunlit Porcelain Ivory horizon -> Delicate Sea Glass -> Clear Sky Reflection
  vec3 sBot = srgbToLin(vec3(0.992, 0.955, 0.885));
  vec3 sMid = srgbToLin(vec3(0.925, 0.955, 0.938));
  vec3 sTop = srgbToLin(vec3(0.765, 0.895, 0.978));
  vec3 astCol = mix(sBot, sMid, smoothstep(0.0, 0.44, h));
  astCol = mix(astCol, sTop, smoothstep(0.40, 1.0, h));

  vec3 col = mix(heroCol, arcCol, u_arcade);
  col = mix(col, astCol, u_asterism);

  // Subtle atmospheric phase-interference wave light across the sky
  float wave = sin(az * 4.5 - u_time * 0.22 + sin(h * 4.8) * 0.55);
  float ribbon = 1.0 - smoothstep(0.0, 0.032, abs(wave));
  col += vec3(0.96, 0.92, 0.89) * ribbon * (0.015 + u_interlude * 0.04) * (1.0 - u_asterism * 0.65);

  float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 29.0) - 0.5) * 0.007;
  col = max(vec3(0.0), col + grain);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * SONA — Unified Wavefield, Planar Reflection & Evolving Monument Studio Engine.
 * Drives ONE shared monumental 3D sculpture across Hero, Bridge, Arcade, and Asterism,
 * replacing isolated literal project dioramas with one continuous spatial light exhibition.
 */
export class ResonantWaveStudio {
  private readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private reflectionCamera!: THREE.PerspectiveCamera;
  private reflectionRT: THREE.WebGLRenderTarget | null = null;

  private envTextures: StudioEnvTextures | null = null;
  private materials: MaterialLibrary | null = null;
  private waveSim: WaveHeightfieldSim | null = null;
  private waterSurface: ResonantWaterSurface | null = null;
  private monument!: ResonantMonument;

  private skyMat!: THREE.ShaderMaterial;
  private keyLight!: THREE.DirectionalLight;
  private fillLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private pointerLight!: THREE.PointLight;

  private readonly pointer = new PointerDynamics();
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly waterPlaneMath = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.35);
  private readonly waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.35);
  private readonly hitPoint = new THREE.Vector3();
  private readonly reflVP = new THREE.Matrix4();
  private readonly camLookTarget = new THREE.Vector3(0, -0.15, -1.2);

  private deviceClass: DeviceClass;
  private prefersReducedMotion: boolean;
  private activeEnvMode: 'luminous' | 'chromatic' | 'porcelain' = 'luminous';

  private targetChapters: ScrollChapters = {
    heroExit: 0,
    interludeFocus: 0,
    arcadeFocus: 0,
    asterismFocus: 0,
    arcadeMood: 0,
    asterismMood: 0,
  };
  private smoothChapters: ScrollChapters = { ...this.targetChapters };

  private readonly bgHero = new THREE.Color('#F3D1C5');
  private readonly bgArcade = new THREE.Color('#181E49');
  private readonly bgAsterism = new THREE.Color('#F6F1E7');
  private readonly tmpCol = new THREE.Color();
  private readonly tmpLight = new THREE.Color();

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

  constructor(options: StudioEngineOptions) {
    this.canvas = options.canvas;
    this.deviceClass = options.deviceClass;
    this.prefersReducedMotion = options.prefersReducedMotion;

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

  private init(): boolean {
    try {
      const isMobile = this.deviceClass === 'mobile';
      const renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = false;
      renderer.localClippingEnabled = true;
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.background = this.bgHero.clone();

      this.envTextures = buildStudioEnvironments(renderer);
      this.scene.environment = this.envTextures.luminousDaylight.texture;
      this.scene.environmentIntensity = 1.15;

      this.camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);
      this.camera.position.set(0, 1.12, 8.6);
      this.camera.lookAt(this.camLookTarget);

      this.reflectionCamera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);

      const canHalfFloat =
        renderer.capabilities.isWebGL2 &&
        (renderer.extensions.has('EXT_color_buffer_half_float') ||
          renderer.extensions.has('EXT_color_buffer_float'));

      this.reflectionRT = new THREE.WebGLRenderTarget(512, 288, {
        type: canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
      });

      this.skyMat = new THREE.ShaderMaterial({
        depthWrite: false,
        uniforms: {
          u_time: { value: 0 },
          u_arcade: { value: 0 },
          u_asterism: { value: 0 },
          u_interlude: { value: 0 },
          u_planeY: { value: -1.35 },
          u_pointer: { value: new THREE.Vector2(0, 0) },
          u_arcadeAccent: { value: new THREE.Color('#ff6aad') },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      });
      const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(82, 52), this.skyMat);
      skyBackdrop.position.set(0, 6.2, -16.5);
      this.scene.add(skyBackdrop);

      // Architectural Gallery Lighting Rig
      this.hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xf2cfb2, 1.12);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.DirectionalLight(0xfff6ea, 2.55);
      this.keyLight.position.set(5.6, 8.4, 6.5);
      this.scene.add(this.keyLight);

      this.fillLight = new THREE.DirectionalLight(0xb8d9f5, 1.15);
      this.fillLight.position.set(-7.5, 3.0, 5.4);
      this.scene.add(this.fillLight);

      this.rimLight = new THREE.DirectionalLight(0xf6c9be, 1.38);
      this.rimLight.position.set(-2.5, 4.8, -7.4);
      this.scene.add(this.rimLight);

      this.pointerLight = new THREE.PointLight(0xfff1e6, 3.6, 16, 1.45);
      this.pointerLight.position.set(1.2, 1.1, 4.2);
      this.scene.add(this.pointerLight);

      // Fixed-Timestep GPU Wavefield Simulator + Reflective Mirror Water Stage
      const simSize = isMobile ? 128 : 192;
      this.waveSim = new WaveHeightfieldSim(renderer, simSize);
      this.waterSurface = new ResonantWaterSurface(this.waveSim.texture, simSize, isMobile);
      this.scene.add(this.waterSurface.mesh);

      // Single Unified Sculptural System
      this.materials = new MaterialLibrary();
      const loadingManager = new THREE.LoadingManager(() => {
        if (this.prefersReducedMotion && !this.disposed) {
          this.renderFrame(0.016);
        }
      });
      const texLoader = new THREE.TextureLoader(loadingManager);

      this.monument = new ResonantMonument(this.materials, texLoader);
      this.scene.add(this.monument.group);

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

    const maxDpr = this.deviceClass === 'mobile' ? 1.35 : w >= 1600 ? 1.25 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(w, h, false);

    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.78 ? 44 : aspect < 1.1 ? 39 : 35;
    this.camera.updateProjectionMatrix();

    if (this.reflectionRT) {
      const reflScale = this.deviceClass === 'mobile' ? 0.32 : 0.42;
      const rw = Math.min(544, Math.max(128, Math.round(w * reflScale)));
      const rh = Math.min(340, Math.max(96, Math.round(h * reflScale)));
      this.reflectionRT.setSize(rw, rh);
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
        0.04,
        Math.min(0.18, scrollDelta * 0.38),
      );
    }

    this.targetChapters = next;
    if (this.prefersReducedMotion) {
      this.smoothChapters = { ...next };
      this.renderFrame(0.016);
    }
  }

  /**
   * Unified Spatial Field Pointer Response:
   * Gently ripples the reflective water via swept directional wakes and shifts
   * the entire sculptural field (arch balance, optical glass phase, studio light, camera).
   */
  public setPointer(normX: number, normY: number, isDragging = false): void {
    this.pointer.setNormalized(normX, normY);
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
            const speedFactor = Math.min(1, 0.2 + this.pointer.speed * 0.85);
            const dragMult = isDragging ? 1.65 : 1.0;
            const radius = (isDragging ? 0.024 : 0.018) + speedFactor * 0.01;
            const strength =
              (0.052 + speedFactor * 0.105) *
              dragMult *
              (1 - this.smoothChapters.asterismMood * 0.42);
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
    this.lastWaterUv = null;
  }

  public clearPointer(): void {
    this.pointer.release();
    this.lastWaterUv = null;
  }

  /**
   * Unified Holistic Click Resonance:
   * Sends a coherent harmonic pulse through the entire Resonant Monument AND ripples the water
   * at the cursor point or dual monument shoreline piers (zero gimmicky prop animations!).
   */
  public handleClick(clientX: number, clientY: number): void {
    if (!this.renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    this.pointer.triggerClickImpulse(0.92);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    const monumentHits = this.raycaster.intersectObject(this.monument.hitMesh, false);
    if (monumentHits.length > 0) {
      this.monument.triggerResonancePulse(1.05);
      const [cA, cB] = this.monument.getShorelineContacts();
      if (this.waveSim && this.waterSurface) {
        const uvA = this.waterSurface.worldToWaveUv(new THREE.Vector3(cA[0], -1.35, cA[1]));
        const uvB = this.waterSurface.worldToWaveUv(new THREE.Vector3(cB[0], -1.35, cB[1]));
        if (uvA) this.waveSim.addDrop(uvA.u, uvA.v, 0.036, 0.34);
        if (uvB) this.waveSim.addDrop(uvB.u, uvB.v, 0.032, 0.28);
      }
    } else if (this.waveSim && this.waterSurface) {
      if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
        const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
        if (uv) this.waveSim.addDrop(uv.u, uv.v, 0.036, 0.34);
      }
      this.monument.triggerResonancePulse(0.6);
    }

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    }
  }

  public setArcadeScreen(src: string, idx: number): void {
    this.monument.setArcadeScreen(src, idx);
    this.waveSim?.addDrop(0.58, 0.48, 0.044, 0.34);
    if (this.prefersReducedMotion) this.renderFrame(0.016);
  }

  public setAsterismScreen(src: string): void {
    this.monument.setAsterismScreen(src);
    this.waveSim?.addDrop(0.42, 0.48, 0.042, 0.2);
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
    this.renderFrame(rawMs / 1000);
    this.rafId = requestAnimationFrame(this.tick);
  };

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
    this.monument.setClipPlaneY(planeY);

    const prevClipping = this.renderer.clippingPlanes;
    this.renderer.clippingPlanes = [this.waterClipPlane];

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.reflectionRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.reflectionCamera);
    this.renderer.setRenderTarget(prevTarget);

    this.renderer.clippingPlanes = prevClipping;
    this.monument.setClipPlaneY(-999.0);
    this.waterSurface.mesh.visible = true;

    this.waterSurface.setReflection(this.reflectionRT.texture, this.reflVP);
  }

  private renderFrame(dt: number): void {
    if (!this.renderer) return;
    this.elapsed += dt;
    this.pointerActiveStrength *= Math.exp(-dt * 2.2);

    const maxDelta = Math.max(
      Math.abs(this.targetChapters.heroExit - this.smoothChapters.heroExit),
      Math.abs(this.targetChapters.arcadeFocus - this.smoothChapters.arcadeFocus),
      Math.abs(this.targetChapters.asterismFocus - this.smoothChapters.asterismFocus),
      Math.abs(this.targetChapters.arcadeMood - this.smoothChapters.arcadeMood),
      Math.abs(this.targetChapters.asterismMood - this.smoothChapters.asterismMood),
    );
    const chLerp = this.prefersReducedMotion ? 1 : Math.min(1, dt * (maxDelta > 0.35 ? 24.0 : 12.5));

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

    // 1. Fixed-Timestep 60Hz Wave Physics (chapter-calibrated rhythm: serene Hero, energetic Arcade, calm Asterism)
    if (this.waveSim && !this.prefersReducedMotion) {
      const waveSpeed = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.58, 0.78, arcadeMood),
        0.44,
        asterismMood,
      );
      const waveDamp = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.986, 0.983, arcadeMood),
        0.979,
        asterismMood,
      );
      this.waveSim.setDynamics(waveSpeed, waveDamp);

      this.ambientDropTimer += dt;
      const dropInterval = arcadeMood > 0.5 ? 2.3 : asterismMood > 0.5 ? 4.2 : 3.4;
      if (this.ambientDropTimer > dropInterval) {
        this.ambientDropTimer = 0;
        const dropU = 0.42 + Math.sin(this.elapsed * 0.65) * 0.18;
        const dropV = 0.46 + Math.cos(this.elapsed * 0.48) * 0.12;
        this.waveSim.addDrop(dropU, dropV, 0.024, asterismMood > 0.5 ? 0.09 : 0.16);
      }

      this.waveSim.update(dt);
    }

    const isPortrait = this.deviceClass === 'mobile' || this.deviceClass === 'tablet-portrait';
    const isTabletLand = this.deviceClass === 'tablet-landscape';

    // 2. Swap 3 Harmonious Architectural PMREM Environments
    const desiredEnv: 'luminous' | 'chromatic' | 'porcelain' =
      asterismMood > 0.45 ? 'porcelain' : arcadeMood > 0.42 ? 'chromatic' : 'luminous';
    if (desiredEnv !== this.activeEnvMode && this.envTextures) {
      this.activeEnvMode = desiredEnv;
      this.scene.environment =
        desiredEnv === 'chromatic'
          ? this.envTextures.chromaticPulse.texture
          : desiredEnv === 'porcelain'
            ? this.envTextures.quietPorcelain.texture
            : this.envTextures.luminousDaylight.texture;
    }

    // 3. Sky Cyclorama & Background Color Grading
    this.skyMat.uniforms.u_time.value = this.prefersReducedMotion ? 0 : this.elapsed;
    this.skyMat.uniforms.u_arcade.value = arcadeMood;
    this.skyMat.uniforms.u_asterism.value = asterismMood;
    this.skyMat.uniforms.u_interlude.value = interludeFocus;
    (this.skyMat.uniforms.u_pointer.value as THREE.Vector2).set(
      this.pointer.heavyX.value,
      this.pointer.heavyY.value,
    );
    (this.skyMat.uniforms.u_arcadeAccent.value as THREE.Color).copy(
      this.monument.activeArcadeAccent,
    );

    this.tmpCol.copy(this.bgHero).lerp(this.bgArcade, arcadeMood).lerp(this.bgAsterism, asterismMood);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.tmpCol);
    }

    // 4. Sculptural Light Rig Choreography
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.12, 0.78, arcadeMood),
      1.32,
      asterismMood,
    );
    this.keyLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(2.55, 2.75, arcadeMood),
      2.35,
      asterismMood,
    );
    this.keyLight.position.set(
      THREE.MathUtils.lerp(5.6, -5.8, asterismMood),
      8.4,
      6.5,
    );
    this.fillLight.color
      .setHex(0xb8d9f5)
      .lerp(this.monument.activeArcadeAccent, arcadeMood * 0.78)
      .lerp(this.tmpLight.setHex(0xfbf8f2), asterismMood * 0.85);
    this.rimLight.color
      .setHex(0xf6c9be)
      .lerp(this.tmpLight.setHex(0xffd23f), arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0x9bcbe8), asterismMood * 0.85);

    this.pointerLight.position.set(
      this.pointer.midX.value * 4.2,
      1.2 - this.pointer.midY.value * 2.2,
      4.4,
    );
    this.pointerLight.color
      .setHex(0xfff1e6)
      .lerp(this.monument.activeArcadeAccent, arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0xdaf0ff), asterismMood * 0.85);
    this.pointerLight.intensity = THREE.MathUtils.lerp(3.4, 6.4, arcadeMood);

    // 5. Restrained Architectural Camera Choreography
    const exhWeight = Math.max(arcadeFocus, asterismFocus);
    const camZ = (isPortrait ? 10.2 : isTabletLand ? 9.2 : 8.5) + interludeFocus * 0.55;
    const camY = isPortrait
      ? THREE.MathUtils.lerp(1.12, 1.24, exhWeight)
      : THREE.MathUtils.lerp(1.12, 0.76, exhWeight);
    const targetCamX = this.pointer.heavyX.value * (isPortrait ? 0.14 : 0.42);
    const targetCamY = camY - this.pointer.heavyY.value * (isPortrait ? 0.07 : 0.2);
    this.camera.position.set(targetCamX, targetCamY, camZ);
    this.camLookTarget.set(
      0,
      THREE.MathUtils.lerp(
        isPortrait ? -0.1 : -0.22,
        isPortrait ? -1.95 : -0.1,
        exhWeight,
      ),
      -1.35,
    );
    this.camera.lookAt(this.camLookTarget);

    // 6. Update Unified Evolving Monument BEFORE Planar Reflection Pass
    const planeY = this.waterSurface!.planeY;
    this.monument.update({
      dt,
      elapsed: this.elapsed,
      pointer: this.pointer,
      heroExit,
      interludeFocus,
      arcadeFocus,
      asterismFocus,
      arcadeMood,
      asterismMood,
      waterPlaneY: planeY,
      isPortrait,
      isTabletLand,
      reducedMotion: this.prefersReducedMotion,
    });

    // 7. Render Real-Time 3D Planar Reflection Pass
    this.renderPlanarReflectionPass(planeY);

    // 8. Sync Water Surface with Dynamic Shoreline Pier Contacts & Reflected Scene
    const [contactA, contactB] = this.monument.getShorelineContacts();
    this.waterSurface?.update({
      waveTexture: this.waveSim!.texture,
      elapsed: this.elapsed,
      arcadeBlend: arcadeMood,
      asterismBlend: asterismMood,
      monumentContact: 1.0,
      contactA,
      contactB,
      arcadeAccent: this.monument.activeArcadeAccent,
      pointerWorldXZ: this.pointerWorldXZ,
      pointerActive: this.pointerActiveStrength,
      reducedMotion: this.prefersReducedMotion,
    });

    // 9. Final Main Pass
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.monument?.dispose();

    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && m !== this.skyMat && m !== this.waterSurface?.material) {
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
          }
        }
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
