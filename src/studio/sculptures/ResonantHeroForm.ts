import * as THREE from 'three';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

/**
 * Generates a CLOSED SOLID sculpted twisted architectural wave-arch sweeping cleanly over open
 * negative space, with chamfered rectangular cross-section and gracefully tapered crest apex.
 * Emerges directly out of two waterline piers (y < 0 local) so its planar reflection in the
 * mirror pool forms a continuous luminous sculptural figure!
 */
function createTwistedWaveArch(opts: {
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

  // Octagonal chamfered architectural ribbon cross-section (8 points around perimeter for crisp rim highlights!)
  const profileBase: [number, number][] = [
    [-0.5, -0.32],
    [-0.38, -0.5],
    [0.38, -0.5],
    [0.5, -0.32],
    [0.5, 0.32],
    [0.38, 0.5],
    [-0.38, 0.5],
    [-0.5, 0.32],
  ];
  const ringPts = profileBase.length;
  const cols = ringPts + 1; // seam duplicate for clean UVs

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

    // Taper smoothly toward the sculpted apex (u = 0.5) for architectural lightness
    const archCenter = Math.sin(u * Math.PI);
    const w = THREE.MathUtils.lerp(widthBase, widthApex, Math.pow(archCenter, 0.85));
    const t = THREE.MathUtils.lerp(thickBase, thickApex, Math.pow(archCenter, 0.9));

    // Graceful helical phase twist along the arch
    const twist = twistOffset + (u - 0.5) * Math.PI * twistTurns;
    const ct = Math.cos(twist);
    const st = Math.sin(twist);

    rN.copy(nVec).multiplyScalar(ct).addScaledVector(bVec, st);
    rB.copy(bVec).multiplyScalar(ct).addScaledVector(nVec, -st);

    for (let ip = 0; ip <= ringPts; ip++) {
      const [px, py] = profileBase[ip % ringPts];
      const vx = pt.x + rN.x * (px * w) + rB.x * (py * t);
      const vy = pt.y + rN.y * (px * w) + rB.y * (py * t);
      const vz = pt.z + rN.z * (px * w) + rB.z * (py * t);
      positions.push(vx, vy, vz);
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
 * Custom Refractive Thin-Film Optical Glass Arch Shader (Interaction D — Optical Distortion).
 * Shimmers with Warm Rose, Sky Reflection, Lavender Mist & Sea Glass Fresnel interference,
 * bends locally near pointer proximity, and carries traveling harmonic pulses when clicked!
 */
const VEIL_VERT = `
uniform float u_time;
uniform float u_pulse;
uniform float u_pulseAge;
uniform vec3 u_pointerLocal;
uniform float u_pointerInfluence;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vPulseWave;
varying float vPtrProx;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Traveling harmonic resonance wave moving along the optical arch on click
  float waveFront = sin(uv.x * 18.0 - u_pulseAge * 8.5);
  float env = exp(-pow((abs(uv.x - 0.5) * 2.0 - u_pulseAge * 0.72) * 2.6, 2.0)) * u_pulse;
  float rippleDisp = waveFront * env * 0.065;

  // Pointer proximity optical surface flex (Interaction D)
  float dPtr = length(pos - u_pointerLocal);
  float ptrProx = exp(-dPtr * dPtr * 0.65) * u_pointerInfluence;
  float breathe = sin(uv.x * 9.42 + u_time * 0.8) * 0.015 * sin(uv.x * 3.14159);

  pos += normal * (rippleDisp + breathe + ptrProx * 0.048);

  vPulseWave = env;
  vPtrProx = ptrProx;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const VEIL_FRAG = `
precision highp float;

uniform float u_time;
uniform float u_pulse;
uniform float u_opacityScale;
uniform float u_clipY;
uniform vec3 u_sunDir;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;
varying float vPulseWave;
varying float vPtrProx;

vec3 srgbToLin(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

void main() {
  if (vWorldPos.y < u_clipY) discard;

  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(abs(dot(N, V)), 0.001, 1.0);

  // Crisp optical glass Fresnel (clear luminous center, vivid dichroic rose/sky edges)
  float fresnel = pow(1.0 - NdotV, 2.0);

  // Vivid SONA thin-film phase interference across Sky Reflection, Warm Rose, Lavender & Sea Glass
  float phase = (1.0 - NdotV) * 4.4 + vUv.x * 3.8 + vPtrProx * 2.1 + u_time * 0.22;
  vec3 tintRose = srgbToLin(vec3(0.98, 0.65, 0.64));
  vec3 tintSky  = srgbToLin(vec3(0.42, 0.78, 0.99));
  vec3 tintLav  = srgbToLin(vec3(0.76, 0.62, 0.98));
  vec3 tintSea  = srgbToLin(vec3(0.46, 0.88, 0.84));

  float w1 = 0.5 + 0.5 * sin(phase);
  float w2 = 0.5 + 0.5 * cos(phase * 0.85 + 1.3);
  vec3 irid = mix(mix(tintSky, tintRose, w1), mix(tintLav, tintSea, w2), 0.45);

  vec3 L = normalize(u_sunDir);
  vec3 H = normalize(L + V);
  float spec = pow(max(0.0, dot(N, H)), 92.0) * 1.35 + pow(max(0.0, dot(N, H)), 20.0) * 0.22;

  vec3 rimOcean = srgbToLin(vec3(0.14, 0.30, 0.56));
  vec3 col = mix(irid * 0.92, mix(irid, vec3(1.0, 0.96, 0.92), 0.3), fresnel);
  col = mix(col, rimOcean, pow(1.0 - NdotV, 4.2) * 0.45);
  col += vec3(1.0, 0.95, 0.90) * (spec + vPulseWave * 0.28 + vPtrProx * 0.25);

  float alpha = clamp((0.36 + fresnel * 0.56 + spec * 0.22 + vPtrProx * 0.14) * u_opacityScale, 0.0, 0.92);

  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function createLenticularLensGeometry(radius: number, thickness: number): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI;
    const r = Math.sin(t) * radius;
    const y = -Math.cos(t) * thickness * 0.5;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 48);
  geo.rotateX(Math.PI * 0.42);
  geo.computeVertexNormals();
  return geo;
}

/**
 * SONA — RESONANT LIGHT 2.0 Signature Hero Sculpture:
 * INTERLOCKING PHASE-SHIFTED ARCHITECTURAL WAVE ARCHES.
 *
 * Open cathedral-like negative space lets the luminous pastel sky shine straight through:
 * 1. Primary Satin-Ceramic Twisted Wave Arch emerging from two waterline piers + brushed aluminum crest.
 * 2. Intersecting Counter-Sweeping Dichroic Optical Glass Arch crossing at a 52° phase offset (Interaction D).
 * 3. Unobstructed Suspended Deep-Ocean Phase Ring & Lenticular Crystal Lens nestled inside the open aperture.
 * 4. Low Echo Wave-Fin emerging from the water in front, uniting sculpture & mirror reflection as one world!
 */
export class ResonantHeroForm {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;

  private readonly rig = new THREE.Group();
  private readonly primaryGroup = new THREE.Group();
  private readonly veilGroup = new THREE.Group();
  private readonly nodeGroup = new THREE.Group();
  private readonly echoGroup = new THREE.Group();
  private readonly lensMesh: THREE.Mesh;
  private readonly veilMat: THREE.ShaderMaterial;

  // Distinct physical material masses: heavy ceramic arch vs. lively optical glass vs. agile crystal lens
  private readonly ceramicSpring = new SpringValue(0, { stiffness: 46, damping: 12, mass: 2.1 });
  private readonly veilSpring = new SpringValue(0, { stiffness: 108, damping: 13, mass: 0.88 });
  private readonly lensSpring = new SpringValue(0, { stiffness: 190, damping: 14, mass: 0.42 });

  private pulseStrength = 0;
  private pulseAge = 0;
  private readonly pointerLocal = new THREE.Vector3(0, 1.0, 0.3);
  private pointerProximity = 0;

  constructor(materials: MaterialLibrary) {
    this.group.name = 'ResonantHeroForm';
    this.group.add(this.rig);

    // 1. Primary Architectural Satin-Ceramic Twisted Wave Arch (OPEN negative space!)
    const primaryArch = createTwistedWaveArch({
      points: [
        new THREE.Vector3(-1.62, -0.42, 0.24),
        new THREE.Vector3(-1.38, 1.18, 0.14),
        new THREE.Vector3(-0.34, 2.38, -0.22),
        new THREE.Vector3(0.96, 1.72, -0.32),
        new THREE.Vector3(1.56, -0.42, -0.08),
      ],
      segU: 76,
      widthBase: 0.42,
      widthApex: 0.24,
      thickBase: 0.22,
      thickApex: 0.085,
      twistTurns: 0.85,
      twistOffset: 0.25,
    });
    const ceramicMesh = new THREE.Mesh(primaryArch.archGeo, materials.satinCeramicShell);
    ceramicMesh.castShadow = true;
    ceramicMesh.receiveShadow = true;
    this.primaryGroup.add(ceramicMesh);

    // Sleek Brushed-Aluminum Spine Edge tracing the outer wave arch for crisp sunlit rim highlights
    const spineGeo = new THREE.TubeGeometry(primaryArch.spineCurve, 64, 0.024, 10, false);
    const spineMesh = new THREE.Mesh(spineGeo, materials.brushedAluminum);
    spineMesh.position.set(0, 0.09, 0.06);
    this.primaryGroup.add(spineMesh);
    this.rig.add(this.primaryGroup);

    // 2. Intersecting Counter-Sweeping Dichroic Optical Glass Wave-Arch (52° phase offset!)
    const glassArch = createTwistedWaveArch({
      points: [
        new THREE.Vector3(-1.05, -0.42, -0.82),
        new THREE.Vector3(-0.42, 1.48, -0.42),
        new THREE.Vector3(0.46, 2.02, 0.28),
        new THREE.Vector3(1.26, 1.05, 0.58),
        new THREE.Vector3(1.38, -0.42, 0.62),
      ],
      segU: 72,
      widthBase: 0.46,
      widthApex: 0.34,
      thickBase: 0.065,
      thickApex: 0.036,
      twistTurns: -0.95,
      twistOffset: 0.55,
    });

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
        u_pointerLocal: { value: new THREE.Vector3(0, 1.0, 0.3) },
        u_pointerInfluence: { value: 0 },
        u_opacityScale: { value: 1 },
        u_clipY: { value: -999.0 },
        u_sunDir: { value: new THREE.Vector3(0.36, 0.52, -0.78).normalize() },
      },
    });
    const veilMesh = new THREE.Mesh(glassArch.archGeo, this.veilMat);
    veilMesh.renderOrder = 2;
    this.veilGroup.add(veilMesh);
    this.rig.add(this.veilGroup);

    // 3. Unobstructed Suspended Nodal Phase Arc & Lenticular Crystal Lens inside the open aperture!
    this.nodeGroup.position.set(0.02, 1.02, 0.06);

    const arcGeo = new THREE.TorusGeometry(0.68, 0.026, 16, 84, Math.PI * 1.46);
    const arcMesh = new THREE.Mesh(arcGeo, materials.iridescentMetalArc);
    arcMesh.rotation.set(0.56, -0.32, -0.48);
    arcMesh.castShadow = true;
    this.nodeGroup.add(arcMesh);

    const innerHairline = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.011, 12, 64, Math.PI * 1.2),
      materials.machinedChrome,
    );
    innerHairline.rotation.set(-0.44, 0.68, 1.15);
    this.nodeGroup.add(innerHairline);

    this.lensMesh = new THREE.Mesh(
      createLenticularLensGeometry(0.34, 0.22),
      materials.pearlescentLensCore,
    );
    this.lensMesh.castShadow = true;
    this.nodeGroup.add(this.lensMesh);
    this.rig.add(this.nodeGroup);

    // 4. Low Sculptural Echo Wave-Fin skimming out of the waterline to widen the horizon silhouette
    const echoFin = createTwistedWaveArch({
      points: [
        new THREE.Vector3(-2.15, -0.35, 0.45),
        new THREE.Vector3(-1.68, 0.42, 0.58),
        new THREE.Vector3(-0.92, 0.56, 0.68),
        new THREE.Vector3(-0.36, -0.35, 0.62),
      ],
      segU: 44,
      widthBase: 0.2,
      widthApex: 0.14,
      thickBase: 0.08,
      thickApex: 0.032,
      twistTurns: 0.45,
      twistOffset: -0.3,
    });
    const echoMesh = new THREE.Mesh(echoFin.archGeo, materials.iridescentMetalArc);
    echoMesh.castShadow = true;
    this.echoGroup.add(echoMesh);
    this.rig.add(this.echoGroup);

    // Raycast hit volume for click resonance pulse & pointer optical proximity
    this.hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.25, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.position.set(0.0, 1.05, 0.0);
    this.hitMesh.userData = { sculpture: 'hero' };
    this.group.add(this.hitMesh);
  }

  public setClipPlaneY(y: number): void {
    this.veilMat.uniforms.u_clipY.value = y;
  }

  /**
   * Returns world XZ waterline pier positions where the two crossing wave arches emerge from the pool.
   */
  public getShorelineContacts(): [[number, number], [number, number]] {
    const gx = this.group.position.x;
    const gz = this.group.position.z;
    const sc = this.group.scale.x;
    return [
      [gx - 1.38 * sc, gz + 0.18 * sc],
      [gx + 1.32 * sc, gz + 0.22 * sc],
    ];
  }

  public setPointerProximity(worldPoint: THREE.Vector3 | null): void {
    if (!worldPoint) {
      this.pointerProximity *= 0.88;
      return;
    }
    this.veilGroup.worldToLocal(this.pointerLocal.copy(worldPoint));
    this.pointerProximity = Math.min(1.0, this.pointerProximity + 0.24);
  }

  public triggerResonancePulse(strength = 1.0): void {
    this.pulseStrength = Math.min(1.35, strength);
    this.pulseAge = 0;
    this.ceramicSpring.impulse(0.85 * strength);
    this.veilSpring.impulse(-3.0 * strength);
    this.lensSpring.impulse(5.0 * strength);
  }

  public update(
    dt: number,
    elapsed: number,
    pointer: PointerDynamics,
    heroScrollOut: number,
    baseScale: number,
    waterPlaneY: number,
    reducedMotion: boolean,
  ): void {
    this.pulseStrength *= Math.exp(-dt * 1.45);
    this.pulseAge += dt;
    this.pointerProximity *= Math.exp(-dt * 2.8);

    this.group.visible = heroScrollOut < 0.94;
    if (!this.group.visible) return;

    const ceramicVal = reducedMotion ? 0 : this.ceramicSpring.step(dt);
    const veilVal = reducedMotion ? 0 : this.veilSpring.step(dt);
    const lensVal = reducedMotion ? 0 : this.lensSpring.step(dt);

    // Anchor both arch piers firmly through the water surface (waterPlaneY = -1.35)
    this.group.position.y = waterPlaneY + heroScrollOut * 5.6;
    this.group.scale.setScalar(Math.max(0.001, baseScale * (1 - heroScrollOut * 0.28)));

    this.rig.rotation.set(
      pointer.heavyY.value * 0.08 + heroScrollOut * 0.24,
      -0.16 + pointer.heavyX.value * 0.24 + heroScrollOut * 0.62,
      -pointer.heavyX.value * 0.028,
    );

    // Primary Ceramic Arch: dignified slow sculptural recoil
    this.primaryGroup.rotation.y = ceramicVal * 0.14 + pointer.heavyX.value * 0.04;
    this.primaryGroup.rotation.z = ceramicVal * 0.05;

    // Intersecting Optical Glass Arch: vibrant elastic phase flex & pointer refraction
    this.veilGroup.rotation.y =
      veilVal * 0.18 - pointer.midX.value * 0.08 + (reducedMotion ? 0 : Math.sin(elapsed * 0.58) * 0.032);
    this.veilGroup.rotation.x = pointer.midY.value * 0.055;

    this.veilMat.uniforms.u_time.value = reducedMotion ? 0 : elapsed;
    this.veilMat.uniforms.u_pulse.value = this.pulseStrength;
    this.veilMat.uniforms.u_pulseAge.value = this.pulseAge;
    (this.veilMat.uniforms.u_pointerLocal.value as THREE.Vector3).copy(this.pointerLocal);
    this.veilMat.uniforms.u_pointerInfluence.value = reducedMotion ? 0 : this.pointerProximity;
    this.veilMat.uniforms.u_opacityScale.value = 1 - heroScrollOut * 0.85;

    // Suspended Nodal Lens & Deep-Ocean Phase Arc: agile crisp crystal resonance
    const nodeFloat = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.06;
    this.nodeGroup.position.y = 1.02 + nodeFloat + lensVal * 0.065;
    this.nodeGroup.rotation.y =
      (reducedMotion ? 0 : elapsed * 0.28) + pointer.lightX.value * 0.38 + lensVal * 0.45;
    this.nodeGroup.rotation.x = pointer.lightY.value * 0.22 + lensVal * 0.2;
    this.lensMesh.scale.setScalar(1 + this.pulseStrength * 0.095);

    // Subtle waterline heave on the low echo wave-fin
    this.echoGroup.position.y = reducedMotion ? 0 : Math.sin(elapsed * 0.85 + 1.2) * 0.03;
  }

  public dispose(): void {
    this.veilMat.dispose();
  }
}
