import * as THREE from 'three';
import { hexToRgba, mixOklabHex } from '../design/colourSystem';
import { SCENE_PALETTES, type ScenePalettePreset } from '../design/scenePalettes';

export interface ChromaticScrollInput {
  heroExit: number;        // 0..1
  interludeFocus: number;  // 0..1 (Kinetic Threshold Bridge)
  arcadeFocus: number;     // 0..1
  asterismFocus: number;   // 0..1
  arcadeMood: number;      // 0..1
  asterismMood: number;    // 0..1
  spectralImpulse: number; // 0..1 transient optical moment on click/tab switch/strong gesture
  arcadeShotIndex: number; // 0 | 1 | 2 subtle temperature refinement without competing hues
}

export interface ChromaticFrameState {
  // Sky
  skyHorizon: THREE.Color;
  skyMid: THREE.Color;
  skyZenith: THREE.Color;
  sunGlow: THREE.Color;
  sunGlowStrength: number;
  sceneBackground: THREE.Color;

  // Water
  waterShallow: THREE.Color;
  waterDeep: THREE.Color;
  waterCaustic: THREE.Color;
  waterSpecular: THREE.Color;
  waterHorizon: THREE.Color;
  waterReflectionMix: number;

  // Lights
  keyColor: THREE.Color;
  keyIntensity: number;
  fillColor: THREE.Color;
  fillIntensity: number;
  rimColor: THREE.Color;
  rimIntensity: number;
  bounceColor: THREE.Color;
  bounceIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  coreColor: THREE.Color;
  coreIntensity: number;
  envIntensity: number;
  exposure: number;

  // Material Colors
  shellExteriorColor: THREE.Color;
  shellPorcelainColor: THREE.Color;
  cavityMetalColor: THREE.Color;
  titaniumTint: THREE.Color;
  glassAttenuation: THREE.Color;
  glassAttenuationDist: number;
  kernelColor: THREE.Color;
  kernelEmissive: THREE.Color;
  kernelEmissiveIntensity: number;

  // Continuous environment blend weights [0..1]
  envDarkWeight: number;
  envPrecisionWeight: number;
}

function makePresetColors(p: ScenePalettePreset) {
  return {
    skyHorizon: new THREE.Color(p.skyHorizon),
    skyMid: new THREE.Color(p.skyMid),
    skyZenith: new THREE.Color(p.skyZenith),
    sunGlow: new THREE.Color(p.sunGlow),
    sceneBackground: new THREE.Color(p.sceneBackground),

    waterShallow: new THREE.Color(p.waterShallow),
    waterDeep: new THREE.Color(p.waterDeep),
    waterCaustic: new THREE.Color(p.waterCaustic),
    waterSpecular: new THREE.Color(p.waterSpecular),
    waterHorizon: new THREE.Color(p.waterHorizon),

    keyColor: new THREE.Color(p.keyColor),
    fillColor: new THREE.Color(p.fillColor),
    rimColor: new THREE.Color(p.rimColor),
    bounceColor: new THREE.Color(p.bounceColor),
    hemiSky: new THREE.Color(p.hemiSky),
    hemiGround: new THREE.Color(p.hemiGround),
    coreColor: new THREE.Color(p.coreColor),

    shellExteriorColor: new THREE.Color(p.shellExteriorColor),
    shellPorcelainColor: new THREE.Color(p.shellPorcelainColor),
    cavityMetalColor: new THREE.Color(p.cavityMetalColor),
    titaniumTint: new THREE.Color(p.titaniumTint),
    glassAttenuation: new THREE.Color(p.glassAttenuation),
    kernelColor: new THREE.Color(p.kernelColor),
    kernelEmissive: new THREE.Color(p.kernelEmissive),
  };
}

/**
 * ChromaticDirector — Unified Linear 3D + OKLab DOM Chromatic Choreographer.
 *
 * - Zero per-frame allocations (all THREE.Color buffers are pre-allocated and reused)
 * - Staggered temporal choreography: optical core & cavity shift slightly ahead of sky & atmosphere
 * - Routes Hero -> Arcade transitions through Kinetic Threshold (Deep Petrol Slate) so intermediate
 *   scroll frames stay rich, architectural, and free of muddy grey or washed-out lavender
 * - Synchronizes DOM CSS custom properties cleanly without triggering per-frame React state updates
 */
export class ChromaticDirector {
  private readonly dayP = SCENE_PALETTES.mineralDaylight;
  private readonly thrP = SCENE_PALETTES.kineticThreshold;
  private readonly arcP = SCENE_PALETTES.chromaticResonance;
  private readonly optP = SCENE_PALETTES.opticalPrecision;

  private readonly dayC = makePresetColors(this.dayP);
  private readonly thrC = makePresetColors(this.thrP);
  private readonly arcC = makePresetColors(this.arcP);
  private readonly optC = makePresetColors(this.optP);

  private readonly vermilion = new THREE.Color('#C94F40');
  private readonly amberWarm = new THREE.Color('#E3AA52');
  private readonly copperWarm = new THREE.Color('#C67647');
  private readonly tmpA = new THREE.Color();

  private lastDomSyncKey = '';

  public readonly state: ChromaticFrameState = {
    skyHorizon: this.dayC.skyHorizon.clone(),
    skyMid: this.dayC.skyMid.clone(),
    skyZenith: this.dayC.skyZenith.clone(),
    sunGlow: this.dayC.sunGlow.clone(),
    sunGlowStrength: this.dayP.sunGlowStrength,
    sceneBackground: this.dayC.sceneBackground.clone(),

    waterShallow: this.dayC.waterShallow.clone(),
    waterDeep: this.dayC.waterDeep.clone(),
    waterCaustic: this.dayC.waterCaustic.clone(),
    waterSpecular: this.dayC.waterSpecular.clone(),
    waterHorizon: this.dayC.waterHorizon.clone(),
    waterReflectionMix: this.dayP.waterReflectionMix,

    keyColor: this.dayC.keyColor.clone(),
    keyIntensity: this.dayP.keyIntensity,
    fillColor: this.dayC.fillColor.clone(),
    fillIntensity: this.dayP.fillIntensity,
    rimColor: this.dayC.rimColor.clone(),
    rimIntensity: this.dayP.rimIntensity,
    bounceColor: this.dayC.bounceColor.clone(),
    bounceIntensity: this.dayP.bounceIntensity,
    hemiSky: this.dayC.hemiSky.clone(),
    hemiGround: this.dayC.hemiGround.clone(),
    hemiIntensity: this.dayP.hemiIntensity,
    coreColor: this.dayC.coreColor.clone(),
    coreIntensity: this.dayP.coreIntensity,
    envIntensity: this.dayP.envIntensity,
    exposure: this.dayP.exposure,

    shellExteriorColor: this.dayC.shellExteriorColor.clone(),
    shellPorcelainColor: this.dayC.shellPorcelainColor.clone(),
    cavityMetalColor: this.dayC.cavityMetalColor.clone(),
    titaniumTint: this.dayC.titaniumTint.clone(),
    glassAttenuation: this.dayC.glassAttenuation.clone(),
    glassAttenuationDist: this.dayP.glassAttenuationDist,
    kernelColor: this.dayC.kernelColor.clone(),
    kernelEmissive: this.dayC.kernelEmissive.clone(),
    kernelEmissiveIntensity: this.dayP.kernelEmissiveIntensity,

    envDarkWeight: 0,
    envPrecisionWeight: 0,
  };

  /**
   * Computes a clean 3-stop blend: Mineral Daylight -> Kinetic Threshold -> Chromatic Resonance -> Optical Precision.
   * Uses a smooth quadratic bridge through Kinetic Threshold so mid-scroll frames have deep Petrol Slate authority.
   */
  private blendFour(
    out: THREE.Color,
    cDay: THREE.Color,
    cThr: THREE.Color,
    cArc: THREE.Color,
    cOpt: THREE.Color,
    wThr: number,
    wArc: number,
    wOpt: number,
  ): void {
    out.copy(cDay);
    if (wThr > 0.0001) out.lerp(cThr, wThr);
    if (wArc > 0.0001) out.lerp(cArc, wArc);
    if (wOpt > 0.0001) out.lerp(cOpt, wOpt);
  }

  private blendScalar(
    vDay: number,
    vThr: number,
    vArc: number,
    vOpt: number,
    wThr: number,
    wArc: number,
    wOpt: number,
  ): number {
    let v = vDay;
    v = THREE.MathUtils.lerp(v, vThr, wThr);
    v = THREE.MathUtils.lerp(v, vArc, wArc);
    v = THREE.MathUtils.lerp(v, vOpt, wOpt);
    return v;
  }

  public update(input: ChromaticScrollInput): ChromaticFrameState {
    const { interludeFocus, arcadeMood, asterismMood, spectralImpulse, arcadeShotIndex } = input;

    // Staggered temporal curves (Colour Script Section 4):
    // 1. Optical Core & Cavity lead transitions slightly
    const coreArc = THREE.MathUtils.smoothstep(arcadeMood, 0.0, 0.78);
    const coreOpt = THREE.MathUtils.smoothstep(asterismMood, 0.0, 0.82);

    // 2. Atmosphere & Sky follow sculptural opening cleanly through Petrol Kinetic Threshold
    const bridgePulse =
      Math.max(
        interludeFocus * 0.85,
        Math.sin(Math.min(1, arcadeMood) * Math.PI) * 0.65,
        Math.sin(Math.min(1, asterismMood) * Math.PI) * 0.35,
      ) * (1 - asterismMood * 0.72);

    const wThr = THREE.MathUtils.clamp(bridgePulse, 0, 1);
    const wArc = THREE.MathUtils.smoothstep(arcadeMood, 0.08, 0.92);
    const wOpt = THREE.MathUtils.smoothstep(asterismMood, 0.06, 0.9);

    const s = this.state;

    // Sky Cyclorama
    this.blendFour(s.skyHorizon, this.dayC.skyHorizon, this.thrC.skyHorizon, this.arcC.skyHorizon, this.optC.skyHorizon, wThr, wArc, wOpt);
    this.blendFour(s.skyMid, this.dayC.skyMid, this.thrC.skyMid, this.arcC.skyMid, this.optC.skyMid, wThr, wArc, wOpt);
    this.blendFour(s.skyZenith, this.dayC.skyZenith, this.thrC.skyZenith, this.arcC.skyZenith, this.optC.skyZenith, wThr, wArc, wOpt);
    this.blendFour(s.sunGlow, this.dayC.sunGlow, this.thrC.sunGlow, this.arcC.sunGlow, this.optC.sunGlow, wThr, wArc, wOpt);
    this.blendFour(s.sceneBackground, this.dayC.sceneBackground, this.thrC.sceneBackground, this.arcC.sceneBackground, this.optC.sceneBackground, wThr, wArc, wOpt);
    s.sunGlowStrength = this.blendScalar(
      this.dayP.sunGlowStrength,
      this.thrP.sunGlowStrength,
      this.arcP.sunGlowStrength,
      this.optP.sunGlowStrength,
      wThr,
      wArc,
      wOpt,
    ) + spectralImpulse * 0.14;

    // Water Basin
    this.blendFour(s.waterShallow, this.dayC.waterShallow, this.thrC.waterShallow, this.arcC.waterShallow, this.optC.waterShallow, wThr, wArc, wOpt);
    this.blendFour(s.waterDeep, this.dayC.waterDeep, this.thrC.waterDeep, this.arcC.waterDeep, this.optC.waterDeep, wThr, wArc, wOpt);
    this.blendFour(s.waterCaustic, this.dayC.waterCaustic, this.thrC.waterCaustic, this.arcC.waterCaustic, this.optC.waterCaustic, wThr, wArc, wOpt);
    this.blendFour(s.waterSpecular, this.dayC.waterSpecular, this.thrC.waterSpecular, this.arcC.waterSpecular, this.optC.waterSpecular, wThr, wArc, wOpt);
    this.blendFour(s.waterHorizon, this.dayC.waterHorizon, this.thrC.waterHorizon, this.arcC.waterHorizon, this.optC.waterHorizon, wThr, wArc, wOpt);
    s.waterReflectionMix = this.blendScalar(
      this.dayP.waterReflectionMix,
      this.thrP.waterReflectionMix,
      this.arcP.waterReflectionMix,
      this.optP.waterReflectionMix,
      wThr,
      wArc,
      wOpt,
    );

    // 6-Role Lighting Rig
    this.blendFour(s.keyColor, this.dayC.keyColor, this.thrC.keyColor, this.arcC.keyColor, this.optC.keyColor, wThr, wArc, wOpt);
    s.keyIntensity = this.blendScalar(this.dayP.keyIntensity, this.thrP.keyIntensity, this.arcP.keyIntensity, this.optP.keyIntensity, wThr, wArc, wOpt);

    this.blendFour(s.fillColor, this.dayC.fillColor, this.thrC.fillColor, this.arcC.fillColor, this.optC.fillColor, wThr, wArc, wOpt);
    s.fillIntensity = this.blendScalar(this.dayP.fillIntensity, this.thrP.fillIntensity, this.arcP.fillIntensity, this.optP.fillIntensity, wThr, wArc, wOpt);

    this.blendFour(s.rimColor, this.dayC.rimColor, this.thrC.rimColor, this.arcC.rimColor, this.optC.rimColor, wThr, wArc, wOpt);
    s.rimIntensity =
      this.blendScalar(this.dayP.rimIntensity, this.thrP.rimIntensity, this.arcP.rimIntensity, this.optP.rimIntensity, wThr, wArc, wOpt) +
      spectralImpulse * 0.7;

    this.blendFour(s.bounceColor, this.dayC.bounceColor, this.thrC.bounceColor, this.arcC.bounceColor, this.optC.bounceColor, wThr, wArc, wOpt);
    s.bounceIntensity = this.blendScalar(this.dayP.bounceIntensity, this.thrP.bounceIntensity, this.arcP.bounceIntensity, this.optP.bounceIntensity, wThr, wArc, wOpt);

    this.blendFour(s.hemiSky, this.dayC.hemiSky, this.thrC.hemiSky, this.arcC.hemiSky, this.optC.hemiSky, wThr, wArc, wOpt);
    this.blendFour(s.hemiGround, this.dayC.hemiGround, this.thrC.hemiGround, this.arcC.hemiGround, this.optC.hemiGround, wThr, wArc, wOpt);
    s.hemiIntensity = this.blendScalar(this.dayP.hemiIntensity, this.thrP.hemiIntensity, this.arcP.hemiIntensity, this.optP.hemiIntensity, wThr, wArc, wOpt);

    // Optical Core & Material Adaptation (leads atmosphere slightly)
    this.blendFour(s.coreColor, this.dayC.coreColor, this.thrC.coreColor, this.arcC.coreColor, this.optC.coreColor, wThr, coreArc, coreOpt);
    s.coreIntensity =
      this.blendScalar(this.dayP.coreIntensity, this.thrP.coreIntensity, this.arcP.coreIntensity, this.optP.coreIntensity, wThr, coreArc, coreOpt) +
      spectralImpulse * 3.8;

    // Subtle disciplined shot-index warmth modulation within Arcade (Amber -> Copper -> Vermilion)
    if (coreArc > 0.05 && coreOpt < 0.8) {
      const shotTint =
        arcadeShotIndex === 2 ? this.vermilion : arcadeShotIndex === 1 ? this.copperWarm : this.amberWarm;
      const w = coreArc * (1 - coreOpt) * 0.34;
      s.coreColor.lerp(shotTint, w);
      s.rimColor.lerp(shotTint, w * 0.65);
      s.sunGlow.lerp(shotTint, w * 0.45);
    }

    // Transient State 05 — Spectral Moment (strictly caused by strong user impulse / opening)
    if (spectralImpulse > 0.02) {
      this.tmpA.copy(wArc > 0.35 ? this.vermilion : this.amberWarm);
      s.coreColor.lerp(this.tmpA, spectralImpulse * 0.48);
      s.waterCaustic.lerp(this.tmpA, spectralImpulse * 0.32);
    }

    s.envIntensity = this.blendScalar(this.dayP.envIntensity, this.thrP.envIntensity, this.arcP.envIntensity, this.optP.envIntensity, wThr, wArc, wOpt);
    s.exposure = this.blendScalar(this.dayP.exposure, this.thrP.exposure, this.arcP.exposure, this.optP.exposure, wThr, wArc, wOpt);

    this.blendFour(s.shellExteriorColor, this.dayC.shellExteriorColor, this.thrC.shellExteriorColor, this.arcC.shellExteriorColor, this.optC.shellExteriorColor, wThr, wArc, wOpt);
    this.blendFour(s.shellPorcelainColor, this.dayC.shellPorcelainColor, this.thrC.shellPorcelainColor, this.arcC.shellPorcelainColor, this.optC.shellPorcelainColor, wThr, wArc, wOpt);
    this.blendFour(s.cavityMetalColor, this.dayC.cavityMetalColor, this.thrC.cavityMetalColor, this.arcC.cavityMetalColor, this.optC.cavityMetalColor, wThr, coreArc, coreOpt);
    this.blendFour(s.titaniumTint, this.dayC.titaniumTint, this.thrC.titaniumTint, this.arcC.titaniumTint, this.optC.titaniumTint, wThr, wArc, wOpt);
    this.blendFour(s.glassAttenuation, this.dayC.glassAttenuation, this.thrC.glassAttenuation, this.arcC.glassAttenuation, this.optC.glassAttenuation, wThr, coreArc, coreOpt);
    s.glassAttenuationDist = this.blendScalar(
      this.dayP.glassAttenuationDist,
      this.thrP.glassAttenuationDist,
      this.arcP.glassAttenuationDist,
      this.optP.glassAttenuationDist,
      wThr,
      coreArc,
      coreOpt,
    );

    this.blendFour(s.kernelColor, this.dayC.kernelColor, this.thrC.kernelColor, this.arcC.kernelColor, this.optC.kernelColor, wThr, coreArc, coreOpt);
    this.blendFour(s.kernelEmissive, this.dayC.kernelEmissive, this.thrC.kernelEmissive, this.arcC.kernelEmissive, this.optC.kernelEmissive, wThr, coreArc, coreOpt);
    s.kernelEmissiveIntensity =
      this.blendScalar(
        this.dayP.kernelEmissiveIntensity,
        this.thrP.kernelEmissiveIntensity,
        this.arcP.kernelEmissiveIntensity,
        this.optP.kernelEmissiveIntensity,
        wThr,
        coreArc,
        coreOpt,
      ) + spectralImpulse * 1.15;

    s.envDarkWeight = THREE.MathUtils.clamp(Math.max(wArc, wThr * 0.75) * (1 - wOpt), 0, 1);
    s.envPrecisionWeight = wOpt;

    this.syncDomTokens(wArc, wOpt);
    return s;
  }

  /**
   * Synchronizes subtle scene-reactive CSS custom properties via OKLab interpolation.
   * Quantized to 2% steps so DOM style writes stay ultra-light and never trigger flicker.
   */
  private syncDomTokens(wArc: number, wOpt: number): void {
    if (typeof document === 'undefined') return;
    const qa = Math.round(wArc * 50) / 50;
    const qo = Math.round(wOpt * 50) / 50;
    const key = `${qa.toFixed(2)}:${qo.toFixed(2)}`;
    if (key === this.lastDomSyncKey) return;
    this.lastDomSyncKey = key;

    const root = document.documentElement.style;
    const accentDayToArc = mixOklabHex(this.dayP.domAccent, this.arcP.domAccent, qa);
    const activeAccent = mixOklabHex(accentDayToArc, this.optP.domAccent, qo);

    const headerBase = mixOklabHex(
      mixOklabHex(this.dayP.headerBg, this.arcP.headerBg, qa),
      this.optP.headerBg,
      qo,
    );
    const headerAlpha = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(this.dayP.headerAlpha, this.arcP.headerAlpha, qa),
      this.optP.headerAlpha,
      qo,
    );

    root.setProperty('--live-scene-accent', activeAccent);
    root.setProperty('--live-header-bg', hexToRgba(headerBase, headerAlpha));
  }

  public resetDomTokens(): void {
    if (typeof document === 'undefined') return;
    this.lastDomSyncKey = '';
    const root = document.documentElement.style;
    root.removeProperty('--live-scene-accent');
    root.removeProperty('--live-header-bg');
  }
}
