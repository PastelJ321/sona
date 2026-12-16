import { RESONANT_PALETTE } from './colourSystem';

export type ScenePaletteId =
  | 'mineralDaylight'
  | 'kineticThreshold'
  | 'chromaticResonance'
  | 'opticalPrecision'
  | 'nocturnalMatter';

export type MaterialStudyLightingId =
  | 'neutral'
  | 'warm'
  | 'cool'
  | 'chromatic'
  | 'lowkey'
  | 'directional';

export interface ScenePalettePreset {
  id: ScenePaletteId;
  label: string;
  polarity: 'light' | 'dark';

  // Sky Cyclorama (sRGB hex, converted to linear in shader/Three.Color)
  skyHorizon: string;
  skyMid: string;
  skyZenith: string;
  sunGlow: string;
  sunGlowStrength: number;
  sceneBackground: string;

  // Water Basin
  waterShallow: string;
  waterDeep: string;
  waterCaustic: string;
  waterSpecular: string;
  waterHorizon: string;
  waterReflectionMix: number;

  // 6-Role Cinematic Lighting Rig
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  bounceColor: string;
  bounceIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  coreColor: string;
  coreIntensity: number;
  envIntensity: number;
  exposure: number;

  // Sculptural Dual-Face Matter Adaptation
  shellExteriorColor: string;
  shellPorcelainColor: string;
  cavityMetalColor: string;
  titaniumTint: string;
  glassAttenuation: string;
  glassAttenuationDist: number;
  kernelColor: string;
  kernelEmissive: string;
  kernelEmissiveIntensity: number;

  // DOM Synchronized Colour System
  domInk: string;
  domMuted: string;
  domAccent: string;
  domRule: string;
  headerBg: string;
  headerAlpha: number;
}

/**
 * Five Unified Scene States of ONE Physical World — SONA Creative Direction 3.0.
 * Every palette enforces strict Value Hierarchy (tested in grayscale) and Warm/Cool Contrast.
 */
export const SCENE_PALETTES: Record<ScenePaletteId, ScenePalettePreset> = {
  mineralDaylight: {
    id: 'mineralDaylight',
    label: 'Mineral Daylight',
    polarity: 'light',

    skyHorizon: '#EAE2D4',
    skyMid: '#CEDAE0',
    skyZenith: '#7F9FB0',
    sunGlow: '#F5DFBA',
    sunGlowStrength: 0.24,
    sceneBackground: '#D9DFE1',

    waterShallow: '#2A4E5D',
    waterDeep: '#142E3B',
    waterCaustic: '#E9CFA2',
    waterSpecular: '#F6E6C6',
    waterHorizon: '#D4CEC2',
    waterReflectionMix: 0.56,

    keyColor: '#FFF0D6', // ~3900K warm architectural daylight
    keyIntensity: 3.15,
    fillColor: '#8FB4CC', // ~6600K cool sky shadow fill
    fillIntensity: 0.82,
    rimColor: '#C5DCE7',
    rimIntensity: 1.25,
    bounceColor: '#254C5C', // Petrol basin bounce
    bounceIntensity: 0.72,
    hemiSky: '#D5E4ED',
    hemiGround: '#1E3C4A',
    hemiIntensity: 0.68,
    coreColor: '#E3AA54',
    coreIntensity: 3.2,
    envIntensity: 0.92,
    exposure: 1.04,

    shellExteriorColor: '#ECE4D6',
    shellPorcelainColor: '#F3EEE4',
    cavityMetalColor: '#1B4357',
    titaniumTint: '#C8CDCC',
    glassAttenuation: '#D8ECF6',
    glassAttenuationDist: 3.4,
    kernelColor: '#E0A349',
    kernelEmissive: '#D69A45',
    kernelEmissiveIntensity: 1.05,

    domInk: RESONANT_PALETTE.deepInk,
    domMuted: '#324854',
    domAccent: RESONANT_PALETTE.mineralCobalt,
    domRule: 'rgba(16, 26, 33, 0.16)',
    headerBg: '#EFEAE0',
    headerAlpha: 0.72,
  },

  kineticThreshold: {
    id: 'kineticThreshold',
    label: 'Kinetic Threshold',
    polarity: 'dark',

    skyHorizon: '#2B4454',
    skyMid: '#1C3042',
    skyZenith: '#111D2B',
    sunGlow: '#D69A45',
    sunGlowStrength: 0.28,
    sceneBackground: '#182A38',

    waterShallow: '#1B3A4B',
    waterDeep: '#0D1B27',
    waterCaustic: '#D89E4A',
    waterSpecular: '#F0CE93',
    waterHorizon: '#29404F',
    waterReflectionMix: 0.64,

    keyColor: '#F4D4A8',
    keyIntensity: 2.65,
    fillColor: '#4E7AA6',
    fillIntensity: 0.75,
    rimColor: '#D69A45',
    rimIntensity: 1.65,
    bounceColor: '#1D4259',
    bounceIntensity: 0.68,
    hemiSky: '#587894',
    hemiGround: '#101E2B',
    hemiIntensity: 0.48,
    coreColor: '#DF9543',
    coreIntensity: 5.8,
    envIntensity: 0.84,
    exposure: 1.06,

    shellExteriorColor: '#8B8984',
    shellPorcelainColor: '#B5B0A6',
    cavityMetalColor: '#214887',
    titaniumTint: '#C2C8CC',
    glassAttenuation: '#D8B17E',
    glassAttenuationDist: 1.5,
    kernelColor: '#DC8E3D',
    kernelEmissive: '#D68634',
    kernelEmissiveIntensity: 1.65,

    domInk: RESONANT_PALETTE.chalk,
    domMuted: '#B8C7D2',
    domAccent: RESONANT_PALETTE.amberBright,
    domRule: 'rgba(245, 242, 233, 0.18)',
    headerBg: '#13222E',
    headerAlpha: 0.84,
  },

  chromaticResonance: {
    id: 'chromaticResonance',
    label: 'Chromatic Resonance',
    polarity: 'dark',

    skyHorizon: '#142347',
    skyMid: '#0F1B38',
    skyZenith: '#091022',
    sunGlow: '#3E6AD4',
    sunGlowStrength: 0.16,
    sceneBackground: '#0E1833',

    waterShallow: '#1A3163',
    waterDeep: '#0B1325',
    waterCaustic: '#DC9A46',
    waterSpecular: '#F3D295',
    waterHorizon: '#1B2F57',
    waterReflectionMix: 0.68,

    keyColor: '#F2CFA0', // Focused warm amber-champagne key
    keyIntensity: 2.55,
    fillColor: '#3E6AD4', // Disciplined ultramarine fill (zero pink/green neon!)
    fillIntensity: 1.05,
    rimColor: '#E09C44',
    rimIntensity: 1.85,
    bounceColor: '#1E3C82',
    bounceIntensity: 0.85,
    hemiSky: '#3A5A9E',
    hemiGround: '#0B1224',
    hemiIntensity: 0.44,
    coreColor: '#DF8B3B',
    coreIntensity: 8.4,
    envIntensity: 0.82,
    exposure: 1.08,

    shellExteriorColor: '#434E5B', // Shadowed volcanic slate-mineral outer shell
    shellPorcelainColor: '#66707C',
    cavityMetalColor: '#2854C5', // Exposed luminous anodized ultramarine interior!
    titaniumTint: '#C9D0D8',
    glassAttenuation: '#C9DDF0',
    glassAttenuationDist: 2.8,
    kernelColor: '#EA983F',
    kernelEmissive: '#DD7834',
    kernelEmissiveIntensity: 2.6,

    domInk: RESONANT_PALETTE.chalk,
    domMuted: '#BDCADE',
    domAccent: RESONANT_PALETTE.amberBright,
    domRule: 'rgba(245, 242, 233, 0.18)',
    headerBg: '#101A33',
    headerAlpha: 0.88,
  },

  opticalPrecision: {
    id: 'opticalPrecision',
    label: 'Optical Precision',
    polarity: 'light',

    skyHorizon: '#F4EFE5',
    skyMid: '#DFE8EE',
    skyZenith: '#A9C2D1',
    sunGlow: '#FAF4E8',
    sunGlowStrength: 0.18,
    sceneBackground: '#ECE8DF',

    waterShallow: '#688596',
    waterDeep: '#335061',
    waterCaustic: '#C9DFEE',
    waterSpecular: '#FBF8F0',
    waterHorizon: '#E4E2DA',
    waterReflectionMix: 0.58,

    keyColor: '#FFF7EA', // Crisp architectural north-east daylight (~5200K)
    keyIntensity: 2.95,
    fillColor: '#A8C7DE',
    fillIntensity: 0.92,
    rimColor: '#628DC4',
    rimIntensity: 1.15,
    bounceColor: '#567587',
    bounceIntensity: 0.65,
    hemiSky: '#E6EFF5',
    hemiGround: '#3E5869',
    hemiIntensity: 0.78,
    coreColor: '#98C4E8',
    coreIntensity: 2.6,
    envIntensity: 0.96,
    exposure: 1.02,

    shellExteriorColor: '#F2ECE1', // Warm chalk limestone contrasts against cool sky & slate water
    shellPorcelainColor: '#F7F4EC',
    cavityMetalColor: '#294F8F', // Refined mineral cobalt interior
    titaniumTint: '#D2D7D8',
    glassAttenuation: '#DCEBF5',
    glassAttenuationDist: 3.6,
    kernelColor: '#4C76B8',
    kernelEmissive: '#3D69B0',
    kernelEmissiveIntensity: 0.72,

    domInk: RESONANT_PALETTE.deepInk,
    domMuted: '#364D5B',
    domAccent: RESONANT_PALETTE.mineralCobalt,
    domRule: 'rgba(16, 26, 33, 0.15)',
    headerBg: '#F4F0E7',
    headerAlpha: 0.9,
  },

  nocturnalMatter: {
    id: 'nocturnalMatter',
    label: 'Nocturnal Matter',
    polarity: 'dark',

    skyHorizon: '#193B49',
    skyMid: '#122732',
    skyZenith: '#0B1319',
    sunGlow: '#F3DBA5',
    sunGlowStrength: 0.18,
    sceneBackground: '#101A21',

    waterShallow: '#1E4C4E',
    waterDeep: '#0B161D',
    waterCaustic: '#4E9A84',
    waterSpecular: '#F3DBA5',
    waterHorizon: '#16313D',
    waterReflectionMix: 0.66,

    keyColor: '#F3DBA5',
    keyIntensity: 2.35,
    fillColor: '#2D7261',
    fillIntensity: 0.85,
    rimColor: '#B5C8D0',
    rimIntensity: 1.35,
    bounceColor: '#193B49',
    bounceIntensity: 0.7,
    hemiSky: '#2E5666',
    hemiGround: '#0A1318',
    hemiIntensity: 0.42,
    coreColor: '#E8C98A',
    coreIntensity: 4.5,
    envIntensity: 0.78,
    exposure: 1.05,

    shellExteriorColor: '#3C4A52',
    shellPorcelainColor: '#66747A',
    cavityMetalColor: '#215B52',
    titaniumTint: '#C2CAC9',
    glassAttenuation: '#95C4BA',
    glassAttenuationDist: 1.7,
    kernelColor: '#E4C484',
    kernelEmissive: '#D6B16A',
    kernelEmissiveIntensity: 1.4,

    domInk: RESONANT_PALETTE.chalk,
    domMuted: '#B6C7CE',
    domAccent: RESONANT_PALETTE.champagneLight,
    domRule: 'rgba(245, 242, 233, 0.16)',
    headerBg: '#101A21',
    headerAlpha: 0.9,
  },
};

/**
 * Six Calibrated Lighting Presets for the Material Study Lab (`?studio=material&light=...`).
 * Validates that every material remains legible, tactile, and non-plastic across all lighting regimes.
 */
export interface MaterialStudyLightConfig {
  id: MaterialStudyLightingId;
  name: string;
  bg: string;
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  fillPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
}

export const MATERIAL_STUDY_LIGHTS: Record<MaterialStudyLightingId, MaterialStudyLightConfig> = {
  neutral: {
    id: 'neutral',
    name: '01 · Neutral Studio Lighting',
    bg: '#C8CDD1',
    keyColor: '#FFFFFF',
    keyIntensity: 2.9,
    keyPos: [5.5, 8.0, 6.2],
    fillColor: '#DCE3EA',
    fillIntensity: 0.9,
    fillPos: [-6.5, 3.8, 4.5],
    rimColor: '#F5F7FA',
    rimIntensity: 1.1,
    rimPos: [-1.5, 5.2, -7.2],
    hemiSky: '#E6E9EC',
    hemiGround: '#545B61',
    hemiIntensity: 0.72,
    envIntensity: 0.95,
    exposure: 1.0,
  },
  warm: {
    id: 'warm',
    name: '02 · Warm Daylight (3800K / 6400K Shadow)',
    bg: '#DCD4C6',
    keyColor: '#FFE8C2',
    keyIntensity: 3.3,
    keyPos: [6.8, 7.2, 5.8],
    fillColor: '#8FB2CE',
    fillIntensity: 0.85,
    fillPos: [-7.0, 3.2, 5.0],
    rimColor: '#F4D5A6',
    rimIntensity: 1.2,
    rimPos: [-2.0, 4.5, -7.0],
    hemiSky: '#CFE0EC',
    hemiGround: '#243C4A',
    hemiIntensity: 0.65,
    envIntensity: 0.9,
    exposure: 1.04,
  },
  cool: {
    id: 'cool',
    name: '03 · Cool Architectural Daylight (6500K)',
    bg: '#C9D7E0',
    keyColor: '#E2F0FF',
    keyIntensity: 3.0,
    keyPos: [-5.5, 8.6, 5.8],
    fillColor: '#D6C9B8',
    fillIntensity: 0.78,
    fillPos: [6.5, 2.8, 4.8],
    rimColor: '#9DC4E3',
    rimIntensity: 1.35,
    rimPos: [2.2, 5.4, -7.5],
    hemiSky: '#D5E7F5',
    hemiGround: '#2D414D',
    hemiIntensity: 0.72,
    envIntensity: 0.95,
    exposure: 1.02,
  },
  chromatic: {
    id: 'chromatic',
    name: '04 · Deep Chromatic Lighting (Cobalt × Amber)',
    bg: '#132040',
    keyColor: '#F3C789',
    keyIntensity: 2.8,
    keyPos: [5.0, 6.8, 5.5],
    fillColor: '#3B6BE0',
    fillIntensity: 1.25,
    fillPos: [-6.5, 3.2, 4.5],
    rimColor: '#DF843B',
    rimIntensity: 2.1,
    rimPos: [-1.5, 4.8, -6.8],
    hemiSky: '#30549E',
    hemiGround: '#0A1120',
    hemiIntensity: 0.45,
    envIntensity: 0.82,
    exposure: 1.08,
  },
  lowkey: {
    id: 'lowkey',
    name: '05 · Low-Key Cinematic Lighting',
    bg: '#10181F',
    keyColor: '#F2DFC0',
    keyIntensity: 2.6,
    keyPos: [6.4, 5.4, 3.2],
    fillColor: '#2B4B5E',
    fillIntensity: 0.42,
    fillPos: [-6.0, 2.0, 4.0],
    rimColor: '#C5DCE7',
    rimIntensity: 1.85,
    rimPos: [-3.2, 5.6, -6.5],
    hemiSky: '#233B4A',
    hemiGround: '#080D11',
    hemiIntensity: 0.28,
    envIntensity: 0.62,
    exposure: 1.08,
  },
  directional: {
    id: 'directional',
    name: '06 · Strong Grazing Directional Highlights',
    bg: '#1B2834',
    keyColor: '#FFF2DC',
    keyIntensity: 4.1,
    keyPos: [8.5, 3.8, 1.8],
    fillColor: '#4E7088',
    fillIntensity: 0.48,
    fillPos: [-7.0, 4.5, 4.0],
    rimColor: '#E8A852',
    rimIntensity: 1.95,
    rimPos: [-4.5, 3.5, -5.5],
    hemiSky: '#4A687A',
    hemiGround: '#0D171F',
    hemiIntensity: 0.36,
    envIntensity: 0.78,
    exposure: 1.0,
  },
};
