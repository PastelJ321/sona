import { drawWordmark } from '../design/signal';
import { budgets, FrameBudget, type Tier } from './FrameBudget';
import * as THREE from 'three';

import { PointerDynamics } from './SpringPhysics';
import { SunlitWaterSurface } from './SunlitWaterSurface';
import { WaveHeightfieldSim } from './WaveHeightfieldSim';
import { GlassRibbonSculpture } from './sculptures/GlassRibbonSculpture';

export interface PlayfulStudioOptions {
  canvas: HTMLCanvasElement;

  prefersReducedMotion: boolean;
  disableWaterRipple?: boolean;
  onWebGLFailed: () => void;
}

export interface StudioPerfStats {
  fps: number;
  frameMs: number;
  drawCalls: number;
  triangles: number;
  qualityTier: Tier;
  p95: number;
  variance: number;
  longTasks: number;
  severe: number;
  losses: number;
  textures: number;
  geometries: number;
  transmissionSize: number[];
  pixels: number;
  dpr: number;
  reflectionSize: [number, number];
}

declare global {
  interface Window {
    __SONA_STUDIO_STATS__?: StudioPerfStats;
  }
}

const SUNLIT_SKY_VERT = `
varying vec2 vUv;
void main(){ vUv=uv;gl_Position=vec4(position.xy,1.,1.); }
`;

const SUNLIT_SKY_FRAG = `
precision highp float;

uniform sampler2D mark;
uniform vec4 framing;
uniform float u_isReflPass;
varying vec2 vUv;
void main(){
 vec2 uv=vUv;
 float y=1.-uv.y;
 vec3 top=mix(vec3(.34,.69,.95),vec3(.8,.91,1.),smoothstep(0.,.9,uv.x));
 vec3 col=mix(top,vec3(.99,.985,.95),smoothstep(-.16,.56,y));
 col+=vec3(.16,.028,.01)*exp(-12.*length(uv-vec2(.83,.51)));
 vec2 p=(uv-framing.xy)/framing.zw+.5;
 float mask=texture2D(mark,p).a;
 if(u_isReflPass<.5 && all(lessThan(abs(p-.5),vec2(.5)))){
   col=mix(col,vec3(.006,.031,.073),mask);
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}
`;

export class PlayfulCurrentStudio {
  private readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private reflectionCamera!: THREE.PerspectiveCamera;
  private reflectionRT: THREE.WebGLRenderTarget | null = null;
  private reflW = 640;
  private reflH = 360;

  private waveSim: WaveHeightfieldSim | null = null;
  private waterSurface: SunlitWaterSurface | null = null;
  private ribbon: GlassRibbonSculpture | null = null;
  private skyMat!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;

  private readonly pointer = new PointerDynamics();
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly waterPlaneMath = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.25);
  private readonly hitPoint = new THREE.Vector3();
  private readonly reflVP = new THREE.Matrix4();
  private readonly camLookTarget = new THREE.Vector3(0, 0.05, -0.95);

  private budget!: FrameBudget;
  private transmission: THREE.WebGLRenderTarget | null = null;
  private mark!: THREE.CanvasTexture;
  private frameId = 0;
  private losses = 0;
  private lost = false;
  private readonly fail: () => void;
  private readonly debug = new URLSearchParams(location.search).get('perf') === '1';
  private readonly dry = new URLSearchParams(location.search).get('nowater') === '1';
  private prefersReducedMotion: boolean;
  private readonly disableWaterRipple: boolean;
  private heroScrollTarget = 0;
  private heroScrollSmooth = 0;
  private rafId = 0;
  private isRunning = false;
  private isVisible = true;
  private disposed = false;
  private elapsed = 0;
  private lastTs = 0;

  private lastWaterUv: { u: number; v: number } | null = null;
  private pointerWorldXZ: [number, number] = [0, 0];
  private pointerActiveStrength = 0;

  constructor(options: PlayfulStudioOptions) {
    this.canvas = options.canvas;
    this.fail = options.onWebGLFailed;
    this.prefersReducedMotion = options.prefersReducedMotion;
    this.disableWaterRipple = Boolean(options.disableWaterRipple);
    if (!this.init()) {
      this.dispose();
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
      const context = this.canvas.getContext('webgl2', { antialias: true, alpha: false });
      if (!context) return false;
      const renderer = new THREE.WebGLRenderer({
        context,
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'default',
      });

      renderer.toneMapping = THREE.NoToneMapping;
      renderer.info.autoReset = false;
      renderer.toneMappingExposure = 1.08;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer = renderer;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#E3F4F9');

      this.camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 80);
      this.camera.position.set(0, 0.92, 8.2);
      this.camera.lookAt(this.camLookTarget);

      this.reflectionCamera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 80);

      const isWebGL2 = renderer.capabilities.isWebGL2;
      const canHalfFloat =
        isWebGL2 &&
        (renderer.extensions.has('EXT_color_buffer_half_float') ||
          renderer.extensions.has('EXT_color_buffer_float'));

      this.budget = new FrameBudget(renderer.capabilities.maxTextureSize, canHalfFloat);
      const lite = this.budget.tier === 'lite';
      this.reflectionRT = new THREE.WebGLRenderTarget(this.reflW, this.reflH, {
        type: canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: true,
        stencilBuffer: false,
        samples: 0,
      });

      this.mark = new THREE.CanvasTexture(drawWordmark());
      this.skyMat = new THREE.ShaderMaterial({
        depthWrite: false,
        vertexShader: SUNLIT_SKY_VERT,
        fragmentShader: SUNLIT_SKY_FRAG,
        uniforms: {
          mark: { value: this.mark },
          framing: { value: new THREE.Vector4() },
          u_isReflPass: { value: 0 },
        },
      });
      this.skyMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.skyMat);
      this.skyMesh.frustumCulled = false;
      this.skyMesh.renderOrder = -10;
      this.scene.add(this.skyMesh);

      const simSize = lite ? 128 : 192;
      this.waveSim = new WaveHeightfieldSim(renderer, simSize);
      this.waveSim.setDynamics(0.58, 0.986);

      this.waterSurface = new SunlitWaterSurface(
        this.waveSim.texture,
        simSize,
        lite,
        !this.disableWaterRipple,
      );
      this.scene.add(this.waterSurface.mesh);

      this.ribbon = new GlassRibbonSculpture();
      this.scene.add(this.ribbon.group);

      return true;
    } catch {
      return false;
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
    this.canvas.classList.remove('ready');
    if (++this.losses >= 2) this.fail();
    this.stop();
  };

  private handleContextRestored = (): void => {
    if (this.disposed || this.losses >= 2) return;
    this.lost = false;
    this.resize();
    if (!this.prefersReducedMotion && this.isVisible) this.start();
    else this.renderFrame(0.016);
  };

  private bindEvents(): void {
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.canvas.addEventListener('webglcontextrestored', this.handleContextRestored, false);
  }

  public resize(): void {
    if (!this.renderer) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    const profile = budgets[this.budget.tier];
    const max = this.renderer.capabilities.maxTextureSize;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      2.4,
      Math.sqrt(profile.pixels / (w * h)),
      max / w,
      max / h,
    );
    this.renderer.setDrawingBufferSize(w, h, dpr);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.57 ? 44 : aspect < 1 ? 40 : aspect > 2 ? 39 : 36;
    this.camera.updateProjectionMatrix();
    const markWidth = Math.min(aspect < 1 ? 0.91 : 0.66, (aspect > 2 ? 0.78 : 0.94) / aspect);
    this.skyMat.uniforms.framing.value.set(
      0.5,
      aspect < 0.65 ? 0.675 : aspect > 2 ? 0.67 : 0.716,
      markWidth,
      (markWidth * aspect) / 4.23,
    );
    const ratio = (budget: number) => Math.min(dpr, Math.sqrt(budget / (w * h)));
    this.reflW = Math.floor(w * ratio(profile.mirror));
    this.reflH = Math.floor(h * ratio(profile.mirror));
    this.reflectionRT?.setSize(this.reflW, this.reflH);
    if (profile.transmission) {
      this.transmission ??= new THREE.WebGLRenderTarget();
      this.transmission.setSize(
        Math.floor(w * ratio(profile.transmission)),
        Math.floor(h * ratio(profile.transmission)),
      );
    } else {
      this.transmission?.dispose();
      this.transmission = null;
    }
    this.ribbon?.configure(
      aspect,
      profile.segments,
      this.canvas.width,
      this.canvas.height,
      this.transmission?.texture ?? null,
      this.budget.tier === 'high',
    );
    this.frameId = 0;
    this.budget.reset();
    if (this.prefersReducedMotion) this.renderFrame(0.016);
  }

  public setVisible(visible: boolean): void {
    this.isVisible = visible;
    if (visible && !this.prefersReducedMotion) this.start();
    else if (!visible) this.stop();
  }

  public setHeroScrollProgress(p: number): void {
    this.heroScrollTarget = THREE.MathUtils.clamp(p, 0, 1);
  }

  private pick(x: number, y: number) {
    this.ndc.set(x * 2 - 1, 1 - y * 2);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.ribbon?.pick(this.raycaster);
  }

  public setPointer(normX: number, normY: number, isDragging = false): void {
    this.pointer.setNormalized(normX, normY, isDragging);
    this.pointerActiveStrength = 1.0;

    if (isDragging) this.ribbon?.drag(normX, normY);
    this.budget.interact();
    if (
      this.dry ||
      this.disableWaterRipple ||
      !this.waveSim ||
      !this.waterSurface ||
      this.prefersReducedMotion
    ) {
      return;
    }

    this.ndc.set(normX * 2 - 1, -(normY * 2 - 1));
    this.raycaster.setFromCamera(this.ndc, this.camera);

    if (this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint)) {
      this.pointerWorldXZ = [this.hitPoint.x, this.hitPoint.z];
      const uv = this.waterSurface.worldToWaveUv(this.hitPoint);
      if (uv) {
        if (this.lastWaterUv) {
          const dist = Math.hypot(uv.u - this.lastWaterUv.u, uv.v - this.lastWaterUv.v);
          if (dist > 0.002 && dist < 0.24) {
            const speedFactor = Math.min(1, 0.25 + this.pointer.speed * 0.9);
            const dragMult = isDragging ? 1.6 : 1.0;
            this.waveSim.addWakeSegment(
              this.lastWaterUv.u,
              this.lastWaterUv.v,
              uv.u,
              uv.v,
              (isDragging ? 0.025 : 0.018) + speedFactor * 0.01,
              (0.055 + speedFactor * 0.11) * dragMult,
            );
          }
        }
        this.lastWaterUv = uv;
      } else {
        this.lastWaterUv = null;
      }
    }
  }

  public startDrag(normX: number, normY: number) {
    const hit = this.pick(normX, normY);
    if (!hit) return false;
    this.ribbon?.grab(hit.at, normX, normY);
    this.budget.interact();
    return true;
  }

  public endDrag(): void {
    this.pointer.endDrag();
    this.ribbon?.endDrag();
    this.lastWaterUv = null;
  }

  public clearPointer(): void {
    this.pointer.release();
    this.ribbon?.endDrag();
    this.lastWaterUv = null;
  }

  public handleImpulseClick(normX: number, normY: number): void {
    const hit = this.pick(normX, normY);
    if (hit) this.ribbon?.pulse(hit.at);
    if (!this.dry && !this.disableWaterRipple && this.waterSurface) {
      const pt = hit?.point ?? this.raycaster.ray.intersectPlane(this.waterPlaneMath, this.hitPoint);
      const uv = pt && this.waterSurface.worldToWaveUv(pt);
      if (uv) this.waveSim?.addDrop(uv.u, uv.v, hit ? 0.026 : 0.035, 0.29);
    }
  }

  public start(): void {
    if (this.isRunning || this.disposed || this.prefersReducedMotion || this.lost || !this.renderer)
      return;
    this.budget.reset();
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
    const ms = Math.max(1, now - this.lastTs);
    this.lastTs = now;
    const report = this.budget.sample(ms, now);
    if (report?.exhausted) {
      this.stop();
      this.fail();
      return;
    }
    if (report?.change) this.resize();
    if (this.debug && report && this.renderer) {
      const info = this.renderer.info;
      window.__SONA_STUDIO_STATS__ = {
        fps: 1000 / report.median,
        frameMs: report.median,
        p95: report.p95,
        variance: report.variance,
        longTasks: this.budget.longTasks,
        severe: this.budget.severe,
        losses: this.losses,
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        qualityTier: this.budget.tier,
        dpr: this.renderer.getPixelRatio(),
        pixels: this.canvas.width * this.canvas.height,
        reflectionSize: [this.reflW, this.reflH],
        transmissionSize: [this.transmission?.width ?? 0, this.transmission?.height ?? 0],
        textures: info.memory.textures,
        geometries: info.memory.geometries,
      };
    }
    this.renderFrame(Math.min(48, ms) / 1000);
    this.rafId = requestAnimationFrame(this.tick);
  };

  private renderPlanarReflection(planeY: number): void {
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
    this.skyMat.uniforms.u_isReflPass.value = 1.0;
    this.ribbon?.setReflectionPassMode(true);

    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.reflectionRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.reflectionCamera);
    this.renderer.setRenderTarget(prevTarget);

    this.skyMat.uniforms.u_isReflPass.value = 0.0;
    this.ribbon?.setReflectionPassMode(false);
    this.waterSurface.mesh.visible = true;
    this.waterSurface.setReflection(this.reflectionRT.texture, this.reflVP, this.reflW, this.reflH);
  }

  private renderFrame(dt: number): void {
    if (!this.renderer || !this.waterSurface || !this.ribbon) return;
    this.renderer.info.reset();
    this.elapsed += dt;
    this.pointerActiveStrength *= Math.exp(-dt * 2.2);

    this.pointer.update(dt);
    this.heroScrollSmooth += (this.heroScrollTarget - this.heroScrollSmooth) * Math.min(1, dt * 10);

    if (!this.dry && !this.disableWaterRipple && !this.prefersReducedMotion) {
      this.waveSim?.update(dt);
    }

    // Subtle sunlit camera framing shifting gently with pointer & scroll
    const ptrCamX = this.prefersReducedMotion ? 0 : this.pointer.heavyX.value * 0.34;
    const ptrCamY = this.prefersReducedMotion ? 0 : -this.pointer.heavyY.value * 0.16;
    this.camera.position.set(
      ptrCamX,
      1.15 + ptrCamY + this.heroScrollSmooth * 0.55,
      this.camera.aspect < 0.65 ? 7.5 : 8.2,
    );
    this.camLookTarget.set(ptrCamX * 0.2, 0.54 + this.heroScrollSmooth * 0.35, -0.15);
    this.camera.lookAt(this.camLookTarget);

    this.ribbon.update(dt, this.elapsed, this.heroScrollSmooth);
    if (!this.dry && this.frameId++ % budgets[this.budget.tier].interval === 0)
      this.renderPlanarReflection(this.waterSurface.planeY);
    this.waterSurface.mesh.visible = !this.dry;

    this.waterSurface.update({
      waveTexture: this.waveSim!.texture,
      elapsed: this.elapsed,
      pointerWorldXZ: this.pointerWorldXZ,
      pointerActive: this.pointerActiveStrength,
      reducedMotion: this.prefersReducedMotion,
    });

    if (this.transmission) {
      this.ribbon.front.visible = false;
      this.renderer.setRenderTarget(this.transmission);
      this.renderer.render(this.scene, this.camera);
      this.ribbon.front.visible = true;
      this.renderer.setRenderTarget(null);
    }
    this.renderer.render(this.scene, this.camera);
    if (!this.canvas.classList.contains('ready')) this.canvas.classList.add('ready');
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.ribbon?.dispose();
    this.waterSurface?.dispose();
    this.waveSim?.dispose();
    this.reflectionRT?.dispose();
    this.skyMesh?.geometry.dispose();
    this.skyMat?.dispose();
    this.budget?.dispose();
    this.transmission?.dispose();
    this.mark?.dispose();
    this.renderer?.dispose();
    if (!this.canvas.isConnected && !this.lost) this.renderer?.forceContextLoss();
    if (this.debug) delete window.__SONA_STUDIO_STATS__;
    this.renderer = null;
  }
}
