import * as THREE from 'three';
import type { ChromaticFrameState } from '../ChromaticDirector';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

/**
 * Twist-free Parallel Transport Frames (Bishop Frames) along an arc-length parameterized curve.
 */
function computeParallelTransportFrames(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  initialNormalHint: THREE.Vector3,
): {
  points: THREE.Vector3[];
  tangents: THREE.Vector3[];
  normals: THREE.Vector3[];
  binormals: THREE.Vector3[];
} {
  const points: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    points.push(curve.getPointAt(u));
    tangents.push(curve.getTangentAt(u).normalize());
  }

  const t0 = tangents[0];
  const n0 = initialNormalHint.clone().addScaledVector(t0, -initialNormalHint.dot(t0));
  if (n0.lengthSq() < 1e-5) n0.set(0, 0, 1).addScaledVector(t0, -t0.z);
  n0.normalize();
  const b0 = new THREE.Vector3().crossVectors(t0, n0).normalize();

  normals.push(n0);
  binormals.push(b0);

  const axis = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  for (let i = 1; i <= segments; i++) {
    const prevT = tangents[i - 1];
    const currT = tangents[i];
    axis.crossVectors(prevT, currT);
    const nextN = normals[i - 1].clone();

    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(prevT.dot(currT), -1, 1));
      quat.setFromAxisAngle(axis, angle);
      nextN.applyQuaternion(quat);
    }

    nextN.addScaledVector(currT, -nextN.dot(currT)).normalize();
    const nextB = new THREE.Vector3().crossVectors(currT, nextN).normalize();
    normals.push(nextN);
    binormals.push(nextB);
  }

  return { points, tangents, normals, binormals };
}

/**
 * Generates a MONUMENTAL, SMOOTH-SHADED DUAL-FACE VAULTED CRESCENT SHELL BufferGeometry.
 *
 * Cycle 1 Refinement Upgrades:
 * - Splits cross-section into 3 smooth-shaded architectural face strips (Outer Vaulted Mineral Dome,
 *   Brushed Titanium Chamfered Flanges, Deep Concave Anodized Interior Cavity) with smooth continuous
 *   normals WITHIN each face strip and razor-sharp crease breaks ONLY between materials — completely
 *   eliminating coarse polygonal faceting!
 * - Sculpted architectural apex taper closes cleanly into a beveled stone-to-metal crest instead of
 *   an unsealed raw white rectangular cut cap!
 */
function createVaultedCrescentShell(opts: {
  points: THREE.Vector3[];
  normalHint: THREE.Vector3;
  segU: number;
  radialBase: number;
  radialMid: number;
  radialTip: number;
  depthBase: number;
  depthMid: number;
  depthTip: number;
  twistTurns: number;
  twistOffset: number;
}): THREE.BufferGeometry {
  const {
    points,
    normalHint,
    segU,
    radialBase,
    radialMid,
    radialTip,
    depthBase,
    depthMid,
    depthTip,
    twistTurns,
    twistOffset,
  } = opts;

  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const frames = computeParallelTransportFrames(curve, segU, normalHint);

  // Three smoothly curved architectural profile sub-curves in (radial = +N outward, depth = B front/back):
  // Strip 0: Sweeping Convex Outer Limestone Vault (9 smooth samples)
  const outerProfile: [number, number][] = [
    [0.14, -0.50],
    [0.34, -0.44],
    [0.48, -0.32],
    [0.56, -0.16],
    [0.59, 0.0],
    [0.56, 0.16],
    [0.48, 0.32],
    [0.34, 0.44],
    [0.14, 0.50],
  ];

  // Strip 1A & 1B: Finely Subdivided Curved Brushed-Titanium Cut Flanges (zero diagonal quad faceting!)
  const flangeFront: [number, number][] = [
    [0.14, 0.50],
    [0.05, 0.495],
    [-0.04, 0.48],
    [-0.13, 0.445],
    [-0.22, 0.395],
    [-0.295, 0.355],
    [-0.36, 0.32],
  ];
  const flangeBack: [number, number][] = [
    [-0.36, -0.32],
    [-0.295, -0.355],
    [-0.22, -0.395],
    [-0.13, -0.445],
    [-0.04, -0.48],
    [0.05, -0.495],
    [0.14, -0.50],
  ];

  // Strip 2: Deep Smooth Concave Anodized Interior Cavity (7 smooth samples)
  const innerProfile: [number, number][] = [
    [-0.36, 0.32],
    [-0.44, 0.22],
    [-0.49, 0.11],
    [-0.51, 0.0],
    [-0.49, -0.11],
    [-0.44, -0.22],
    [-0.36, -0.32],
  ];

  const strips: { pts: [number, number][]; matIdx: number }[] = [
    { pts: outerProfile, matIdx: 0 },
    { pts: flangeFront, matIdx: 1 },
    { pts: innerProfile, matIdx: 2 },
    { pts: flangeBack, matIdx: 1 },
  ];

  const positions: number[] = [];
  const uvs: number[] = [];
  const groupIndices: [number[], number[], number[]] = [[], [], []];

  // Precompute oriented frame & smooth cross-section scaling per u (sculpted architectural taper at tip!)
  const frameR: THREE.Vector3[] = [];
  const frameB: THREE.Vector3[] = [];
  const radScales: number[] = [];
  const depScales: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const nVec = frames.normals[iu];
    const bVec = frames.binormals[iu];

    const twist = twistOffset + (u - 0.45) * Math.PI * twistTurns;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);
    frameR.push(nVec.clone().multiplyScalar(ct).addScaledVector(bVec, st));
    frameB.push(bVec.clone().multiplyScalar(ct).addScaledVector(nVec, -st));

    // Smoothly pinch crest taper cleanly at apex (u > 0.84) to eliminate flat sliced oval cap look!
    const apexRound = u > 0.84 ? Math.cos(((u - 0.84) / 0.16) * Math.PI * 0.48) : 1.0;

    const rScale =
      (u < 0.52
        ? THREE.MathUtils.lerp(radialBase, radialMid, THREE.MathUtils.smoothstep(u, 0, 0.52))
        : THREE.MathUtils.lerp(radialMid, radialTip, THREE.MathUtils.smoothstep(u, 0.52, 1.0))) *
      (0.16 + 0.84 * apexRound);

    const dScale =
      (u < 0.52
        ? THREE.MathUtils.lerp(depthBase, depthMid, THREE.MathUtils.smoothstep(u, 0, 0.52))
        : THREE.MathUtils.lerp(depthMid, depthTip, THREE.MathUtils.smoothstep(u, 0.52, 1.0))) *
      (0.24 + 0.76 * apexRound);

    radScales.push(rScale);
    depScales.push(dScale);
  }

  let vertCursor = 0;

  // Build each smooth-shaded strip as a continuous indexed mesh (computeVertexNormals yields silk-smooth curves!)
  for (const strip of strips) {
    const pCount = strip.pts.length;
    const stripBase = vertCursor;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const pt = frames.points[iu];
      const rN = frameR[iu];
      const rB = frameB[iu];
      const rS = radScales[iu];
      const dS = depScales[iu];

      for (let ip = 0; ip < pCount; ip++) {
        const [pn, pb] = strip.pts[ip];
        positions.push(
          pt.x + rN.x * (pn * rS) + rB.x * (pb * dS),
          pt.y + rN.y * (pn * rS) + rB.y * (pb * dS),
          pt.z + rN.z * (pn * rS) + rB.z * (pb * dS),
        );
        uvs.push(u * 2.4, ip / Math.max(1, pCount - 1));
        vertCursor++;
      }
    }

    const bucket = groupIndices[strip.matIdx];
    for (let iu = 0; iu < segU; iu++) {
      for (let ip = 0; ip < pCount - 1; ip++) {
        const a = stripBase + iu * pCount + ip;
        const b = a + 1;
        const c = a + pCount;
        const d = c + 1;
        bucket.push(a, c, b, b, c, d);
      }
    }
  }

  // Seal apex & base neatly using dark anodized cavity material (Group 2) so the sculpted crest
  // reads as a refined dark chamfered bevel seam instead of a glaring bright-white rectangular plug!
  const closedLoop: [number, number][] = [
    ...outerProfile,
    ...flangeFront.slice(1, -1),
    ...innerProfile,
    ...flangeBack.slice(1, -1),
  ];

  const sealEnd = (iu: number, flip: boolean) => {
    const pt = frames.points[iu];
    const rN = frameR[iu];
    const rB = frameB[iu];
    const rS = radScales[iu];
    const dS = depScales[iu];

    const centerIdx = vertCursor;
    positions.push(pt.x, pt.y, pt.z);
    uvs.push(0.5, 0.5);
    vertCursor++;

    const ringStart = vertCursor;
    for (let ip = 0; ip < closedLoop.length; ip++) {
      const [pn, pb] = closedLoop[ip];
      positions.push(
        pt.x + rN.x * (pn * rS) + rB.x * (pb * dS),
        pt.y + rN.y * (pn * rS) + rB.y * (pb * dS),
        pt.z + rN.z * (pn * rS) + rB.z * (pb * dS),
      );
      uvs.push(0.5 + pn * 0.5, 0.5 + pb * 0.5);
      vertCursor++;
    }

    const bucket = groupIndices[2]; // Dark anodized recess cap (never raw bright white!)
    for (let ip = 0; ip < closedLoop.length; ip++) {
      const a = ringStart + ip;
      const b = ringStart + ((ip + 1) % closedLoop.length);
      if (flip) bucket.push(centerIdx, b, a);
      else bucket.push(centerIdx, a, b);
    }
  };

  sealEnd(0, true);
  sealEnd(segU, false);

  const mergedIndices: number[] = [];
  const geo = new THREE.BufferGeometry();
  for (let m = 0; m < 3; m++) {
    const start = mergedIndices.length;
    const bucket = groupIndices[m];
    for (let k = 0; k < bucket.length; k++) mergedIndices.push(bucket[k]);
    geo.addGroup(start, bucket.length, m);
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(mergedIndices);
  // Smooth vertex normals are computed independently per disconnected strip -> silk-smooth curved
  // mineral vaults & cavities with razor-crisp architectural crease breaks at material boundaries!
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an ANCHORED, SCULPTED TAPERED CANTILEVERED TITANIUM RIB (inspired by Direction B).
 * Emerges directly out of the water basin and sweeps gracefully to a knife-edge beveled apex —
 * ZERO disconnected floating wires or chopped rectangular ends!
 */
function createCantileveredMetalRib(opts: {
  points: THREE.Vector3[];
  normalHint: THREE.Vector3;
  segU: number;
  widthBase: number;
  widthTip: number;
  thickBase: number;
  thickTip: number;
}): THREE.BufferGeometry {
  const { points, normalHint, segU, widthBase, widthTip, thickBase, thickTip } = opts;
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const frames = computeParallelTransportFrames(curve, segU, normalHint);

  // Smooth chamfered architectural blade cross-section (4 smooth faces -> crisp beveled specular lines!)
  const prof: [number, number][] = [
    [-0.5, -0.26],
    [-0.3, -0.5],
    [0.3, -0.5],
    [0.5, -0.26],
    [0.5, 0.26],
    [0.3, 0.5],
    [-0.3, 0.5],
    [-0.5, 0.26],
  ];
  const nP = prof.length;
  const cols = nP + 1;
  const pos: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];

  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    // Smooth architectural taper down to a fine beveled tip at u = 1.0 (zero blunt chop!)
    const tipPinch = u > 0.8 ? Math.pow(Math.cos(((u - 0.8) / 0.2) * Math.PI * 0.48), 0.7) : 1.0;
    const w = THREE.MathUtils.lerp(widthBase, widthTip, Math.pow(u, 0.75)) * (0.12 + 0.88 * tipPinch);
    const t = THREE.MathUtils.lerp(thickBase, thickTip, Math.pow(u, 0.8)) * (0.15 + 0.85 * tipPinch);
    const pt = frames.points[iu];
    const nVec = frames.normals[iu];
    const bVec = frames.binormals[iu];

    for (let ip = 0; ip <= nP; ip++) {
      const [px, py] = prof[ip % nP];
      pos.push(
        pt.x + nVec.x * (px * w) + bVec.x * (py * t),
        pt.y + nVec.y * (px * w) + bVec.y * (py * t),
        pt.z + nVec.z * (px * w) + bVec.z * (py * t),
      );
      uvs.push(u * 2.5, ip / nP);
    }
  }

  for (let iu = 0; iu < segU; iu++) {
    for (let ip = 0; ip < nP; ip++) {
      const a = iu * cols + ip;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a MUSEUM-GRADE OPTICALLY POLISHED BI-CONVEX CAST GLASS LENS MONOLITH.
 * Continuous smooth elliptical profile (64 radial x 32 latitudinal segments) produces pure
 * centered optical lensing without dark notch distortion or polygonal disco-ball faceting.
 */
function createPolishedOpticalLensGeometry(radius: number, halfThickness: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI; // 0 (bottom pole) -> PI (top pole)
    const r = Math.max(0.001, Math.sin(theta) * radius);
    const y = -Math.cos(theta) * halfThickness;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 64);
  geo.rotateX(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Centered sculpted spherical-biconvex Resonance Kernel floating inside the cast optical glass lens.
 */
function createResonanceKernelGeometry(radius: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 40, 32);
  geo.scale(1.0, 1.0, 0.92);
  geo.computeVertexNormals();
  return geo;
}

export interface MatterSculptureUpdateState {
  dt: number;
  elapsed: number;
  pointer: PointerDynamics;
  chromatic: ChromaticFrameState;
  heroExit: number;
  interludeFocus: number;
  arcadeFocus: number;
  asterismFocus: number;
  arcadeMood: number;
  asterismMood: number;
  waterPlaneY: number;
  deviceClass: 'mobile' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';
  aspect: number;
  reducedMotion: boolean;
}

/**
 * SONA 3.0 — UNIFIED SCULPTURAL WORLD: RESONANT MATTER (Cycle 1 Refined Geometry).
 *
 * Monumental Dual-Face Lithic-Optical Installation:
 * 1. Two thick smooth-vaulted Split Mineral Crescent Monoliths (Honed Limestone outer dome /
 *    Machined Brushed Titanium flanges / Deep Anodized Petrol-Cobalt smooth concave cavity).
 * 2. Nested Outer Glazed-Porcelain Stepped Mantle hugging the lower flank seamlessly (no overlap/notch!).
 * 3. Four Anchored Cantilevered Tapered Titanium & Anodized Ribs emerging directly from the water
 *    and fanning open kinetically inside the sculptural aperture (zero floating wire ends!).
 * 4. Museum-grade 64-segment Optically Polished Bi-Convex Cast Glass Lens Monolith with real physical
 *    transmission + IOR 1.52 + subtle dispersion housing a luminous sculpted Amber Resonance Kernel.
 */
export class ResonantMatterSculpture {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;

  private readonly materials: MaterialLibrary;
  private readonly rig = new THREE.Group();

  private readonly leftShellGroup = new THREE.Group();
  private readonly rightShellGroup = new THREE.Group();
  private readonly ribsGroup = new THREE.Group();
  private readonly ribs: { mesh: THREE.Mesh; side: number; tier: number; phase: number }[] = [];

  private readonly coreGroup = new THREE.Group();
  private readonly lensMesh: THREE.Mesh;
  private readonly kernelMesh: THREE.Mesh;

  private readonly stoneSpring = new SpringValue(0, { stiffness: 36, damping: 12, mass: 2.6 });
  private readonly ribSpring = new SpringValue(0, { stiffness: 92, damping: 13, mass: 0.95 });
  private readonly coreSpring = new SpringValue(0, { stiffness: 170, damping: 14, mass: 0.5 });

  private pulseStrength = 0;

  private readonly pierAWorld = new THREE.Vector3(-1.45, -1.35, -1.35);
  private readonly pierBWorld = new THREE.Vector3(1.45, -1.35, -1.35);
  public readonly coreWorldPos = new THREE.Vector3(0, 0.25, -1.1);

  constructor(materials: MaterialLibrary) {
    this.materials = materials;
    this.group.name = 'ResonantMatterSculpture';
    this.group.add(this.rig);

    // Material-contrast architecture: Left vault = Matte Honed Mineral Limestone;
    // Right taller counter-vault = Satin Glazed Porcelain; both reveal Machined Brushed Titanium
    // chamfered flanges and Deep Anodized Petrol-Cobalt concave interiors — zero mesh overlap!
    const leftShellMats = [
      materials.mineralLimestone,
      materials.brushedTitanium,
      materials.anodizedCavity,
    ];
    const rightShellMats = [
      materials.glazedPorcelain,
      materials.brushedTitanium,
      materials.anodizedCavity,
    ];

    // 1. Primary Sweeping Left Vaulted Mineral Limestone Crescent Shell (high-res segU: 84)
    const leftShellGeo = createVaultedCrescentShell({
      points: [
        new THREE.Vector3(-1.92, -0.9, 0.22),
        new THREE.Vector3(-1.84, 0.68, 0.14),
        new THREE.Vector3(-1.26, 2.18, -0.06),
        new THREE.Vector3(-0.34, 2.94, -0.16),
      ],
      normalHint: new THREE.Vector3(-1, 0.36, 0.2),
      segU: 84,
      radialBase: 0.92,
      radialMid: 0.86,
      radialTip: 0.44,
      depthBase: 1.72,
      depthMid: 1.44,
      depthTip: 0.86,
      twistTurns: 0.10,
      twistOffset: -0.09,
    });
    const leftShellMesh = new THREE.Mesh(leftShellGeo, leftShellMats);
    leftShellMesh.castShadow = true;
    leftShellMesh.receiveShadow = true;
    this.leftShellGroup.add(leftShellMesh);
    this.rig.add(this.leftShellGroup);

    // 2. Taller Counter-Sweeping Right Vaulted Glazed-Porcelain Crescent Shell (tactile stone-vs-ceramic contrast!)
    const rightShellGeo = createVaultedCrescentShell({
      points: [
        new THREE.Vector3(2.02, -0.9, -0.22),
        new THREE.Vector3(1.88, 0.84, -0.12),
        new THREE.Vector3(1.18, 2.38, 0.08),
        new THREE.Vector3(0.28, 3.24, 0.16),
      ],
      normalHint: new THREE.Vector3(1, 0.34, -0.2),
      segU: 88,
      radialBase: 0.98,
      radialMid: 0.9,
      radialTip: 0.48,
      depthBase: 1.84,
      depthMid: 1.52,
      depthTip: 0.92,
      twistTurns: -0.10,
      twistOffset: 0.09,
    });
    const rightShellMesh = new THREE.Mesh(rightShellGeo, rightShellMats);
    rightShellMesh.castShadow = true;
    rightShellMesh.receiveShadow = true;
    this.rightShellGroup.add(rightShellMesh);
    this.rig.add(this.rightShellGroup);

    // 4. Four Anchored Cantilevered Tapered Titanium & Anodized Ribs (emerge straight from water!)
    const ribConfigs = [
      {
        side: -1,
        tier: 0,
        mat: materials.brushedTitanium,
        pts: [
          new THREE.Vector3(-1.32, -0.85, 0.32),
          new THREE.Vector3(-1.26, 0.72, 0.24),
          new THREE.Vector3(-0.82, 1.94, 0.08),
          new THREE.Vector3(-0.22, 2.48, -0.06),
        ],
      },
      {
        side: -1,
        tier: 1,
        mat: materials.anodizedCavity,
        pts: [
          new THREE.Vector3(-1.02, -0.85, -0.28),
          new THREE.Vector3(-0.98, 0.62, -0.18),
          new THREE.Vector3(-0.62, 1.66, -0.06),
          new THREE.Vector3(-0.18, 2.08, 0.04),
        ],
      },
      {
        side: 1,
        tier: 0,
        mat: materials.brushedTitanium,
        pts: [
          new THREE.Vector3(1.38, -0.85, -0.32),
          new THREE.Vector3(1.28, 0.82, -0.2),
          new THREE.Vector3(0.84, 2.08, -0.02),
          new THREE.Vector3(0.24, 2.66, 0.12),
        ],
      },
      {
        side: 1,
        tier: 1,
        mat: materials.anodizedCavity,
        pts: [
          new THREE.Vector3(1.06, -0.85, 0.28),
          new THREE.Vector3(1.0, 0.68, 0.2),
          new THREE.Vector3(0.64, 1.78, 0.08),
          new THREE.Vector3(0.18, 2.22, -0.04),
        ],
      },
    ];

    for (let i = 0; i < ribConfigs.length; i++) {
      const cfg = ribConfigs[i];
      const geo = createCantileveredMetalRib({
        points: cfg.pts,
        normalHint: new THREE.Vector3(cfg.side, 0.25, 0),
        segU: 52,
        widthBase: 0.25,
        widthTip: 0.095,
        thickBase: 0.115,
        thickTip: 0.052,
      });
      const mesh = new THREE.Mesh(geo, cfg.mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.ribsGroup.add(mesh);
      this.ribs.push({ mesh, side: cfg.side, tier: cfg.tier, phase: i * 0.85 });
    }
    this.rig.add(this.ribsGroup);

    // 5. Sleek Museum-Grade Optically Polished Cast Glass Lens + Sculpted Amber Resonance Kernel
    this.coreGroup.position.set(0.0, 1.28, 0.06);

    this.lensMesh = new THREE.Mesh(
      createPolishedOpticalLensGeometry(0.62, 0.46),
      materials.opticalCastGlass,
    );
    this.lensMesh.renderOrder = 2;
    this.coreGroup.add(this.lensMesh);

    this.kernelMesh = new THREE.Mesh(
      createResonanceKernelGeometry(0.165),
      materials.opticalCoreKernel,
    );
    this.coreGroup.add(this.kernelMesh);
    this.rig.add(this.coreGroup);

    this.hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.position.set(0, 1.4, 0);
    this.group.add(this.hitMesh);
  }

  public setReflectionPassMode(isReflectionPass: boolean): void {
    this.lensMesh.material = isReflectionPass
      ? this.materials.opticalGlassReflProxy
      : this.materials.opticalCastGlass;
  }

  public triggerResonancePulse(strength = 1.0): void {
    this.pulseStrength = Math.min(1.4, strength);
    this.stoneSpring.impulse(0.95 * strength);
    this.ribSpring.impulse(-3.2 * strength);
    this.coreSpring.impulse(4.8 * strength);
  }

  public getShorelineContacts(): [[number, number], [number, number]] {
    return [
      [this.pierAWorld.x, this.pierAWorld.z],
      [this.pierBWorld.x, this.pierBWorld.z],
    ];
  }

  public update(state: MatterSculptureUpdateState): void {
    const {
      dt,
      elapsed,
      pointer,
      chromatic,
      interludeFocus,
      arcadeFocus,
      asterismFocus,
      arcadeMood,
      asterismMood,
      waterPlaneY,
      deviceClass,
      aspect,
      reducedMotion,
    } = state;

    this.pulseStrength *= Math.exp(-dt * 1.55);

    const stoneRecoil = reducedMotion ? 0 : this.stoneSpring.step(dt);
    const ribRecoil = reducedMotion ? 0 : this.ribSpring.step(dt);
    const coreRecoil = reducedMotion ? 0 : this.coreSpring.step(dt);

    const isMobile = deviceClass === 'mobile';
    const isTabletPort = deviceClass === 'tablet-portrait';
    const isPortrait = isMobile || isTabletPort;
    const isTabletLand = deviceClass === 'tablet-landscape';
    const isUltrawide = aspect > 2.0;

    // -------------------------------------------------------------------------
    // 1. UNOBSTRUCTED SPATIAL CHOREOGRAPHY (ZERO overlap with Exhibition Plates!)
    // - Hero: asymmetric right-of-center on desktop, heroic centered on portrait
    // - Bridge: centered architectural opening
    // - Arcade (Act III): glides LEFT (-1.92 desktop) -> unobstructed sculptural monument while
    //   right column carries clean editorial copy + frameless exhibition plate!
    // - Asterism (Act IV): glides RIGHT (+1.92 desktop) -> unobstructed sunlit chalk monument while
    //   left column carries Asterism editorial copy + frameless exhibition plate!
    // -------------------------------------------------------------------------
    const heroX = isPortrait ? 0.0 : isTabletLand ? 0.96 : isUltrawide ? 1.48 : 1.18;
    const arcadeX = isPortrait ? 0.0 : isTabletLand ? -1.88 : isUltrawide ? -2.35 : -1.94;
    const asterismX = isPortrait ? 0.0 : isTabletLand ? 1.88 : isUltrawide ? 2.35 : 1.94;

    let targetX = THREE.MathUtils.lerp(heroX, 0.0, interludeFocus * 0.8);
    targetX = THREE.MathUtils.lerp(targetX, arcadeX, arcadeMood);
    targetX = THREE.MathUtils.lerp(targetX, asterismX, asterismMood);

    const exhWeight = Math.max(arcadeFocus, asterismFocus);
    const baseScale = isMobile
      ? 0.74
      : isTabletPort
        ? 0.84
        : isTabletLand
          ? 0.78
          : isUltrawide
            ? 1.02
            : 0.95;
    const targetScale = baseScale * (1 - exhWeight * 0.09);

    const targetZ = -1.35 - interludeFocus * 0.45 - exhWeight * 0.35;
    this.group.position.set(targetX, waterPlaneY, targetZ);
    this.group.scale.setScalar(targetScale);

    // Sculptural Yaw rotates to show off sweeping sunlit mineral vault faces + deep interior cavity
    const baseYawHero = isPortrait ? -0.18 : -0.32;
    const baseYawArcade = isPortrait ? 0.16 : 0.38;
    const baseYawAsterism = isPortrait ? -0.16 : -0.36;
    const targetYaw = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(baseYawHero, baseYawArcade, arcadeMood),
      baseYawAsterism,
      asterismMood,
    );

    const ptrYawAmp = isPortrait ? 0.09 : 0.22;
    const ptrPitchAmp = isPortrait ? 0.04 : 0.09;
    this.rig.rotation.set(
      0.02 + pointer.heavyY.value * ptrPitchAmp,
      targetYaw +
        pointer.heavyX.value * ptrYawAmp +
        pointer.dragYaw.value +
        interludeFocus * 0.32,
      -pointer.heavyX.value * 0.018,
    );

    // -------------------------------------------------------------------------
    // 2. KINETIC SHELL UNFOLDING (Exterior Stone Parts Open -> Reveals Anodized Cavity)
    // -------------------------------------------------------------------------
    const unfold = THREE.MathUtils.clamp(
      interludeFocus * 0.56 +
        arcadeMood * 0.88 +
        asterismMood * 0.72 +
        pointer.dragSpread.value * 0.52 +
        this.pulseStrength * 0.15,
      0,
      1.2,
    );

    const slowBreath = reducedMotion ? 0 : Math.sin(elapsed * 0.62) * 0.016;

    this.leftShellGroup.position.set(-unfold * 0.36 - stoneRecoil * 0.05, 0, -unfold * 0.14);
    this.leftShellGroup.rotation.set(
      arcadeMood * 0.04 - asterismMood * 0.02,
      -unfold * 0.3 + stoneRecoil * 0.07 + slowBreath,
      unfold * 0.11 + stoneRecoil * 0.025,
    );

    this.rightShellGroup.position.set(unfold * 0.38 + stoneRecoil * 0.05, 0, unfold * 0.12);
    this.rightShellGroup.rotation.set(
      -arcadeMood * 0.04 + asterismMood * 0.02,
      unfold * 0.28 - stoneRecoil * 0.07 - slowBreath,
      -unfold * 0.1 - stoneRecoil * 0.025,
    );

    // -------------------------------------------------------------------------
    // 3. ANCHORED CANTILEVERED TITANIUM & ANODIZED RIBS (Staggered Wave Phase)
    // -------------------------------------------------------------------------
    const ptrEnergy = reducedMotion ? 0 : pointer.energy.value * 0.16;
    const tempo = 0.88 + arcadeMood * 0.85 - asterismMood * 0.35;

    for (let i = 0; i < this.ribs.length; i++) {
      const item = this.ribs[i];
      const wave = reducedMotion
        ? 0
        : Math.sin(elapsed * tempo - item.phase) * (0.03 + arcadeMood * 0.042 + ptrEnergy);
      const fanOut = unfold * (0.22 + item.tier * 0.12);

      item.mesh.position.set(item.side * fanOut * 0.65, 0, item.side * fanOut * 0.14);
      item.mesh.rotation.set(
        pointer.midY.value * 0.05,
        item.side * (-fanOut * 0.38) + pointer.midX.value * 0.11,
        item.side * (fanOut * 0.16 + ribRecoil * 0.07 + wave),
      );
    }

    // -------------------------------------------------------------------------
    // 4. POLISHED BI-CONVEX CAST OPTICAL GLASS LENS & RESONANCE KERNEL
    // -------------------------------------------------------------------------
    const coreFloat = reducedMotion ? 0 : Math.sin(elapsed * 0.95) * 0.045;
    const lensTiltY =
      (reducedMotion ? 0 : Math.sin(elapsed * 0.35) * 0.22) +
      pointer.lightX.value * 0.42 +
      coreRecoil * 0.22;

    this.coreGroup.position.set(
      0,
      1.28 + coreFloat + coreRecoil * 0.045 + unfold * 0.06,
      0.06 + unfold * 0.12,
    );

    const lensPulse = 1 + this.pulseStrength * 0.07 + pointer.energy.value * 0.025;
    this.lensMesh.scale.setScalar(lensPulse);
    this.lensMesh.rotation.set(
      0.06 + pointer.lightY.value * 0.18,
      0.12 + lensTiltY * 0.55,
      -0.04 + pointer.dirX * pointer.speed * 0.05,
    );

    this.kernelMesh.rotation.set(
      0,
      (reducedMotion ? 0 : -elapsed * 0.48) - pointer.lightX.value * 0.3,
      0.18,
    );
    this.kernelMesh.scale.setScalar(1 + this.pulseStrength * 0.16 + arcadeMood * 0.14);

    // -------------------------------------------------------------------------
    // 5. SYNC MATERIAL CHROMATIC STATE FROM CHROMATIC DIRECTOR
    // -------------------------------------------------------------------------
    this.materials.mineralLimestone.color.copy(chromatic.shellExteriorColor);
    this.materials.glazedPorcelain.color.copy(chromatic.shellPorcelainColor);
    this.materials.anodizedCavity.color.copy(chromatic.cavityMetalColor);
    this.materials.brushedTitanium.color.copy(chromatic.titaniumTint);
    this.materials.opticalCastGlass.attenuationColor.copy(chromatic.glassAttenuation);
    this.materials.opticalCastGlass.attenuationDistance = chromatic.glassAttenuationDist;
    this.materials.opticalGlassReflProxy.color.copy(chromatic.glassAttenuation);
    this.materials.opticalCoreKernel.color.copy(chromatic.kernelColor);
    this.materials.opticalCoreKernel.emissive.copy(chromatic.kernelEmissive);
    this.materials.opticalCoreKernel.emissiveIntensity = chromatic.kernelEmissiveIntensity;

    const pierSpan = (1.82 + unfold * 0.36) * targetScale;
    this.pierAWorld.set(targetX - pierSpan, waterPlaneY, targetZ + 0.16 * targetScale);
    this.pierBWorld.set(targetX + pierSpan, waterPlaneY, targetZ - 0.16 * targetScale);
    this.coreWorldPos.set(
      targetX,
      waterPlaneY + (1.28 + coreFloat + unfold * 0.06) * targetScale,
      targetZ + (0.06 + unfold * 0.12) * targetScale,
    );
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
    });
  }
}
