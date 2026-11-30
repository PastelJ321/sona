import * as THREE from 'three';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

/**
 * Generates an organic concentric wave-ribbon optical membrane geometry:
 * a flowing, sculpted gossamer arc with gentle harmonic thickness & curvature.
 */
function createWaveMembraneGeometry(
  majorRadius: number,
  arcSpan: number,
  ribbonWidth: number,
  waveFreq: number,
  waveAmp: number,
  phase: number,
): THREE.BufferGeometry {
  const segU = 72;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0..1 across width
    const vCentered = v * 2 - 1; // -1..1
    const edgePinch = Math.cos(vCentered * Math.PI * 0.48);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 along arc
      const theta = (u - 0.5) * arcSpan;
      // Taper cleanly at both ends so the ribbon dissolves organically into space
      const endTaper = Math.sin(u * Math.PI);
      const localWidth = ribbonWidth * (0.28 + 0.72 * Math.pow(endTaper, 0.7));

      const harmonic = Math.sin(u * Math.PI * waveFreq + phase) * waveAmp * endTaper;
      const r = majorRadius + vCentered * localWidth * 0.42 + harmonic * 0.55;
      const y =
        vCentered * localWidth * 0.85 * edgePinch +
        Math.cos(u * Math.PI * (waveFreq * 0.75) + phase) * waveAmp * 0.85 * endTaper;

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface MembraneLayer {
  group: THREE.Group;
  baseRot: THREE.Euler;
  orbitSpeed: number;
  phase: number;
  spring: SpringValue;
}

/**
 * SONA — RESONANT LIGHT Hero Signature Optical Form.
 * Completely replaces the mechanical 23-blade metal turbine with SONA's original
 * atmospheric wave identity: 3 concentric translucent thin-film iridescent optical membranes
 * orbiting a serene luminous pearlescent sphere suspended above the reflective water horizon.
 */
export class ResonantHeroForm {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;

  private readonly rig = new THREE.Group();
  private readonly pearlMesh: THREE.Mesh;
  private readonly haloRing: THREE.Mesh;
  private readonly membranes: MembraneLayer[] = [];
  private pulseStrength = 0;

  constructor(materials: MaterialLibrary) {
    this.group.name = 'ResonantHeroForm';
    this.group.add(this.rig);

    // 1. Central Pearlescent Resonance Sphere (soft iridescent rose-ivory-sky sheen)
    this.pearlMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 48, 48),
      materials.pearlescentCore,
    );
    this.rig.add(this.pearlMesh);

    // Whisper-thin frosted crown glass halo orbiting the pearl
    this.haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.018, 16, 84),
      materials.iridescentGlassRim,
    );
    this.haloRing.rotation.set(Math.PI * 0.38, -0.25, 0.12);
    this.rig.add(this.haloRing);

    // 2. Three Nested Translucent Optical Wave Membranes (SONA's original interference form)
    const configs = [
      {
        radius: 1.48,
        arc: Math.PI * 1.48,
        width: 0.56,
        freq: 3.0,
        amp: 0.22,
        phase: 0.2,
        rot: new THREE.Euler(0.42, -0.35, -0.18),
        mat: materials.opticalMembraneRose,
        speed: 0.16,
      },
      {
        radius: 1.92,
        arc: Math.PI * 1.36,
        width: 0.64,
        freq: 2.5,
        amp: 0.28,
        phase: 2.1,
        rot: new THREE.Euler(-0.34, 0.68, 0.24),
        mat: materials.opticalMembraneSky,
        speed: -0.12,
      },
      {
        radius: 2.34,
        arc: Math.PI * 1.24,
        width: 0.52,
        freq: 3.5,
        amp: 0.25,
        phase: 4.1,
        rot: new THREE.Euler(0.26, 2.25, -0.22),
        mat: materials.opticalMembraneLavender,
        speed: 0.09,
      },
    ];

    configs.forEach((cfg, idx) => {
      const layerGroup = new THREE.Group();
      layerGroup.rotation.copy(cfg.rot);

      const mesh = new THREE.Mesh(
        createWaveMembraneGeometry(cfg.radius, cfg.arc, cfg.width, cfg.freq, cfg.amp, cfg.phase),
        cfg.mat,
      );
      layerGroup.add(mesh);
      this.rig.add(layerGroup);

      this.membranes.push({
        group: layerGroup,
        baseRot: cfg.rot.clone(),
        orbitSpeed: cfg.speed,
        phase: cfg.phase,
        spring: new SpringValue(0, { stiffness: 105, damping: 14, mass: 0.85 + idx * 0.25 }),
      });
    });

    this.hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.3, 16, 16),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.userData = { sculpture: 'hero' };
    this.group.add(this.hitMesh);
  }

  public triggerResonancePulse(strength = 1.0): void {
    this.pulseStrength = Math.min(1.4, strength);
    this.membranes.forEach((m, i) => {
      m.spring.impulse((i % 2 === 0 ? 1 : -1) * (2.6 + i * 0.6) * strength);
    });
  }

  public update(
    dt: number,
    elapsed: number,
    pointer: PointerDynamics,
    heroScrollOut: number,
    baseScale: number,
    reducedMotion: boolean,
  ): void {
    this.pulseStrength *= Math.exp(-dt * 2.2);

    this.group.visible = heroScrollOut < 0.94;
    if (!this.group.visible) return;

    // Subtle poetic hover & layered inertia
    const floatY = reducedMotion ? 0 : Math.sin(elapsed * 0.82) * 0.09;
    this.rig.position.set(
      pointer.lightX.value * 0.16,
      floatY - pointer.lightY.value * 0.1,
      0,
    );

    this.rig.rotation.set(
      0.08 + pointer.heavyY.value * 0.18 + heroScrollOut * 0.42,
      pointer.heavyX.value * 0.28 + heroScrollOut * 0.72,
      -pointer.heavyX.value * 0.06,
    );

    const pearlScale = 1 + this.pulseStrength * 0.08 + (reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.02);
    this.pearlMesh.scale.setScalar(pearlScale);

    this.haloRing.rotation.z = 0.12 + (reducedMotion ? 0 : elapsed * 0.22) + pointer.midX.value * 0.28;

    // Membranes ripple gently & expand gracefully during Hero -> Works scroll transition
    this.membranes.forEach((m, idx) => {
      const targetWave =
        pointer.energy.value * 0.28 * (idx % 2 === 0 ? 1 : -1) +
        heroScrollOut * (0.55 + idx * 0.24);
      m.spring.setTarget(targetWave);
      const disp = reducedMotion ? heroScrollOut * 0.45 : m.spring.step(dt);

      const drift = reducedMotion ? 0 : elapsed * m.orbitSpeed;
      m.group.rotation.set(
        m.baseRot.x + disp * 0.35 + pointer.midY.value * 0.12,
        m.baseRot.y + drift + disp * 0.48,
        m.baseRot.z + (reducedMotion ? 0 : Math.sin(elapsed * 0.9 + m.phase) * 0.06),
      );
      const spreadScale = 1 + heroScrollOut * (0.34 + idx * 0.14) + this.pulseStrength * 0.05;
      m.group.scale.setScalar(spreadScale);
    });

    // Lift gracefully above horizon as wave propagates into Movement 02/03
    this.group.position.y = heroScrollOut * 5.8;
    this.group.scale.setScalar(Math.max(0.001, baseScale * (1 - heroScrollOut * 0.32)));
  }
}
