import * as THREE from 'three';
import type { DeviceClass } from '../hooks/useViewportProfile';
import { MaterialLibrary } from './MaterialLibrary';
import { ResonantWaterSurface } from './ResonantWaterSurface';
import { PointerDynamics } from './SpringPhysics';
import { buildStudioEnvironments, type StudioEnvTextures } from './StudioEnvironment';
import { WaveHeightfieldSim } from './WaveHeightfieldSim';
import { ArcadeSculpture } from './sculptures/ArcadeSculpture';
import { AsterismSculpture } from './sculptures/AsterismSculpture';
import { ResonantHeroForm } from './sculptures/ResonantHeroForm';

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
  onArcadeSelect?: (index: number) => void;
  onAsterismStep?: (delta: -1 | 1) => void;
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
 * World-Elevation Linear Atmospheric Sky Cyclorama (Resonant Light 2.0).
 * Shaded directly from world height above the water plane (y = -1.35) so direct views,
 * planar water reflections, and every viewport aspect ratio share a 100% seamless horizon!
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
  // Elevation above water plane normalized to 0..1 across visible sky height
  float h = clamp((vWorldPos.y - u_planeY) / 10.6, 0.0, 1.0);
  float az = clamp(vWorldPos.x / 18.0, -1.0, 1.0);

  // HERO: Luminous Unseen-inspired Soft Peach horizon -> Warm Rose -> Lavender Mist -> Sky Reflection Blue
  // Chromatically enriched in linear space so ACESFilmic retains airy sunlit pastel glow (zero gray wash!)
  vec3 hBot = srgbToLin(vec3(0.985, 0.765, 0.695));
  vec3 hLow = srgbToLin(vec3(0.980, 0.725, 0.745));
  vec3 hMid = srgbToLin(vec3(0.835, 0.735, 0.965));
  vec3 hTop = srgbToLin(vec3(0.545, 0.795, 0.985));
  vec3 heroCol = mix(hBot, hLow, smoothstep(0.0, 0.26, h));
  heroCol = mix(heroCol, hMid, smoothstep(0.22, 0.60, h));
  heroCol = mix(heroCol, hTop, smoothstep(0.54, 1.0, h));

  // Soft golden-apricot atmospheric sunlight behind the Hero Wave Arches
  vec2 sunRel = vec2(az - (0.12 + u_pointer.x * 0.08), h - (0.28 - u_pointer.y * 0.04));
  float sunGlow = exp(-dot(sunRel, sunRel) * 4.8);
  heroCol += srgbToLin(vec3(1.0, 0.86, 0.72)) * sunGlow * 0.24;

  // ARCADE: Deep Cobalt-Indigo sky melting into Twilight Plum horizon with game-reactive rim bloom on right
  vec3 aBot = srgbToLin(vec3(0.22, 0.18, 0.44));
  vec3 aMid = srgbToLin(vec3(0.14, 0.17, 0.42));
  vec3 aTop = srgbToLin(vec3(0.08, 0.11, 0.27));
  vec3 arcCol = mix(aBot, aMid, smoothstep(0.0, 0.40, h));
  arcCol = mix(arcCol, aTop, smoothstep(0.36, 1.0, h));

  vec2 arcRel = vec2(az - 0.34, h - 0.24);
  arcCol += u_arcadeAccent * exp(-dot(arcRel, arcRel) * 6.5) * 0.22;

  // ASTERISM: Warm Sunlit Porcelain Ivory horizon -> Delicate Sea Glass -> Clear Sky Reflection
  vec3 sBot = srgbToLin(vec3(0.985, 0.945, 0.875));
  vec3 sMid = srgbToLin(vec3(0.890, 0.948, 0.932));
  vec3 sTop = srgbToLin(vec3(0.745, 0.885, 0.975));
  vec3 astCol = mix(sBot, sMid, smoothstep(0.0, 0.46, h));
  astCol = mix(astCol, sTop, smoothstep(0.42, 1.0, h));

  vec3 col = mix(heroCol, arcCol, u_arcade);
  col = mix(col, astCol, u_asterism);

  // Subtle atmospheric phase-interference ribbon whisper across high sky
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
 * SONA — RESONANT LIGHT 2.0 Real-Time Wavefield, Planar Reflection & Material Interaction Studio.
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

  private heroForm!: ResonantHeroForm;
  private arcadeSculpture!: ArcadeSculpture;
  private asterismSculpture!: AsterismSculpture;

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

  private readonly onArcadeSelect?: (index: number) => void;
  private readonly onAsterismStep?: (delta: -1 | 1) => void;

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
  private readonly bgArcade = new THREE.Color('#191F4A');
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

  // Continuous pointer & directional drag tracking
  private lastWaterUv: { u: number; v: number } | null = null;
  private pointerWorldXZ: [number, number] = [0, 0];
  private pointerActiveStrength = 0;
  private lastHoverRaycastTs = 0;
  private isDragging = false;
  private dragLastNormX = 0;

  constructor(options: StudioEngineOptions) {
    this.canvas = options.canvas;
    this.deviceClass = options.deviceClass;
    this.prefersReducedMotion = options.prefersReducedMotion;
    this.onArcadeSelect = options.onArcadeSelect;
    this.onAsterismStep = options.onAsterismStep;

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
      renderer.transmissionResolutionScale = isMobile ? 0.35 : 0.5;
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.localClippingEnabled = true;
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.background = this.bgHero.clone();

      this.envTextures = buildStudioEnvironments(renderer);
      this.scene.environment = this.envTextures.luminousDaylight.texture;
      this.scene.environmentIntensity = 1.12;

      this.camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);
      this.camera.position.set(0, 1.15, 8.6);
      this.camera.lookAt(this.camLookTarget);

      this.reflectionCamera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 85);

      // Planar Reflection RenderTarget (linear HDR HalfFloat where supported, graceful fallback to UnsignedByte)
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

      // World-Elevation Luminous Atmospheric Sky Cyclorama (tall enough for both main & reflection camera!)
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

      // Architectural Studio Daylight Rig (Key, Fill, Rim, Hemisphere, Dynamic Pointer Light)
      this.hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xf2cfb2, 1.12);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.DirectionalLight(0xfff6ea, 2.55);
      this.keyLight.position.set(5.6, 8.4, 6.5);
      if (!isMobile) {
        this.keyLight.castShadow = true;
        this.keyLight.shadow.mapSize.set(1024, 1024);
        this.keyLight.shadow.camera.near = 1;
        this.keyLight.shadow.camera.far = 28;
        this.keyLight.shadow.camera.left = -7;
        this.keyLight.shadow.camera.right = 7;
        this.keyLight.shadow.camera.top = 7;
        this.keyLight.shadow.camera.bottom = -7;
        this.keyLight.shadow.bias = -0.0004;
      }
      this.scene.add(this.keyLight);

      this.fillLight = new THREE.DirectionalLight(0xb8d9f5, 1.15);
      this.fillLight.position.set(-7.5, 3.0, 5.4);
      this.scene.add(this.fillLight);

      this.rimLight = new THREE.DirectionalLight(0xf6c9be, 1.35);
      this.rimLight.position.set(-2.5, 4.8, -7.4);
      this.scene.add(this.rimLight);

      this.pointerLight = new THREE.PointLight(0xfff1e6, 3.6, 16, 1.45);
      this.pointerLight.position.set(1.2, 1.1, 4.2);
      this.scene.add(this.pointerLight);

      // Fixed-Timestep GPU Heightfield Wave Simulator + Planar-Reflective Shallow Water Plane
      const simSize = isMobile ? 128 : 224;
      this.waveSim = new WaveHeightfieldSim(renderer, simSize);
      this.waterSurface = new ResonantWaterSurface(this.waveSim.texture, simSize, isMobile);
      this.scene.add(this.waterSurface.mesh);

      // Materials & Chapter Forms
      this.materials = new MaterialLibrary();
      const loadingManager = new THREE.LoadingManager(() => {
        if (this.prefersReducedMotion && !this.disposed) {
          this.renderFrame(0.016);
        }
      });
      const texLoader = new THREE.TextureLoader(loadingManager);

      this.heroForm = new ResonantHeroForm(this.materials);
      this.arcadeSculpture = new ArcadeSculpture(this.materials, texLoader);
      this.asterismSculpture = new AsterismSculpture(this.materials, texLoader);

      this.arcadeSculpture.group.visible = false;
      this.asterismSculpture.group.visible = false;

      this.scene.add(
        this.heroForm.group,
        this.arcadeSculpture.group,
        this.asterismSculpture.group,
      );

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

    // Scale Planar Reflection RenderTarget cleanly (capped at 640px wide for silky GPU + fast frame time)
    if (this.reflectionRT) {
      const reflScale = this.deviceClass === 'mobile' ? 0.34 : 0.44;
      const rw = Math.min(640, Math.max(128, Math.round(w * reflScale)));
      const rh = Math.min(400, Math.max(96, Math.round(h * reflScale)));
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

    if (scrollDelta > 0.04 && !this.prefersReducedMotion) {
      this.waveSim?.addDrop(
        0.5 + (Math.random() - 0.5) * 0.14,
        0.48 + (Math.random() - 0.5) * 0.1,
        0.042,
        Math.min(0.2, scrollDelta * 0.42),
      );
    }

    this.targetChapters = next;
    if (this.prefersReducedMotion) {
      this.smoothChapters = { ...next };
      this.renderFrame(0.016);
    }
  }

  /**
   * Interaction A (Gentle Surface Contact) + Interaction B (Directional Drag Wake)
   * + Interaction D (Optical Glass Proximity) + Interaction F (Asterism Paper Corner Lift).
   */
  public setPointer(normX: number, normY: number, isDragging = false): void {
    this.pointer.setNormalized(normX, normY);
    this.pointerActiveStrength = 1.0;

    if (isDragging) {
      if (!this.isDragging) {
        this.isDragging = true;
        this.dragLastNormX = normX;
      } else {
        const dx = normX - this.dragLastNormX;
        this.dragLastNormX = normX;
        if (this.smoothChapters.asterismFocus > 0.35) {
          this.asterismSculpture.setDragFan(dx);
        } else if (this.smoothChapters.arcadeFocus > 0.35) {
          this.arcadeSculpture.addDragYaw(dx);
        }
      }
    }

    if (!this.waveSim || !this.waterSurface || this.prefersReducedMotion) return;

    this.ndc.set(normX * 2 - 1, -(normY * 2 - 1));
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // 1. Water Surface Contact & Directional Swept Wake
    if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
      this.pointerWorldXZ = [this.hitPoint.x, this.hitPoint.z];
      const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
      if (uv) {
        if (this.lastWaterUv) {
          const segDist = Math.hypot(uv.u - this.lastWaterUv.u, uv.v - this.lastWaterUv.v);
          if (segDist > 0.0025 && segDist < 0.22) {
            const speedFactor = Math.min(1, 0.2 + this.pointer.speed * 0.85);
            const dragMult = isDragging ? 1.75 : 1.0;
            const radius = (isDragging ? 0.024 : 0.018) + speedFactor * 0.011;
            const strength =
              (0.055 + speedFactor * 0.11) *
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

    // 2. Throttled Material Proximity Raycasts (Optical Glass Distortion & Paper Corner Lift)
    const now = performance.now();
    if (now - this.lastHoverRaycastTs > 36) {
      this.lastHoverRaycastTs = now;
      if (this.smoothChapters.heroExit < 0.45 && this.heroForm.group.visible) {
        const hits = this.raycaster.intersectObject(this.heroForm.hitMesh, false);
        this.heroForm.setPointerProximity(hits.length > 0 ? hits[0].point : null);
      } else if (this.smoothChapters.asterismFocus > 0.35 && this.asterismSculpture.group.visible) {
        const hits = this.raycaster.intersectObjects(this.asterismSculpture.interactiveMeshes, false);
        const onPaper = hits.some((h) => h.object.userData?.part === 'paper');
        const onPrism = hits.some((h) => h.object.userData?.part === 'prism');
        this.asterismSculpture.setPaperHoverProximity(onPaper ? 1.0 : 0.0);
        if (onPrism && this.pointer.speed > 0.25) {
          this.asterismSculpture.triggerPrismPulse();
        }
      }
    }
  }

  public endDrag(): void {
    if (!this.isDragging) return;
    this.isDragging = false;
    this.lastWaterUv = null;

    if (this.smoothChapters.asterismFocus > 0.35) {
      const turnDir = this.asterismSculpture.releaseDrag();
      if (turnDir !== 0) {
        this.onAsterismStep?.(turnDir);
      }
    } else if (this.smoothChapters.arcadeFocus > 0.35) {
      this.arcadeSculpture.releaseDrag();
    }
  }

  public clearPointer(): void {
    this.pointer.release();
    this.lastWaterUv = null;
    this.isDragging = false;
    this.heroForm?.setPointerProximity(null);
    this.asterismSculpture?.setPaperHoverProximity(0);
  }

  /**
   * Per-Material Click Interaction (Interaction C & F):
   * - Hero: Resonance pulse ripples up glass veil AND splashes both waterline emergence footprints!
   * - Arcade: Directly raycasts individual 3D candy buttons (0/1/2 switch screens!), joystick, or water!
   * - Asterism: Clicking paper turns the page, clicking prism triggers crystal caustic pulse!
   */
  public handleClick(clientX: number, clientY: number): void {
    if (!this.renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    this.pointer.triggerClickImpulse(0.95);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    let consumedBySculpture = false;

    if (this.smoothChapters.heroExit < 0.45 && this.heroForm.group.visible) {
      const heroHits = this.raycaster.intersectObject(this.heroForm.hitMesh, false);
      if (heroHits.length > 0) {
        consumedBySculpture = true;
        this.heroForm.triggerResonancePulse(1.1);
        // Dual-source shoreline splash right where the two architectural shells emerge from water!
        const [cA, cB] = this.heroForm.getShorelineContacts();
        if (this.waveSim && this.waterSurface) {
          const uvA = this.waterSurface.worldToWaveUv(new THREE.Vector3(cA[0], -1.35, cA[1]));
          const uvB = this.waterSurface.worldToWaveUv(new THREE.Vector3(cB[0], -1.35, cB[1]));
          if (uvA) this.waveSim.addDrop(uvA.u, uvA.v, 0.036, 0.36);
          if (uvB) this.waveSim.addDrop(uvB.u, uvB.v, 0.032, 0.30);
        }
      }
    } else if (this.smoothChapters.arcadeFocus > 0.35 && this.arcadeSculpture.group.visible) {
      const arcHits = this.raycaster.intersectObjects(this.arcadeSculpture.interactiveMeshes, false);
      if (arcHits.length > 0) {
        consumedBySculpture = true;
        const hitData = arcHits[0].object.userData as { part?: string; index?: number };
        if (hitData.part === 'button' && typeof hitData.index === 'number') {
          if (hitData.index < 3 && this.onArcadeSelect) {
            this.onArcadeSelect(hitData.index);
          } else {
            this.arcadeSculpture.triggerTactilePress(hitData.index);
            this.waveSim?.addDrop(0.56, 0.48, 0.045, 0.34);
          }
        } else if (hitData.part === 'joystick') {
          this.arcadeSculpture.flickJoystick(this.ndc.x * 2, this.ndc.y * 2);
          this.waveSim?.addDrop(0.52, 0.49, 0.036, 0.25);
        } else {
          this.arcadeSculpture.triggerTactilePress(Math.floor(Math.random() * 4));
          this.waveSim?.addDrop(0.56, 0.48, 0.04, 0.28);
        }
      }
    } else if (this.smoothChapters.asterismFocus > 0.35 && this.asterismSculpture.group.visible) {
      const astHits = this.raycaster.intersectObjects(this.asterismSculpture.interactiveMeshes, false);
      if (astHits.length > 0) {
        consumedBySculpture = true;
        const hitData = astHits[0].object.userData as { part?: string };
        if (hitData.part === 'prism') {
          this.asterismSculpture.triggerPrismPulse();
          this.waveSim?.addDrop(0.46, 0.50, 0.032, 0.18);
        } else if (hitData.part === 'paper' || hitData.part === 'plate') {
          if (this.onAsterismStep) {
            this.onAsterismStep(1);
          } else {
            this.asterismSculpture.triggerPageFan();
          }
        }
      }
    }

    // If click fell on the open water surface, emit a crisp circular stone-drop ripple!
    if (!consumedBySculpture && this.waveSim && this.waterSurface) {
      if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
        const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
        if (uv) {
          this.waveSim.addDrop(uv.u, uv.v, 0.036, 0.34);
        }
      }
      if (this.smoothChapters.heroExit < 0.45) {
        this.heroForm.triggerResonancePulse(0.65);
      }
    }

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    }
  }

  public setArcadeScreen(src: string, idx: number): void {
    this.arcadeSculpture.setScreen(src, idx);
    this.waveSim?.addDrop(0.56, 0.48, 0.048, 0.36);
    if (this.prefersReducedMotion) this.renderFrame(0.016);
  }

  public setAsterismScreen(src: string): void {
    this.asterismSculpture.setScreen(src);
    this.waveSim?.addDrop(0.44, 0.48, 0.048, 0.22);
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

    // Mirror camera cleanly across horizontal mirror plane y = planeY (zero-roll mathematically exact!)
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

    // Hide water mesh & flat shadow quads, clip submerged geometry below waterline y < planeY
    this.waterSurface.mesh.visible = false;
    this.arcadeSculpture.setReflectionPass(true);
    this.asterismSculpture.setReflectionPass(true);
    this.heroForm.setClipPlaneY(planeY);

    const prevClipping = this.renderer.clippingPlanes;
    this.renderer.clippingPlanes = [this.waterClipPlane];

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.reflectionRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.reflectionCamera);
    this.renderer.setRenderTarget(prevTarget);

    // Restore main pass state cleanly
    this.renderer.clippingPlanes = prevClipping;
    this.heroForm.setClipPlaneY(-999.0);
    this.arcadeSculpture.setReflectionPass(false);
    this.asterismSculpture.setReflectionPass(false);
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
    const chLerp = this.prefersReducedMotion ? 1 : Math.min(1, dt * (maxDelta > 0.35 ? 28.0 : 14.5));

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

    // 1. Fixed-Timestep (60Hz) Wavefield Simulation (identical physics on 60Hz and 120Hz!)
    if (this.waveSim && !this.prefersReducedMotion) {
      const waveSpeed = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.60, 0.78, arcadeMood),
        0.50,
        asterismMood,
      );
      const waveDamp = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.986, 0.983, arcadeMood),
        0.980,
        asterismMood,
      );
      this.waveSim.setDynamics(waveSpeed, waveDamp);

      this.ambientDropTimer += dt;
      const dropInterval = arcadeMood > 0.5 ? 2.4 : 3.5;
      if (this.ambientDropTimer > dropInterval) {
        this.ambientDropTimer = 0;
        const dropU = 0.42 + Math.sin(this.elapsed * 0.65) * 0.18;
        const dropV = 0.46 + Math.cos(this.elapsed * 0.48) * 0.12;
        this.waveSim.addDrop(dropU, dropV, 0.024, asterismMood > 0.5 ? 0.1 : 0.16);
      }

      this.waveSim.update(dt);
    }

    const isPortrait = this.deviceClass === 'mobile' || this.deviceClass === 'tablet-portrait';
    const isTabletLand = this.deviceClass === 'tablet-landscape';

    // 2. Swap 3 Distinct PMREM Lighting Rigs (Luminous Hero / Chromatic Arcade / Quiet Porcelain Asterism)
    const desiredEnv: 'luminous' | 'chromatic' | 'porcelain' =
      asterismMood > 0.45 ? 'porcelain' : arcadeMood > 0.42 ? 'chromatic' : 'luminous';
    if (desiredEnv !== this.activeEnvMode && this.envTextures) {
      this.activeEnvMode = desiredEnv;
      this.scene.environment =
        desiredEnv === 'chromatic'
          ? this.envTextures.chromaticTwilight.texture
          : desiredEnv === 'porcelain'
            ? this.envTextures.quietPorcelain.texture
            : this.envTextures.luminousDaylight.texture;
    }

    // 3. Sky Cyclorama & Background Adaptation
    this.skyMat.uniforms.u_time.value = this.prefersReducedMotion ? 0 : this.elapsed;
    this.skyMat.uniforms.u_arcade.value = arcadeMood;
    this.skyMat.uniforms.u_asterism.value = asterismMood;
    this.skyMat.uniforms.u_interlude.value = interludeFocus;
    (this.skyMat.uniforms.u_pointer.value as THREE.Vector2).set(
      this.pointer.heavyX.value,
      this.pointer.heavyY.value,
    );
    (this.skyMat.uniforms.u_arcadeAccent.value as THREE.Color).copy(this.arcadeSculpture.activeAccent);

    this.tmpCol.copy(this.bgHero).lerp(this.bgArcade, arcadeMood).lerp(this.bgAsterism, asterismMood);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.tmpCol);
    }

    // 4. Cinematic Studio Light Rig (with game-reactive Arcade color + warm natural Asterism raking light)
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
      .lerp(this.arcadeSculpture.activeAccent, arcadeMood * 0.75)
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
      .lerp(this.arcadeSculpture.activeAccent, arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0xdaf0ff), asterismMood * 0.85);
    this.pointerLight.intensity = THREE.MathUtils.lerp(3.4, 6.4, arcadeMood);

    // 5. Restrained Responsive Architectural Camera (low over water to showcase full planar reflections!)
    const camZ = (isPortrait ? 10.6 : isTabletLand ? 9.2 : 8.4) + interludeFocus * 0.65;
    const camY = THREE.MathUtils.lerp(1.08, 0.56, Math.max(arcadeFocus, asterismFocus));
    const targetCamX = this.pointer.heavyX.value * (isPortrait ? 0.14 : 0.42);
    const targetCamY = camY - this.pointer.heavyY.value * (isPortrait ? 0.07 : 0.2);
    this.camera.position.set(targetCamX, targetCamY, camZ);
    this.camLookTarget.set(
      0,
      THREE.MathUtils.lerp(
        isPortrait ? -0.1 : -0.26,
        isPortrait ? -0.22 : -0.04,
        Math.max(arcadeFocus, asterismFocus),
      ),
      -1.2,
    );
    this.camera.lookAt(this.camLookTarget);

    // 6. Update Chapter Sculptures BEFORE Planar Reflection Pass so mirrors are 100% frame-synced!
    const planeY = this.waterSurface!.planeY;

    const heroX = isPortrait ? 0.04 : isTabletLand ? 0.78 : 0.96;
    const heroScale = isPortrait ? 0.72 : isTabletLand ? 0.88 : 0.98;
    this.heroForm.group.position.set(heroX, planeY, -1.35);
    this.heroForm.update(
      dt,
      this.elapsed,
      this.pointer,
      heroExit,
      heroScale,
      planeY,
      this.prefersReducedMotion,
    );

    const arcadeScale = isPortrait ? 0.82 : isTabletLand ? 0.86 : 1.0;
    const arcadeX = isPortrait ? 0 : isTabletLand ? 1.54 : 1.56;
    const arcadeY = isPortrait ? 1.38 : 0.22;
    this.arcadeSculpture.update(
      dt,
      this.elapsed,
      this.pointer,
      arcadeFocus,
      arcadeX,
      arcadeY,
      arcadeScale,
      this.prefersReducedMotion,
    );

    const asterismScale = isPortrait ? 0.78 : isTabletLand ? 0.84 : 0.98;
    const asterismX = isPortrait ? 0 : isTabletLand ? -1.56 : -1.52;
    const asterismY = isPortrait ? 1.48 : 0.2;
    this.asterismSculpture.update(
      dt,
      this.elapsed,
      this.pointer,
      asterismFocus,
      asterismX,
      asterismY,
      asterismScale,
      this.prefersReducedMotion,
    );

    // 7. Render Real-Time 3D Planar Reflection Pass!
    this.renderPlanarReflectionPass(planeY);

    // 8. Update Water Shader Uniforms with Shoreline Contacts & Reflected Scene Texture
    const [contactA, contactB] = this.heroForm.getShorelineContacts();
    this.waterSurface?.update({
      waveTexture: this.waveSim!.texture,
      elapsed: this.elapsed,
      arcadeBlend: arcadeMood,
      asterismBlend: asterismMood,
      heroPresence: Math.max(0, 1 - heroExit * 1.4),
      contactA,
      contactB,
      arcadeAccent: this.arcadeSculpture.activeAccent,
      pointerWorldXZ: this.pointerWorldXZ,
      pointerActive: this.pointerActiveStrength,
      reducedMotion: this.prefersReducedMotion,
    });

    // 9. Render Final Main Scene
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.heroForm?.dispose();
    this.arcadeSculpture?.dispose();
    this.asterismSculpture?.dispose();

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
