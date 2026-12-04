import * as THREE from 'three';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

/**
 * Generates a CLOSED SOLID sculpted architectural wave-arch mass with a crisp 10-point chamfered
 * cross-section so studio key & rim lights glide cleanly across broad mineral planes and catch
 * razor-sharp bevel highlights. Both piers descend below y = 0 so the arch emerges seamlessly
 * out of the mirror water plane with a complete planar reflection below.
 */
function createArchitecturalArchGeometry(opts: {
  points: THREE.Vector3[];
  segU: number;
  widthBase: number;
  widthApex: number;
  thickBase: number;
  thickApex: number;
  twistTurns: number;
  twistOffset: number;
}): { archGeo: THREE.BufferGeometry; spineCurve: THREE.CatmullRomCurve3 } {
  const { points, segU, widthBase, widthApex, thickBase, thickApex, twistTurns, twistOffset } = opts;
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);

  // Crisp 8-sided architectural chamfered profile (broad sculpted faces + razor bevel highlights, optimal vertex count)
  const profileBase: [number, number][] = [
    [-0.5, -0.28],
    [-0.36, -0.5],
    [0.36, -0.5],
    [0.5, -0.28],
    [0.5, 0.28],
    [0.36, 0.5],
    [-0.36, 0.5],
    [-0.5, 0.28],
  ];
  const ringPts = profileBase.length;
  const cols = ringPts + 1;

  const frames = curve.computeFrenetFrames(segU, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();
  const rN = new THREE.Vector3();
  const rB = new THREE.Vector3();

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    curve.getPointAt(u, pt);
    nVec.copy(frames.normals[iu]);
    bVec.copy(frames.binormals[iu]);

    const archCenter = Math.sin(u * Math.PI);
    const w = THREE.MathUtils.lerp(widthBase, widthApex, Math.pow(archCenter, 0.82));
    const t = THREE.MathUtils.lerp(thickBase, thickApex, Math.pow(archCenter, 0.88));

    const twist = twistOffset + (u - 0.5) * Math.PI * twistTurns;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);

    rN.copy(nVec).multiplyScalar(ct).addScaledVector(bVec, st);
    rB.copy(bVec).multiplyScalar(ct).addScaledVector(nVec, -st);

    for (let ip = 0; ip <= ringPts; ip++) {
      const [px, py] = profileBase[ip % ringPts];
      positions.push(
        pt.x + rN.x * (px * w) + rB.x * (py * t),
        pt.y + rN.y * (px * w) + rB.y * (py * t),
        pt.z + rN.z * (px * w) + rB.z * (py * t),
      );
      uvs.push(u, ip / ringPts);
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let ip = 0; ip < ringPts; ip++) {
      const a = iu * cols + ip;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const archGeo = new THREE.BufferGeometry();
  archGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  archGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  archGeo.setIndex(indices);
  archGeo.computeVertexNormals();

  return { archGeo, spineCurve: curve };
}

/**
 * Generates a sculpted bi-convex lenticular optical lens with a subtle equatorial chamfer.
 */
function createLenticularCrystalGeometry(radius: number, thickness: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 30;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI;
    const r = Math.sin(t) * radius;
    const y = -Math.cos(t) * thickness * 0.5;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 52);
  geo.rotateX(Math.PI * 0.42);
  geo.computeVertexNormals();
  return geo;
}

/* ============================================================================
   SHADER 1 — LAYERED OPTICAL DICHROIC GLASS VEIL (Shared Across All Chapters)
   Adapts color dispersion, internal phase contours, and motion amplitude smoothly
   from Hero Luminous Pastel -> Arcade Chromatic Pulse -> Asterism Quiet Porcelain.
   ============================================================================ */
const VEIL_VERT = `
uniform float u_time;
uniform float u_pulse;
uniform float u_pulseAge;
uniform float u_arcade;
uniform float u_asterism;
uniform vec2 u_pointer;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vPulseWave;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Traveling harmonic resonance ripple across the tensioned glass membrane on click
  float waveFront = sin(uv.x * 16.0 - u_pulseAge * 8.0);
  float env = exp(-pow((abs(uv.x - 0.5) * 2.0 - u_pulseAge * 0.68) * 2.5, 2.0)) * u_pulse;

  // Chapter-modulated ambient breath: lively in Arcade, serene in Asterism
  float speed = mix(mix(0.75, 1.35, u_arcade), 0.42, u_asterism);
  float amp = mix(mix(0.02, 0.036, u_arcade), 0.01, u_asterism);
  float breathe = sin(uv.x * 9.42 + u_time * speed) * amp * sin(uv.x * 3.14159);

  // Unified pointer-field tension across the glass surface
  float ptrBend = (u_pointer.x * sin(uv.x * 6.283) + u_pointer.y * 0.4) * 0.024 * sin(uv.x * 3.14159);

  pos += normal * (waveFront * env * 0.075 + breathe + ptrBend);
  vPulseWave = env;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const VEIL_FRAG = `
precision highp float;

uniform float u_time;
uniform float u_arcade;
uniform float u_asterism;
uniform float u_clipY;
uniform vec3 u_sunDir;
uniform vec3 u_arcadeAccent;
uniform vec2 u_pointer;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vPulseWave;

vec3 srgbToLin(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

void main() {
  if (vWorldPos.y < u_clipY) discard;

  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(abs(dot(N, V)), 0.001, 1.0);

  // Optical glass Fresnel: crystal-clear center, luminous dichroic chamfered rims
  float fresnel = pow(1.0 - NdotV, 2.15);

  float phase = (1.0 - NdotV) * 4.5 + vUv.x * 3.6 + u_pointer.x * 0.9 + u_time * mix(0.2, 0.45, u_arcade);

  // 1. HERO palette (Warm Rose, Sky Reflection, Lavender Mist, Sea Glass)
  vec3 hA = srgbToLin(vec3(0.97, 0.68, 0.67));
  vec3 hB = srgbToLin(vec3(0.48, 0.80, 0.98));
  vec3 hC = srgbToLin(vec3(0.79, 0.66, 0.97));
  vec3 hD = srgbToLin(vec3(0.54, 0.88, 0.84));
  vec3 heroIrid = mix(mix(hB, hA, 0.5 + 0.5 * sin(phase)), mix(hC, hD, 0.5 + 0.5 * cos(phase * 0.85 + 1.2)), 0.45);

  // 2. ARCADE palette (Chromatic Pulse: Cobalt, Vibrant Pink, Electric Mint, Sun Yellow)
  vec3 aA = srgbToLin(vec3(1.0, 0.42, 0.72));
  vec3 aB = srgbToLin(vec3(0.32, 0.95, 0.78));
  vec3 aC = srgbToLin(vec3(1.0, 0.82, 0.25));
  vec3 arcIrid = mix(mix(aA, aB, 0.5 + 0.5 * sin(phase * 1.25)), mix(aC, u_arcadeAccent, 0.5), 0.45 + 0.35 * cos(phase));

  // 3. ASTERISM palette (Quiet Porcelain Daylight: Sea Glass, Soft Sky, Warm Ivory)
  vec3 sA = srgbToLin(vec3(0.68, 0.87, 0.86));
  vec3 sB = srgbToLin(vec3(0.64, 0.82, 0.95));
  vec3 sC = srgbToLin(vec3(0.96, 0.93, 0.88));
  vec3 astIrid = mix(mix(sA, sB, 0.5 + 0.5 * sin(phase * 0.75)), sC, 0.32);

  vec3 irid = mix(mix(heroIrid, arcIrid, u_arcade), astIrid, u_asterism);

  // Subtle internal harmonic phase contour etched into the optical membrane
  float contourFreq = mix(mix(12.0, 16.0, u_arcade), 9.0, u_asterism);
  float contour = smoothstep(0.94, 0.995, abs(sin((vUv.x * contourFreq - u_time * 0.16) * 3.14159)));

  vec3 L = normalize(u_sunDir);
  vec3 H = normalize(L + V);
  float spec = pow(max(0.0, dot(N, H)), 96.0) * 1.4 + pow(max(0.0, dot(N, H)), 22.0) * 0.2;

  vec3 rimDark = mix(
    srgbToLin(vec3(0.14, 0.30, 0.54)),
    srgbToLin(vec3(0.10, 0.14, 0.38)),
    u_arcade
  );

  vec3 col = mix(irid * 0.9, mix(irid, vec3(1.0, 0.97, 0.94), 0.34), fresnel);
  col = mix(col, rimDark, pow(1.0 - NdotV, 4.4) * 0.42);
  col += vec3(1.0, 0.96, 0.92) * (spec + contour * 0.10 + vPulseWave * 0.28);

  float baseAlpha = mix(mix(0.32, 0.38, u_arcade), 0.24, u_asterism);
  float alpha = clamp(baseAlpha + fresnel * 0.56 + spec * 0.22 + vPulseWave * 0.16, 0.0, 0.92);

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ============================================================================
   SHADER 2 — TENSIONED OPTICAL EXHIBITION GLASS PLATE
   Replaces literal monitors/arcade cabinets with a frameless architectural glass
   plane suspended inside SONA's shared arches. Features GPU curved phase-wavefront
   image transitions & subtle glass edge bevel reflection while keeping official
   screenshots tack-sharp and color-accurate!
   ============================================================================ */
const PLATE_VERT = `
varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalW;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const PLATE_FRAG = `
precision highp float;

uniform sampler2D u_texCurrent;
uniform sampler2D u_texPrev;
uniform float u_wipe;       // 0..1 curved phase-wavefront transition progress
uniform float u_opacity;    // 0..1 chapter exhibition presence
uniform float u_clipY;
uniform float u_isDark;     // 1 = Arcade chromatic aura, 0 = Asterism porcelain aura
uniform vec3 u_accent;      // sRGB-ish linear accent for the optical transition wavefront edge
uniform vec2 u_pointer;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec3 vNormalW;

void main() {
  if (vWorldPos.y < u_clipY) discard;

  // Curved SONA phase-wavefront transition mask from u_texPrev -> u_texCurrent
  float waveFront = vUv.x * 0.78 + vUv.y * 0.22 + sin(vUv.y * 5.2 + vUv.x * 2.4) * 0.055;
  float edgePos = mix(-0.15, 1.25, u_wipe);
  float mask = 1.0 - smoothstep(edgePos - 0.075, edgePos + 0.075, waveFront);
  float causticBand = exp(-pow((waveFront - edgePos) * 16.0, 2.0)) * sin(u_wipe * 3.14159);

  // Subtle refractive UV shift ONLY right along the traveling optical wavefront edge
  vec2 refractUv = clamp(vUv + vec2(causticBand * 0.018, -causticBand * 0.01), vec2(0.001), vec2(0.999));
  vec3 cPrev = texture2D(u_texPrev, refractUv).rgb;
  vec3 cCurr = texture2D(u_texCurrent, refractUv).rgb;
  vec3 col = mix(cPrev, cCurr, mask);

  // Ultra-subtle outer architectural glass bevel glint (preserves 100% screenshot clarity in center!)
  float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float rimSheen = 1.0 - smoothstep(0.0, 0.035, edgeDist);
  float diagSweep = exp(-pow(((vUv.x - vUv.y * 0.65) - (0.45 + u_pointer.x * 0.22)) * 5.5, 2.0));

  vec3 glassRimCol = mix(vec3(0.88, 0.95, 0.98), u_accent * 0.7 + vec3(0.35), u_isDark);
  col += glassRimCol * (causticBand * 0.42 + rimSheen * 0.20 + diagSweep * 0.032);

  // Keep screenshot colors crisp and accurate (no washout, slight crispness in reflection pass)
  gl_FragColor = vec4(col, u_opacity);
}
`;

export interface MonumentUpdateState {
  dt: number;
  elapsed: number;
  pointer: PointerDynamics;
  heroExit: number;
  interludeFocus: number;
  arcadeFocus: number;
  asterismFocus: number;
  arcadeMood: number;
  asterismMood: number;
  waterPlaneY: number;
  isPortrait: boolean;
  isTabletLand: boolean;
  reducedMotion: boolean;
}

const ARCADE_ACCENTS = [0xff6aad, 0x56f0c4, 0xffd23f];

/**
 * SONA'S SINGLE UNIFIED SCULPTURAL SYSTEM — THE RESONANT MONUMENT.
 *
 * Completely eliminates separate literal 3D product props (no arcade cabinet, joystick, buttons,
 * monitor, paper stacks, or drafting tools). Instead, ONE continuous monumental architectural
 * sculpture stands in the mirror water across every scroll movement and transforms organically:
 *
 * - HERO: Monumental ceramic-stone & dichroic glass cathedral arches framing an open sky aperture
 *   and suspended optical crystal core, mirrored cleanly in shallow pastel water.
 * - SEOJUN ARCADE: The same arches glide right, tighten into energetic diagonal chromatic tension,
 *   shift into deep cobalt stoneware + vibrant pink/mint/yellow glass refraction, and suspend the
 *   frameless Optical Exhibition Plate displaying official game captures.
 * - ASTERISM WRITE (Creator: 안성주): The same arches glide left, unwind into serene porcelain-daylight
 *   equilibrium with wide architectural rhythm, and frame official Asterism Write captures cleanly.
 */
export class ResonantMonument {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;

  private readonly materials: MaterialLibrary;
  private readonly textureLoader: THREE.TextureLoader;
  private readonly textures = new Map<string, THREE.Texture>();

  private readonly rig = new THREE.Group();
  private readonly primaryArchGroup = new THREE.Group();
  private readonly counterArchGroup = new THREE.Group();
  private readonly primaryVeilGroup = new THREE.Group();
  private readonly secondaryVeilGroup = new THREE.Group();
  private readonly coreGroup = new THREE.Group();
  private readonly outerRingMesh: THREE.Mesh;
  private readonly innerRingMesh: THREE.Mesh;
  private readonly crystalLensMesh: THREE.Mesh;
  private readonly horizonFinGroup = new THREE.Group();

  // Shared frameless tensioned optical exhibition plate (unfolds smoothly inside Arcade & Asterism!)
  private readonly plateGroup = new THREE.Group();
  private readonly plateMat: THREE.ShaderMaterial;
  private readonly railLeftMesh: THREE.Mesh;
  private readonly railRightMesh: THREE.Mesh;

  private readonly veilMat: THREE.ShaderMaterial;

  // Distinct layered physical masses across the unified sculptural system
  private readonly stoneSpring = new SpringValue(0, { stiffness: 44, damping: 12, mass: 2.2 });
  private readonly veilSpring = new SpringValue(0, { stiffness: 102, damping: 13, mass: 0.9 });
  private readonly coreSpring = new SpringValue(0, { stiffness: 175, damping: 14, mass: 0.48 });

  // Dynamic material palette colors (one brand system, three atmospheric chapters)
  private readonly colHeroStone = new THREE.Color('#EBE2DC');
  private readonly colArcadeStone = new THREE.Color('#28336D');
  private readonly colAsterismStone = new THREE.Color('#F3ECE2');

  private readonly colHeroCounter = new THREE.Color('#D5DFEC');
  private readonly colArcadeCounter = new THREE.Color('#392869');
  private readonly colAsterismCounter = new THREE.Color('#DFECEB');

  private readonly colHeroRing = new THREE.Color('#1E3F6B');
  private readonly colArcadeRing = new THREE.Color('#5A46A8');
  private readonly colAsterismRing = new THREE.Color('#274B79');

  private readonly colHeroSheen = new THREE.Color('#F6C9BE');
  private readonly colAsterismSheen = new THREE.Color('#B9DFD8');

  public readonly activeArcadeAccent = new THREE.Color(ARCADE_ACCENTS[0]);
  private readonly targetArcadeAccent = new THREE.Color(ARCADE_ACCENTS[0]);

  // Exhibition optical plate texture state
  private arcadeTexSrc = '/assets/projects/seojun-arcade/portal.webp';
  private asterismTexSrc = '/assets/projects/asterism-write/editor.webp';
  private activeExhibitionMode: 'none' | 'arcade' | 'asterism' = 'none';
  private currentPlateSrc = '';
  private wipeProgress = 1;

  private pulseStrength = 0;
  private pulseAge = 0;

  // Cached world positions of arch piers for aligned water shoreline AO + splashes
  private readonly pierAWorld = new THREE.Vector3(-1.4, -1.35, -1.2);
  private readonly pierBWorld = new THREE.Vector3(1.4, -1.35, -1.2);

  constructor(materials: MaterialLibrary, textureLoader: THREE.TextureLoader) {
    this.materials = materials;
    this.textureLoader = textureLoader;
    this.group.name = 'ResonantMonument';
    this.group.add(this.rig);

    // 1. Primary Monumental Ceramic-Stone Wave Arch + Inset Brushed-Titanium Spine
    const primaryArch = createArchitecturalArchGeometry({
      points: [
        new THREE.Vector3(-1.92, -0.62, 0.28),
        new THREE.Vector3(-1.58, 1.32, 0.16),
        new THREE.Vector3(-0.34, 2.72, -0.24),
        new THREE.Vector3(1.16, 1.94, -0.34),
        new THREE.Vector3(1.82, -0.62, -0.06),
      ],
      segU: 56,
      widthBase: 0.68,
      widthApex: 0.36,
      thickBase: 0.28,
      thickApex: 0.12,
      twistTurns: 0.72,
      twistOffset: 0.2,
    });
    const primaryMesh = new THREE.Mesh(primaryArch.archGeo, materials.sculpturalCeramicPrimary);
    this.primaryArchGroup.add(primaryMesh);

    const primarySpine = new THREE.Mesh(
      new THREE.TubeGeometry(primaryArch.spineCurve, 48, 0.032, 7, false),
      materials.brushedTitaniumSpine,
    );
    primarySpine.position.set(0, 0.12, 0.09);
    this.primaryArchGroup.add(primarySpine);
    this.rig.add(this.primaryArchGroup);

    // 2. Secondary Counter-Sweeping Mineral Stone Arch (architectural depth & shadow framing)
    const counterArch = createArchitecturalArchGeometry({
      points: [
        new THREE.Vector3(-1.38, -0.62, -0.92),
        new THREE.Vector3(-0.74, 1.48, -0.66),
        new THREE.Vector3(0.54, 2.26, -0.18),
        new THREE.Vector3(1.56, 1.18, 0.38),
        new THREE.Vector3(1.64, -0.62, 0.56),
      ],
      segU: 48,
      widthBase: 0.52,
      widthApex: 0.26,
      thickBase: 0.22,
      thickApex: 0.095,
      twistTurns: -0.68,
      twistOffset: -0.25,
    });
    const counterMesh = new THREE.Mesh(counterArch.archGeo, materials.sculpturalCeramicCounter);
    this.counterArchGroup.add(counterMesh);
    this.rig.add(this.counterArchGroup);

    // 3. Tensioned Dichroic Optical Glass Veils (Shared Custom Refraction Shader)
    this.veilMat = new THREE.ShaderMaterial({
      vertexShader: VEIL_VERT,
      fragmentShader: VEIL_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        u_time: { value: 0 },
        u_pulse: { value: 0 },
        u_pulseAge: { value: 0 },
        u_arcade: { value: 0 },
        u_asterism: { value: 0 },
        u_clipY: { value: -999.0 },
        u_sunDir: { value: new THREE.Vector3(0.36, 0.52, -0.78).normalize() },
        u_arcadeAccent: { value: new THREE.Color(ARCADE_ACCENTS[0]) },
        u_pointer: { value: new THREE.Vector2(0, 0) },
      },
    });

    const mainVeil = createArchitecturalArchGeometry({
      points: [
        new THREE.Vector3(-1.26, -0.58, -0.64),
        new THREE.Vector3(-0.46, 1.66, -0.22),
        new THREE.Vector3(0.56, 2.22, 0.34),
        new THREE.Vector3(1.42, 1.14, 0.62),
        new THREE.Vector3(1.48, -0.58, 0.68),
      ],
      segU: 48,
      widthBase: 0.72,
      widthApex: 0.48,
      thickBase: 0.052,
      thickApex: 0.028,
      twistTurns: -0.88,
      twistOffset: 0.48,
    });
    const mainVeilMesh = new THREE.Mesh(mainVeil.archGeo, this.veilMat);
    mainVeilMesh.renderOrder = 2;
    this.primaryVeilGroup.add(mainVeilMesh);
    this.rig.add(this.primaryVeilGroup);

    const subVeil = createArchitecturalArchGeometry({
      points: [
        new THREE.Vector3(-1.82, -0.58, -0.32),
        new THREE.Vector3(-1.26, 1.05, -0.44),
        new THREE.Vector3(-0.22, 1.56, -0.48),
        new THREE.Vector3(0.84, 0.62, -0.36),
        new THREE.Vector3(1.18, -0.58, -0.28),
      ],
      segU: 36,
      widthBase: 0.34,
      widthApex: 0.22,
      thickBase: 0.032,
      thickApex: 0.02,
      twistTurns: 0.52,
      twistOffset: -0.32,
    });
    const subVeilMesh = new THREE.Mesh(subVeil.archGeo, this.veilMat);
    subVeilMesh.renderOrder = 2;
    this.secondaryVeilGroup.add(subVeilMesh);
    this.rig.add(this.secondaryVeilGroup);

    // 4. Sculptural Waterline Horizon Fin (grounds silhouette broadly across mirror water)
    const finArch = createArchitecturalArchGeometry({
      points: [
        new THREE.Vector3(-2.52, -0.52, 0.46),
        new THREE.Vector3(-1.98, 0.52, 0.62),
        new THREE.Vector3(-1.06, 0.68, 0.72),
        new THREE.Vector3(-0.36, -0.52, 0.64),
      ],
      segU: 32,
      widthBase: 0.34,
      widthApex: 0.2,
      thickBase: 0.14,
      thickApex: 0.06,
      twistTurns: 0.42,
      twistOffset: -0.22,
    });
    const finMesh = new THREE.Mesh(finArch.archGeo, materials.deepOceanMetalRing);
    this.horizonFinGroup.add(finMesh);
    this.rig.add(this.horizonFinGroup);

    // 5. Harmonic Phase Rings & Optical Crystal Core (Hero Birthplace Focal Assembly)
    this.coreGroup.position.set(0.02, 1.12, 0.08);

    this.outerRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.82, 0.032, 14, 64, Math.PI * 1.52),
      materials.deepOceanMetalRing,
    );
    this.outerRingMesh.rotation.set(0.54, -0.32, -0.45);
    this.coreGroup.add(this.outerRingMesh);

    this.innerRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.015, 10, 52, Math.PI * 1.28),
      materials.brushedTitaniumSpine,
    );
    this.innerRingMesh.rotation.set(-0.44, 0.68, 1.15);
    this.coreGroup.add(this.innerRingMesh);

    this.crystalLensMesh = new THREE.Mesh(
      createLenticularCrystalGeometry(0.39, 0.25),
      materials.opticalCrystalLens,
    );
    this.coreGroup.add(this.crystalLensMesh);
    this.rig.add(this.coreGroup);

    // 6. Shared Tensioned Optical Exhibition Glass Plate (ZERO monitor bezel or literal props!)
    const initialArcadeTex = this.loadTexture(this.arcadeTexSrc);
    this.loadTexture(this.asterismTexSrc); // preload smoothly
    this.currentPlateSrc = this.arcadeTexSrc;

    this.plateMat = new THREE.ShaderMaterial({
      vertexShader: PLATE_VERT,
      fragmentShader: PLATE_FRAG,
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
      uniforms: {
        u_texCurrent: { value: initialArcadeTex },
        u_texPrev: { value: initialArcadeTex },
        u_wipe: { value: 1.0 },
        u_opacity: { value: 0.0 },
        u_clipY: { value: -999.0 },
        u_isDark: { value: 1.0 },
        u_accent: { value: new THREE.Color(ARCADE_ACCENTS[0]) },
        u_pointer: { value: new THREE.Vector2(0, 0) },
      },
    });

    const plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.84, 1.82), this.plateMat);
    plateMesh.renderOrder = 3;
    this.plateGroup.add(plateMesh);

    // Subtle dark architectural backing glass plate so reflections & depth read cleanly from oblique angles
    const backGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(2.88, 1.86),
      materials.deepOceanMetalRing,
    );
    backGlass.position.z = -0.022;
    this.plateGroup.add(backGlass);

    // Two wafer-thin chamfered brushed-titanium tension spines + razor top/bottom hairlines (monument hardware!)
    const railGeo = new THREE.BoxGeometry(0.036, 1.88, 0.052);
    this.railLeftMesh = new THREE.Mesh(railGeo, materials.brushedTitaniumSpine);
    this.railLeftMesh.position.set(-1.44, 0, -0.005);
    this.railRightMesh = new THREE.Mesh(railGeo, materials.brushedTitaniumSpine);
    this.railRightMesh.position.set(1.44, 0, -0.005);

    const barGeo = new THREE.BoxGeometry(2.91, 0.022, 0.044);
    const topBar = new THREE.Mesh(barGeo, materials.deepOceanMetalRing);
    topBar.position.set(0, 0.925, -0.005);
    const botBar = new THREE.Mesh(barGeo, materials.deepOceanMetalRing);
    botBar.position.set(0, -0.925, -0.005);
    this.plateGroup.add(this.railLeftMesh, this.railRightMesh, topBar, botBar);

    this.plateGroup.position.set(0.0, 1.24, 0.82);
    this.plateGroup.visible = false;
    this.rig.add(this.plateGroup);

    // Unified raycast volume for holistic sculptural click resonance
    this.hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.45, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.position.set(0, 1.25, 0);
    this.group.add(this.hitMesh);
  }

  private loadTexture(src: string): THREE.Texture {
    const cached = this.textures.get(src);
    if (cached) return cached;
    const tex = this.textureLoader.load(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.textures.set(src, tex);
    return tex;
  }

  private transitionPlateTexture(src: string, instant = false): void {
    if (src === this.currentPlateSrc && !instant) return;
    const nextTex = this.loadTexture(src);
    if (instant) {
      this.plateMat.uniforms.u_texPrev.value = nextTex;
      this.plateMat.uniforms.u_texCurrent.value = nextTex;
      this.currentPlateSrc = src;
      this.wipeProgress = 1;
      return;
    }
    const prevTex = this.loadTexture(this.currentPlateSrc || src);
    this.plateMat.uniforms.u_texPrev.value = prevTex;
    this.plateMat.uniforms.u_texCurrent.value = nextTex;
    this.currentPlateSrc = src;
    this.wipeProgress = 0;
  }

  public setArcadeScreen(src: string, idx: number): void {
    this.arcadeTexSrc = src;
    this.targetArcadeAccent.setHex(ARCADE_ACCENTS[idx % ARCADE_ACCENTS.length] ?? ARCADE_ACCENTS[0]);
    if (this.activeExhibitionMode === 'arcade') {
      this.transitionPlateTexture(src);
    }
    this.triggerResonancePulse(0.92);
  }

  public setAsterismScreen(src: string): void {
    this.asterismTexSrc = src;
    if (this.activeExhibitionMode === 'asterism') {
      this.transitionPlateTexture(src);
    }
    this.triggerResonancePulse(0.55);
  }

  public setClipPlaneY(y: number): void {
    this.veilMat.uniforms.u_clipY.value = y;
    this.plateMat.uniforms.u_clipY.value = y;
  }

  public triggerResonancePulse(strength = 1.0): void {
    this.pulseStrength = Math.min(1.4, strength);
    this.pulseAge = 0;
    this.stoneSpring.impulse(0.95 * strength);
    this.veilSpring.impulse(-3.1 * strength);
    this.coreSpring.impulse(4.8 * strength);
  }

  public getShorelineContacts(): [[number, number], [number, number]] {
    return [
      [this.pierAWorld.x, this.pierAWorld.z],
      [this.pierBWorld.x, this.pierBWorld.z],
    ];
  }

  public update(state: MonumentUpdateState): void {
    const {
      dt,
      elapsed,
      pointer,
      heroExit,
      interludeFocus,
      arcadeFocus,
      asterismFocus,
      arcadeMood,
      asterismMood,
      waterPlaneY,
      isPortrait,
      isTabletLand,
      reducedMotion,
    } = state;

    this.pulseStrength *= Math.exp(-dt * 1.45);
    this.pulseAge += dt;
    this.activeArcadeAccent.lerp(this.targetArcadeAccent, Math.min(1, dt * 6.0));

    // Snappy GPU curved wavefront wipe on intra-project screenshot switches (~220ms)
    if (this.wipeProgress < 1) {
      this.wipeProgress = reducedMotion ? 1 : Math.min(1, this.wipeProgress + dt * 4.6);
    }

    const stoneRecoil = reducedMotion ? 0 : this.stoneSpring.step(dt);
    const veilRecoil = reducedMotion ? 0 : this.veilSpring.step(dt);
    const coreRecoil = reducedMotion ? 0 : this.coreSpring.step(dt);

    // -------------------------------------------------------------------------
    // 1. CONTINUOUS SPATIAL CHOREOGRAPHY (One Monument Gliding Across Chapters)
    // -------------------------------------------------------------------------
    const heroX = isPortrait ? 0.0 : isTabletLand ? 0.72 : 0.92;
    const arcadeX = isPortrait ? 0.0 : isTabletLand ? 1.44 : 1.56;
    const asterismX = isPortrait ? 0.0 : isTabletLand ? -1.46 : -1.52;

    // Smooth horizontal translation: Hero (right-center) -> Bridge (center) -> Arcade (right) -> Asterism (left)
    let targetX = THREE.MathUtils.lerp(heroX, 0.0, interludeFocus * 0.75);
    targetX = THREE.MathUtils.lerp(targetX, arcadeX, arcadeMood);
    targetX = THREE.MathUtils.lerp(targetX, asterismX, asterismMood);

    const baseScaleHero = isPortrait ? 0.66 : isTabletLand ? 0.84 : 0.96;
    const baseScaleExh = isPortrait ? 0.64 : isTabletLand ? 0.8 : 0.94;
    const exhWeight = Math.max(arcadeFocus, asterismFocus);
    const targetScale = THREE.MathUtils.lerp(baseScaleHero, baseScaleExh, exhWeight);

    // Root monument piers firmly inside waterPlaneY (-1.35) across EVERY device & chapter!
    // Portrait framing is handled cinematically by camera pitch so piers never float out of the water.
    this.group.position.set(targetX, waterPlaneY, -1.35 - interludeFocus * 0.35);
    this.group.scale.setScalar(targetScale);

    // Monument yaw adapts cleanly to face each chapter's editorial stage
    const baseYawHero = -0.16;
    const baseYawArcade = isPortrait ? -0.1 : -0.34;
    const baseYawAsterism = isPortrait ? 0.08 : 0.3;
    const targetYaw = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(baseYawHero, baseYawArcade, arcadeMood),
      baseYawAsterism,
      asterismMood,
    );

    const ptrAmp = isPortrait ? 0.1 : 0.24;
    this.rig.rotation.set(
      0.03 + pointer.heavyY.value * (ptrAmp * 0.45),
      targetYaw + pointer.heavyX.value * ptrAmp + interludeFocus * 0.28,
      -pointer.heavyX.value * 0.025,
    );

    // -------------------------------------------------------------------------
    // 2. CHAPTER-SPECIFIC SCULPTURAL TRANSFORMATION (Curvature, Tension, Tempo)
    // -------------------------------------------------------------------------
    // Hero = Iconic unified cathedral arch; Arcade = Dynamic kinetic V-tension; Asterism = Wide serene horizontal poise
    const kineticPulse = reducedMotion
      ? 0
      : Math.sin(elapsed * (1.2 + arcadeMood * 1.35)) * (0.025 + arcadeMood * 0.055) * (1 - asterismMood * 0.7);

    // Primary Ceramic-Stone Arch opens wider during exhibitions to frame the optical exhibition plate
    const primarySpread = 1 + exhWeight * 0.14 + asterismMood * 0.08;
    this.primaryArchGroup.scale.set(primarySpread, 1 + arcadeMood * 0.05 - asterismMood * 0.04, 1);
    this.primaryArchGroup.rotation.set(
      arcadeMood * 0.12 - asterismMood * 0.05,
      stoneRecoil * 0.12 + arcadeMood * 0.24 - asterismMood * 0.18 + pointer.heavyX.value * 0.05,
      stoneRecoil * 0.04 - arcadeMood * 0.10 + asterismMood * 0.06,
    );
    this.primaryArchGroup.position.set(
      -exhWeight * 0.14,
      0,
      -exhWeight * 0.34,
    );

    // Counter Mineral Arch shifts asymmetrically: tight kinetic angle in Arcade, calm parallel symmetry in Asterism
    this.counterArchGroup.scale.set(1 + exhWeight * 0.18, 1 + arcadeMood * 0.08, 1);
    this.counterArchGroup.rotation.set(
      -arcadeMood * 0.1 + asterismMood * 0.04,
      -stoneRecoil * 0.09 - arcadeMood * 0.32 + asterismMood * 0.22 - pointer.heavyX.value * 0.04,
      arcadeMood * 0.11 - asterismMood * 0.05,
    );
    this.counterArchGroup.position.set(
      exhWeight * 0.16,
      0,
      -exhWeight * 0.42,
    );

    // Tensioned Optical Glass Veils: higher dynamic swing in Arcade, soft stillness in Asterism
    this.primaryVeilGroup.rotation.set(
      pointer.midY.value * 0.06 + arcadeMood * 0.14,
      veilRecoil * 0.16 - pointer.midX.value * 0.09 + kineticPulse + arcadeMood * 0.3 - asterismMood * 0.16,
      arcadeMood * 0.08 - asterismMood * 0.05,
    );
    this.primaryVeilGroup.position.z = -exhWeight * 0.48;

    this.secondaryVeilGroup.rotation.set(
      -pointer.midY.value * 0.05,
      -veilRecoil * 0.12 - kineticPulse * 1.2 + interludeFocus * 0.35 - asterismMood * 0.2,
      0,
    );
    this.secondaryVeilGroup.position.set(
      0,
      -exhWeight * 0.22,
      -exhWeight * 0.3,
    );

    // Waterline Horizon Fin widens gracefully outward & back during exhibitions (ZERO plate overlap!)
    const finSideShift = arcadeMood > asterismMood ? 0.48 * exhWeight : -0.42 * exhWeight;
    this.horizonFinGroup.position.set(
      finSideShift + asterismMood * 0.16,
      -exhWeight * 0.42 + (reducedMotion ? 0 : Math.sin(elapsed * 0.85 + 1.1) * 0.026 * (1 - asterismMood * 0.5)),
      -exhWeight * 0.82,
    );
    this.horizonFinGroup.scale.setScalar(1 - exhWeight * 0.22);
    this.horizonFinGroup.rotation.y = arcadeMood * 0.18 - asterismMood * 0.18;

    // -------------------------------------------------------------------------
    // 3. HARMONIC PHASE RINGS & CRYSTAL CORE TRANSFORMATION
    // -------------------------------------------------------------------------
    // In Hero: dead-center focal emblem rotating freely in 3D.
    // During Exhibitions: rings flatten smoothly into an XY architectural halo BEHIND plateGroup
    // (rotation.y -> 0, kinetic roll around Z only) so rings NEVER slice through the screenshot!
    const coreDrift = reducedMotion ? 0 : Math.sin(elapsed * (1.1 + arcadeMood * 0.8)) * 0.045;
    const ringSpin = reducedMotion ? 0 : elapsed * (0.28 + arcadeMood * 0.55 - asterismMood * 0.16);
    const heroOnlyWeight = Math.max(0, 1 - exhWeight * 1.4);

    this.coreGroup.position.set(
      0.02,
      THREE.MathUtils.lerp(1.12, 1.36, exhWeight) + coreDrift + coreRecoil * 0.045,
      THREE.MathUtils.lerp(0.08, -0.42, exhWeight),
    );
    const ringExpand = 1 + exhWeight * 0.78 + interludeFocus * 0.2;
    this.outerRingMesh.scale.setScalar(ringExpand);
    this.outerRingMesh.rotation.set(
      THREE.MathUtils.lerp(0.54, 0.04, exhWeight) + pointer.lightY.value * 0.12 * heroOnlyWeight,
      (-0.32 + ringSpin + pointer.lightX.value * 0.28 + coreRecoil * 0.35) * heroOnlyWeight,
      -0.45 + ringSpin * 0.72 * exhWeight + coreRecoil * 0.28 * exhWeight,
    );

    this.innerRingMesh.scale.setScalar(1 + exhWeight * 0.58);
    this.innerRingMesh.rotation.set(
      THREE.MathUtils.lerp(-0.44, -0.03, exhWeight),
      (0.68 - ringSpin * 1.2 - pointer.lightX.value * 0.22) * heroOnlyWeight,
      1.15 - ringSpin * 0.9 * exhWeight,
    );

    // Crystal lens sits majestically in Hero, elevates softly as a luminous crown above the exhibition plate
    this.crystalLensMesh.position.set(0, exhWeight * 1.18, exhWeight * 0.32);
    this.crystalLensMesh.scale.setScalar(
      Math.max(0.001, (1 - exhWeight * 0.44) * (1 + this.pulseStrength * 0.09)),
    );
    this.crystalLensMesh.rotation.y = ringSpin * 0.8 + pointer.lightX.value * 0.35;

    // -------------------------------------------------------------------------
    // 4. SHARED TENSIONED OPTICAL EXHIBITION PLATE (Arcade & Asterism)
    // -------------------------------------------------------------------------
    const desiredMode: 'none' | 'arcade' | 'asterism' =
      asterismFocus > 0.14 && asterismFocus >= arcadeFocus
        ? 'asterism'
        : arcadeFocus > 0.14
          ? 'arcade'
          : 'none';

    if (desiredMode !== this.activeExhibitionMode) {
      this.activeExhibitionMode = desiredMode;
      if (desiredMode === 'arcade') {
        // Instant clean swap across different projects (zero cross-project bleed!)
        this.transitionPlateTexture(this.arcadeTexSrc, true);
      } else if (desiredMode === 'asterism') {
        this.transitionPlateTexture(this.asterismTexSrc, true);
      }
    }

    const platePresence = THREE.MathUtils.smoothstep(exhWeight, 0.12, 0.54);
    this.plateGroup.visible = platePresence > 0.02 && heroExit > 0.25;
    if (this.plateGroup.visible) {
      const unfoldScale = 0.86 + platePresence * 0.14;
      this.plateGroup.scale.set(unfoldScale, unfoldScale, 1);
      // Positioned cleanly in front of all arches, glass veils, and orbital phase rings (z = +0.84)
      this.plateGroup.position.set(
        0,
        1.28 + (1 - platePresence) * -0.4 + (reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.02),
        0.84 + (1 - platePresence) * -0.35,
      );
      this.plateGroup.rotation.set(
        -0.02 + pointer.midY.value * 0.05,
        pointer.midX.value * 0.08 + (1 - platePresence) * 0.25,
        0,
      );
      this.plateMat.uniforms.u_opacity.value = platePresence;
      this.plateMat.uniforms.u_wipe.value = this.wipeProgress;
      this.plateMat.uniforms.u_isDark.value = arcadeMood * (1 - asterismMood);
      (this.plateMat.uniforms.u_accent.value as THREE.Color).copy(this.activeArcadeAccent);
      (this.plateMat.uniforms.u_pointer.value as THREE.Vector2).set(
        pointer.midX.value,
        pointer.midY.value,
      );

      // Hide titanium rails softly when plate is folded
      this.railLeftMesh.visible = platePresence > 0.18;
      this.railRightMesh.visible = platePresence > 0.18;
    }

    // -------------------------------------------------------------------------
    // 5. UNIFIED CHROMATIC MATERIAL ADAPTATION (One Palette, Three Atmospheres)
    // -------------------------------------------------------------------------
    this.materials.sculpturalCeramicPrimary.color
      .copy(this.colHeroStone)
      .lerp(this.colArcadeStone, arcadeMood)
      .lerp(this.colAsterismStone, asterismMood);

    this.materials.sculpturalCeramicPrimary.sheenColor
      .copy(this.colHeroSheen)
      .lerp(this.activeArcadeAccent, arcadeMood * 0.8)
      .lerp(this.colAsterismSheen, asterismMood);

    this.materials.sculpturalCeramicCounter.color
      .copy(this.colHeroCounter)
      .lerp(this.colArcadeCounter, arcadeMood)
      .lerp(this.colAsterismCounter, asterismMood);

    this.materials.deepOceanMetalRing.color
      .copy(this.colHeroRing)
      .lerp(this.colArcadeRing, arcadeMood)
      .lerp(this.colAsterismRing, asterismMood);

    // Update Dichroic Optical Glass Veil Shader Uniforms
    this.veilMat.uniforms.u_time.value = reducedMotion ? 0 : elapsed;
    this.veilMat.uniforms.u_pulse.value = this.pulseStrength;
    this.veilMat.uniforms.u_pulseAge.value = this.pulseAge;
    this.veilMat.uniforms.u_arcade.value = arcadeMood;
    this.veilMat.uniforms.u_asterism.value = asterismMood;
    (this.veilMat.uniforms.u_arcadeAccent.value as THREE.Color).copy(this.activeArcadeAccent);
    (this.veilMat.uniforms.u_pointer.value as THREE.Vector2).set(
      pointer.midX.value,
      pointer.midY.value,
    );

    // Sync world-space waterline pier coordinates for ResonantWaterSurface contact AO & meniscus
    this.pierAWorld.set(targetX - 1.52 * targetScale, waterPlaneY, -1.35 + 0.18 * targetScale);
    this.pierBWorld.set(targetX + 1.48 * targetScale, waterPlaneY, -1.35 + 0.22 * targetScale);
  }

  public dispose(): void {
    this.veilMat.dispose();
    this.plateMat.dispose();
    for (const tex of this.textures.values()) tex.dispose();
  }
}
