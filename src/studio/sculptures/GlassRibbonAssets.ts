import * as T from 'three';
import { current, echo, sweep, type Knot } from './Sweep';
import { fragmentShader, vertexShader } from './optics';

export interface GlassRibbonMaterialOptions {
  secondary?: boolean;
  /** 0 = opaque Hero pass, 1 = optical-alpha transparent cutout, 2 = solid cutout */
  cutout?: 0 | 1 | 2;
}

/**
 * Canonical optical glass ribbon ShaderMaterial shared between the live Hero sculpture
 * and all derived site-wide studio compositions.
 */
export function createGlassRibbonMaterial(
  options: GlassRibbonMaterialOptions = {},
): T.ShaderMaterial {
  const { secondary = false, cutout = 0 } = options;
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: cutout === 1,
    uniforms: {
      resolution: { value: new T.Vector2() },
      transmission: { value: 0 },
      backdrop: { value: null },
      secondary: { value: +secondary },
      mirrorPass: { value: 0 },
      cutout: { value: cutout },
    },
  });
}

export function createGlassRibbonMesh(
  knots: Knot[],
  segments: number,
  options: GlassRibbonMaterialOptions = {},
): T.Mesh<T.BufferGeometry, T.ShaderMaterial> {
  const mesh = new T.Mesh(sweep(knots, segments), createGlassRibbonMaterial(options));
  mesh.frustumCulled = false;
  return mesh;
}

export interface RibbonPlatePreset {
  id: string;
  width: number;
  height: number;
  fov: number;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  groupPos?: [number, number, number];
  groupRot?: [number, number, number];
  groupScale?: [number, number, number];
  includePrimary: boolean;
  includeEcho: boolean;
  cutoutMode: 1 | 2;
}

/**
 * Canonical studio camera compositions derived directly from the Hero's
 * `current` and `echo` spline ribbons (`Sweep.ts`) and optical shader (`optics.ts`).
 */
export const RIBBON_PLATE_PRESETS: readonly RibbonPlatePreset[] = [
  {
    // About ACT I — Back echo strand (placed behind editorial collage cards)
    id: 'ribbon-about-echo',
    width: 1600,
    height: 920,
    fov: 35,
    cameraPos: [0.35, 1.05, 7.65],
    lookAt: [0.15, 0.36, -0.35],
    groupPos: [0, 0.12, 0],
    groupRot: [0.06, -0.08, -0.055],
    groupScale: [1.02, 1.06, 1],
    includePrimary: false,
    includeEcho: true,
    cutoutMode: 1,
  },
  {
    // About ACT I — Front primary glass ribbon (sweeping across cobalt/paper collage)
    id: 'ribbon-about-primary',
    width: 1600,
    height: 920,
    fov: 35,
    cameraPos: [0.35, 1.05, 7.65],
    lookAt: [0.15, 0.36, -0.35],
    groupPos: [0, 0.12, 0],
    groupRot: [0.06, -0.08, -0.055],
    groupScale: [1.02, 1.06, 1],
    includePrimary: true,
    includeEcho: false,
    cutoutMode: 1,
  },
  {
    // Home ACT II — Full-bleed Panoramic Fluid-to-Paper Horizon Ribbon (8.5:1 unclipped)
    id: 'ribbon-bridge',
    width: 2200,
    height: 260,
    fov: 19,
    cameraPos: [0.05, 0.88, 6.0],
    lookAt: [0.0, 0.28, -0.25],
    groupPos: [0, 0.08, 0],
    groupRot: [0.08, 0.0, -0.015],
    groupScale: [1.65, 0.46, 0.82],
    includePrimary: true,
    includeEcho: true,
    cutoutMode: 1,
  },
  {
    // Home ACT IV->V & About ACT III->IV — Full-bleed Panoramic Glass Crest Seam (8.5:1 unclipped)
    id: 'ribbon-crest-detail',
    width: 2200,
    height: 260,
    fov: 19,
    cameraPos: [0.22, 0.82, 5.85],
    lookAt: [0.16, 0.25, -0.2],
    groupPos: [0, 0.08, 0],
    groupRot: [0.06, 0.08, -0.022],
    groupScale: [1.68, 0.44, 0.82],
    includePrimary: true,
    includeEcho: true,
    cutoutMode: 1,
  },
  {
    // Archive Header — Editorial diagonal arc (replaces flat 5-line SVG .archive-crease)
    id: 'ribbon-archive-arc',
    width: 1280,
    height: 480,
    fov: 30,
    cameraPos: [0.05, 1.05, 5.95],
    lookAt: [0.22, 0.36, -0.2],
    groupPos: [0, 0.14, 0],
    groupRot: [0.1, -0.12, 0.045],
    groupScale: [1.22, 0.88, 1],
    includePrimary: true,
    includeEcho: true,
    cutoutMode: 1,
  },
  {
    // Site Footer — Full-bleed Panoramic Weave (8.8:1 unclipped)
    id: 'ribbon-footer-weave',
    width: 2200,
    height: 250,
    fov: 18.5,
    cameraPos: [-0.08, 0.86, 6.0],
    lookAt: [0.0, 0.26, -0.2],
    groupPos: [0, 0.08, 0],
    groupRot: [-0.05, 0.04, 0.016],
    groupScale: [1.7, 0.44, 0.82],
    includePrimary: true,
    includeEcho: true,
    cutoutMode: 1,
  },
  {
    // Project Detail — Slim Unclipped Panoramic Horizon Sliver (10:1 unclipped)
    id: 'ribbon-detail-sliver',
    width: 2200,
    height: 220,
    fov: 17,
    cameraPos: [0.14, 0.88, 6.2],
    lookAt: [0.06, 0.25, -0.2],
    groupPos: [0, 0.08, 0],
    groupRot: [0.1, -0.06, -0.012],
    groupScale: [1.74, 0.38, 0.78],
    includePrimary: true,
    includeEcho: true,
    cutoutMode: 1,
  },
];

export { current, echo, sweep };
