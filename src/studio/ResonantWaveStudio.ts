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
  asterismFocus: number;   // 0..1 Asterism Write (Quiet Resonance)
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
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Luminous Atmospheric Sky Cyclorama (v2 — Calibrated to camera frustum so top shows Sky Reflection Blue
 * melting through Lavender Mist & Warm Rose directly into Soft Peach at the exact water horizon!).
 */
const SKY_FRAG = `
precision highp float;

uniform float u_time;
uniform float u_arcade;
uniform float u_asterism;
uniform float u_interlude;
uniform vec2 u_pointer;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  // Remap visible camera sky band (uv.y ~ 0.34 horizon .. 0.66 top of frame) to 0..1
  float h = clamp((uv.y - 0.33) / 0.34, 0.0, 1.0);

  // HERO: Soft Peach horizon (exact match with water farFade) -> Warm Rose -> Lavender Mist -> Sky Reflection Blue!
  vec3 hBot = vec3(0.956, 0.812, 0.750);
  vec3 hLow = vec3(0.958, 0.785, 0.768);
  vec3 hMid = vec3(0.862, 0.790, 0.935);
  vec3 hTop = vec3(0.675, 0.835, 0.958);
  vec3 heroCol = mix(hBot, hLow, smoothstep(0.0, 0.28, h));
  heroCol = mix(heroCol, hMid, smoothstep(0.24, 0.64, h));
  heroCol = mix(heroCol, hTop, smoothstep(0.58, 1.0, h));

  // Gentle diffused warm sun glow right behind the focal optical membranes
  vec2 sunPos = vec2(0.58 + u_pointer.x * 0.04, 0.44 - u_pointer.y * 0.02);
  float sunGlow = exp(-dot(uv - sunPos, uv - sunPos) * 14.0);
  heroCol += vec3(0.045, 0.032, 0.02) * sunGlow;

  // ARCADE: Deep Cobalt-Indigo sky melting into rich Twilight Plum-Magenta horizon (high text contrast!)
  vec3 aBot = vec3(0.26, 0.20, 0.48);
  vec3 aMid = vec3(0.16, 0.19, 0.44);
  vec3 aTop = vec3(0.09, 0.13, 0.30);
  vec3 arcCol = mix(aBot, aMid, smoothstep(0.0, 0.42, h));
  arcCol = mix(arcCol, aTop, smoothstep(0.38, 1.0, h));
  arcCol += vec3(0.22, 0.09, 0.18) * exp(-dot(uv - vec2(0.68, 0.42), uv - vec2(0.68, 0.42)) * 14.0);

  // ASTERISM: Porcelain Ivory horizon -> Sea Glass whisper -> Calm Sky Reflection
  vec3 sBot = vec3(0.958, 0.938, 0.898);
  vec3 sMid = vec3(0.910, 0.942, 0.936);
  vec3 sTop = vec3(0.815, 0.892, 0.956);
  vec3 astCol = mix(sBot, sMid, smoothstep(0.0, 0.48, h));
  astCol = mix(astCol, sTop, smoothstep(0.44, 1.0, h));

  vec3 col = mix(heroCol, arcCol, u_arcade);
  col = mix(col, astCol, u_asterism);

  // Subtle atmospheric wave light whisper
  float wave = sin(uv.x * 6.5 - u_time * 0.24 + sin(uv.y * 5.0) * 0.55);
  float ribbon = 1.0 - smoothstep(0.0, 0.03, abs(wave));
  col += vec3(1.0, 0.96, 0.93) * ribbon * (0.018 + u_interlude * 0.045) * (1.0 - u_asterism * 0.6);

  gl_FragColor = vec4(col, 1.0);
}
`;

/**
 * SONA — RESONANT LIGHT Real-Time Wavefield & Photographic Studio Engine.
 * Unites a true GPU ping-pong 2D damped wave-equation water plane, suspended thin-film
 * iridescent optical wave-membranes, and scroll-choreographed exhibitions in one world.
 */
export class ResonantWaveStudio {
  private readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;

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
  private readonly hitPoint = new THREE.Vector3();

  private deviceClass: DeviceClass;
  private prefersReducedMotion: boolean;
  private activeEnvMode: 'luminous' | 'chromatic' = 'luminous';

  private targetChapters: ScrollChapters = {
    heroExit: 0,
    interludeFocus: 0,
    arcadeFocus: 0,
    asterismFocus: 0,
    arcadeMood: 0,
    asterismMood: 0,
  };
  private smoothChapters: ScrollChapters = { ...this.targetChapters };

  private readonly bgHero = new THREE.Color('#F3D5CB');
  private readonly bgArcade = new THREE.Color('#1B214F');
  private readonly bgAsterism = new THREE.Color('#F6F1E7');
  private readonly tmpCol = new THREE.Color();
  private readonly tmpLight = new THREE.Color();

  private rafId = 0;
  private isRunning = false;
  private isVisible = true;
  private disposed = false;
  private elapsed = 0;
  private lastTs = 0;
  private lastWaveDropTs = 0;
  private ambientDropTimer = 0;
  private prevScrollSum = 0;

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
      renderer.toneMappingExposure = 1.04;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.transmissionResolutionScale = isMobile ? 0.35 : 0.5;
      renderer.shadowMap.enabled = !isMobile;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.background = this.bgHero.clone();

      this.envTextures = buildStudioEnvironments(renderer);
      this.scene.environment = this.envTextures.luminousDaylight.texture;
      this.scene.environmentIntensity = 1.15;

      this.camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.2, 80);
      this.camera.position.set(0, 1.32, 8.8);
      this.camera.lookAt(0, -0.35, -1.5);

      // Luminous Sky Dome Backdrop
      this.skyMat = new THREE.ShaderMaterial({
        depthWrite: false,
        uniforms: {
          u_time: { value: 0 },
          u_arcade: { value: 0 },
          u_asterism: { value: 0 },
          u_interlude: { value: 0 },
          u_pointer: { value: new THREE.Vector2(0, 0) },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      });
      const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(64, 38), this.skyMat);
      skyBackdrop.position.set(0, 4.2, -16.5);
      this.scene.add(skyBackdrop);

      // Soft Photographic Daylight Rig
      this.hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0xf4d2b4, 1.25);
      this.scene.add(this.hemiLight);

      this.keyLight = new THREE.DirectionalLight(0xfff7ec, 2.35);
      this.keyLight.position.set(5.4, 8.2, 6.8);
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
      this.fillLight.position.set(-7.2, 3.2, 5.2);
      this.scene.add(this.fillLight);

      this.rimLight = new THREE.DirectionalLight(0xf6c9be, 1.25);
      this.rimLight.position.set(-2.5, 4.5, -7.2);
      this.scene.add(this.rimLight);

      this.pointerLight = new THREE.PointLight(0xfff2e8, 3.4, 15, 1.5);
      this.pointerLight.position.set(1.2, 1.0, 4.0);
      this.scene.add(this.pointerLight);

      // GPU Heightfield Wave Simulator + Optical Reflective Shallow Water Plane
      const simSize = isMobile ? 128 : 192;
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

    // Scrolling gently ripples the Wavefield to physically connect chapter transitions
    if (scrollDelta > 0.035 && !this.prefersReducedMotion) {
      this.waveSim?.addDrop(
        0.5 + (Math.random() - 0.5) * 0.16,
        0.48 + (Math.random() - 0.5) * 0.1,
        0.075,
        Math.min(0.28, scrollDelta * 0.55),
      );
    }

    this.targetChapters = next;
    if (this.prefersReducedMotion) {
      this.smoothChapters = { ...next };
      this.renderFrame(0.016);
    }
  }

  /**
   * Raycasts normalized pointer [0..1] directly onto the 3D water plane so ripples bloom right under the cursor!
   */
  public setPointer(normX: number, normY: number): void {
    this.pointer.setNormalized(normX, normY);

    if (!this.waveSim || !this.waterSurface || this.prefersReducedMotion) return;
    const now = performance.now();
    if (now - this.lastWaveDropTs < 28) return;
    this.lastWaveDropTs = now;

    this.ndc.set(normX * 2 - 1, -(normY * 2 - 1));
    this.raycaster.setFromCamera(this.ndc, this.camera);
    if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
      const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
      if (uv) {
        const speedBoost = Math.min(1, 0.25 + this.pointer.speed * 0.75);
        const radius = 0.026 + speedBoost * 0.02;
        const strength = (0.08 + speedBoost * 0.14) * (1 - this.smoothChapters.asterismMood * 0.35);
        this.waveSim.addDrop(uv.u, uv.v, radius, strength);
      }
    }
  }

  public clearPointer(): void {
    this.pointer.release();
  }

  public handleClick(clientX: number, clientY: number): void {
    if (!this.renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    this.pointer.triggerClickImpulse(0.95);
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // Emit a crisp physical splash right where the visitor clicked or tapped the water!
    if (this.waveSim && this.waterSurface) {
      if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
        const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
        if (uv) {
          this.waveSim.addDrop(uv.u, uv.v, 0.052, 0.36);
        }
      } else {
        this.waveSim.addDrop(0.5 + this.ndc.x * 0.22, 0.48, 0.055, 0.32);
      }
    }

    if (this.smoothChapters.heroExit < 0.45) {
      this.heroForm.triggerResonancePulse(1.0);
    } else if (this.smoothChapters.arcadeFocus > 0.35) {
      this.arcadeSculpture.triggerTactilePress(Math.floor(Math.random() * 4));
    } else if (this.smoothChapters.asterismFocus > 0.35) {
      this.asterismSculpture.triggerPageFan();
    }

    if (this.prefersReducedMotion) {
      this.renderFrame(0.016);
    }
  }

  public setArcadeScreen(src: string, idx: number): void {
    this.arcadeSculpture.setScreen(src, idx);
    // Physically splash the chromatic wavefield right beneath the arcade cabinet!
    this.waveSim?.addDrop(0.56, 0.48, 0.068, 0.42);
    if (this.prefersReducedMotion) this.renderFrame(0.016);
  }

  public setAsterismScreen(src: string): void {
    this.asterismSculpture.setScreen(src);
    // Emit a quiet serene light ripple beneath the paper & glass atelier
    this.waveSim?.addDrop(0.44, 0.48, 0.072, 0.24);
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

  private renderFrame(dt: number): void {
    if (!this.renderer) return;
    this.elapsed += dt;

    // Fast decisive convergence on scroll jumps so zero ghost sculptures ever linger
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

    // Step GPU 2D Damped Wavefield Simulation with chapter-specific physics (energetic in Arcade, serene in Asterism)
    if (this.waveSim && !this.prefersReducedMotion) {
      const waveSpeed = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.68, 0.86, arcadeMood),
        0.54,
        asterismMood,
      );
      const waveDamp = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.985, 0.982, arcadeMood),
        0.978,
        asterismMood,
      );
      this.waveSim.setDynamics(waveSpeed, waveDamp);

      // Gentle restrained ambient drop every ~3.0s when idle so water stays serenely alive
      this.ambientDropTimer += dt;
      const dropInterval = arcadeMood > 0.5 ? 2.2 : 3.2;
      if (this.ambientDropTimer > dropInterval) {
        this.ambientDropTimer = 0;
        const dropU = 0.36 + Math.sin(this.elapsed * 0.7) * 0.22 + 0.12;
        const dropV = 0.42 + Math.cos(this.elapsed * 0.5) * 0.14;
        this.waveSim.addDrop(dropU, dropV, 0.048, asterismMood > 0.5 ? 0.12 : 0.19);
      }

      this.waveSim.step();
    }

    const isPortrait = this.deviceClass === 'mobile' || this.deviceClass === 'tablet-portrait';
    const isTabletLand = this.deviceClass === 'tablet-landscape';

    // Swap baked PMREM Environment between Luminous Pastel Daylight & Chromatic Arcade Studio
    const desiredEnv: 'luminous' | 'chromatic' =
      arcadeMood > 0.45 && asterismMood < 0.4 ? 'chromatic' : 'luminous';
    if (desiredEnv !== this.activeEnvMode && this.envTextures) {
      this.activeEnvMode = desiredEnv;
      this.scene.environment =
        desiredEnv === 'chromatic'
          ? this.envTextures.chromaticTwilight.texture
          : this.envTextures.luminousDaylight.texture;
    }

    // Update Sky Dome & Water Shader Uniforms
    this.skyMat.uniforms.u_time.value = this.prefersReducedMotion ? 0 : this.elapsed;
    this.skyMat.uniforms.u_arcade.value = arcadeMood;
    this.skyMat.uniforms.u_asterism.value = asterismMood;
    this.skyMat.uniforms.u_interlude.value = interludeFocus;
    (this.skyMat.uniforms.u_pointer.value as THREE.Vector2).set(
      this.pointer.heavyX.value,
      this.pointer.heavyY.value,
    );

    this.tmpCol.copy(this.bgHero).lerp(this.bgArcade, arcadeMood).lerp(this.bgAsterism, asterismMood);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(this.tmpCol);
    }

    const heroX = isPortrait ? 0 : isTabletLand ? 0.9 : 1.15;
    this.waterSurface?.update(
      this.waveSim!.texture,
      this.elapsed,
      arcadeMood,
      asterismMood,
      heroX,
      Math.max(0, 1 - heroExit) + asterismFocus * 0.4,
      this.prefersReducedMotion,
    );

    // Light Rig Adaptation
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(1.28, 0.85, arcadeMood),
      1.45,
      asterismMood,
    );
    this.keyLight.intensity = THREE.MathUtils.lerp(2.35, 2.7, arcadeMood);
    this.fillLight.color
      .setHex(0xb8d9f5)
      .lerp(this.tmpLight.setHex(0x5ef2c8), arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0xfbf8f2), asterismMood * 0.85);
    this.rimLight.color
      .setHex(0xf6c9be)
      .lerp(this.tmpLight.setHex(0xffd23f), arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0xb9dfd8), asterismMood * 0.85);

    this.pointerLight.position.set(
      this.pointer.midX.value * 4.4,
      1.2 - this.pointer.midY.value * 2.4,
      4.4,
    );
    this.pointerLight.color
      .setHex(0xfff1e6)
      .lerp(this.tmpLight.setHex(0xff7ec0), arcadeMood * 0.85)
      .lerp(this.tmpLight.setHex(0xd8ecff), asterismMood * 0.85);
    this.pointerLight.intensity = THREE.MathUtils.lerp(3.2, 6.2, arcadeMood);

    // Poetic Architectural Camera Choreography (low over water in Hero, balanced in Exhibitions)
    const camZ = (isPortrait ? 10.6 : isTabletLand ? 9.3 : 8.5) + interludeFocus * 0.7;
    const camY = THREE.MathUtils.lerp(1.22, 0.42, Math.max(arcadeFocus, asterismFocus));
    const targetCamX = this.pointer.heavyX.value * (isPortrait ? 0.14 : 0.44);
    const targetCamY = camY - this.pointer.heavyY.value * (isPortrait ? 0.08 : 0.22);
    this.camera.position.set(targetCamX, targetCamY, camZ);
    this.camera.lookAt(
      0,
      THREE.MathUtils.lerp(isPortrait ? 0.15 : -0.18, isPortrait ? -0.15 : 0.05, Math.max(arcadeFocus, asterismFocus)),
      -1.2,
    );

    // Chapter 1 — Resonant Hero Optical Form hovering over reflective water
    const heroScale = isPortrait ? 0.88 : isTabletLand ? 0.96 : 1.06;
    const heroY = isPortrait ? 1.2 : 0.48;
    this.heroForm.group.position.set(heroX, 0, -1.4);
    this.heroForm.update(
      dt,
      this.elapsed,
      this.pointer,
      heroExit,
      heroScale,
      this.prefersReducedMotion,
    );
    this.heroForm.group.position.y += heroY;

    // Chapter 3 — 서준이네 오락실 hovering cleanly above Chromatic Pulse water
    const arcadeScale = isPortrait ? 0.86 : isTabletLand ? 0.88 : 1.04;
    const arcadeX = isPortrait ? 0 : isTabletLand ? 1.56 : 1.58;
    const arcadeY = isPortrait ? 1.52 : 0.18;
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

    // Chapter 4 — Asterism Write (안성주) floating in Quiet Resonance porcelain light
    const asterismScale = isPortrait ? 0.8 : isTabletLand ? 0.84 : 1.02;
    const asterismX = isPortrait ? 0 : isTabletLand ? -1.6 : -1.56;
    const asterismY = isPortrait ? 1.66 : 0.18;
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

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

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
    this.skyMat?.dispose();
    this.waterSurface?.dispose();
    this.waveSim?.dispose();
    this.materials?.dispose();
    this.envTextures?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }
}
