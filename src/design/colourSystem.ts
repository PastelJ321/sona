/**
 * SONA Creative Direction 3.0 — Master Colour System
 *
 * Colour is not applied. It emerges from material, light, reflection, absorption, shadow, and motion.
 *
 * Provides:
 * - Curated Resonant Matter palette tokens
 * - Perceptually uniform OKLab colour space conversions & interpolation (for DOM / UI transitions)
 * - WCAG 2.1 relative luminance & contrast ratio verification helpers
 */

export interface RGBTuple {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
}

export interface OKLabColor {
  L: number;
  a: number;
  b: number;
}

export const RESONANT_PALETTE = {
  // Foundation / Mineral & Metal Matter
  chalk: '#F5F2E9',
  mineralIvory: '#EDE7DA',
  porcelain: '#E9E5DB',
  warmLimestone: '#D4C6AF',
  mineralPaper: '#F1ECE2',
  satinTitanium: '#B5B9B8',
  brushedTitanium: '#A6AAA7',
  volcanicGraphite: '#3A4349',

  // Depth / Atmosphere & Water
  deepInk: '#101A21',
  obsidian: '#171C1F',
  petrolBlue: '#193B49',
  deepOcean: '#273E48',
  midnightCobalt: '#162447',
  atmosphericMist: '#91AFBD',

  // Controlled Chromatic Accents (never competed simultaneously)
  ultramarine: '#2854C5',
  mineralCobalt: '#2D5399',
  warmAmber: '#D69A45',
  amberBright: '#E4AA52',
  mineralVermilion: '#C94F40',
  deepEmerald: '#286A58',

  // Optical / Reflected Light
  glacialBlue: '#C5DCE7',
  champagneLight: '#F3DBA5',
  softOpal: '#DFE4E1',
  coolSilverLight: '#D1DFE6',
} as const;

export function hexToRgb(hex: string): RGBTuple {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

export function rgbToHex({ r, g, b }: RGBTuple): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function srgbChannelToLinear(c255: number): number {
  const c = c255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgb(lin: number): number {
  const c = Math.max(0, Math.min(1, lin));
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

/**
 * Björn Ottosson's OKLab perceptual colour space conversion (sRGB -> OKLab).
 * Ensures smooth DOM & graphic colour transitions without muddy mid-greys or hue distortion.
 */
export function rgbToOklab(rgb: RGBTuple): OKLabColor {
  const r = srgbChannelToLinear(rgb.r);
  const g = srgbChannelToLinear(rgb.g);
  const b = srgbChannelToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(Math.max(0, l));
  const m_ = Math.cbrt(Math.max(0, m));
  const s_ = Math.cbrt(Math.max(0, s));

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function oklabToRgb(lab: OKLabColor): RGBTuple {
  const l_ = lab.L + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.L - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.L - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: linearChannelToSrgb(r),
    g: linearChannelToSrgb(g),
    b: linearChannelToSrgb(b),
  };
}

export function mixOklabHex(hexA: string, hexB: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  if (k <= 0.0005) return hexA;
  if (k >= 0.9995) return hexB;
  const a = rgbToOklab(hexToRgb(hexA));
  const b = rgbToOklab(hexToRgb(hexB));
  return rgbToHex(
    oklabToRgb({
      L: a.L + (b.L - a.L) * k,
      a: a.a + (b.a - a.a) * k,
      b: a.b + (b.b - a.b) * k,
    }),
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const R = srgbChannelToLinear(r);
  const G = srgbChannelToLinear(g);
  const B = srgbChannelToLinear(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}
