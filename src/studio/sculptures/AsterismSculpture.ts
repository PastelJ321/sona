import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

interface DynamicPaperMesh {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  width: number;
  height: number;
  curlAmount: number;
  phase: number;
  isTopInteractive: boolean;
}

/**
 * Creates a dynamically deformable cotton-paper folio mesh storing rest vertices
 * so pointer proximity can physically curl & lift the corner like real heavyweight paper!
 */
function createDynamicPaperFolio(
  width: number,
  height: number,
  curlAmount: number,
  phase: number,
  material: THREE.Material,
  isTopInteractive: boolean,
): DynamicPaperMesh {
  const segW = 18;
  const segH = 24;
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const basePositions = new Float32Array(pos.array.length);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);

    const spineBend = Math.sin(nx * 1.55 + phase) * 0.048 * curlAmount;
    const cornerLift = Math.max(0, nx + 0.25) * Math.max(0, ny + 0.25) * 0.14 * curlAmount;
    const drape = -Math.pow(ny, 2) * 0.032 * curlAmount;
    const z = spineBend + cornerLift + drape;
    pos.setZ(i, z);

    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;
  }
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, basePositions, width, height, curlAmount, phase, isTopInteractive };
}

function createFacetedPrismGeometry(length: number, radius: number): THREE.BufferGeometry {
  const tri = new THREE.Shape();
  tri.moveTo(-radius, -radius * 0.58);
  tri.lineTo(radius, -radius * 0.58);
  tri.lineTo(0, radius * 1.05);
  tri.closePath();

  const geo = new THREE.ExtrudeGeometry(tri, {
    depth: length,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.022,
    bevelThickness: 0.022,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Quiet Daylight Architectural Drafting Atelier for 〈Asterism Write〉 (Creator: 안성주, Resonant Light 2.0).
 *
 * Distinct paper/glass/aluminum materiality & interaction vocabulary:
 * - Mouse proximity lifts the upper-right corner of the cotton paper folios organically (vertex deformation!)
 * - Horizontal drag fans open the 5 cotton-rag editorial folios; releasing past threshold turns the page
 *   and switches the live official Asterism Write proof plate!
 * - Interactive faceted optical-glass drafting prism shifts refraction & caustic band with pointer angle!
 * - Clean Planar Reflection onto calm Porcelain-Sea-Glass water beneath.
 */
export class AsterismSculpture {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;
  public readonly interactiveMeshes: THREE.Object3D[] = [];

  private readonly rig = new THREE.Group();
  private readonly proofPlate = new THREE.Group();
  private readonly screenMat: THREE.MeshBasicMaterial;
  private readonly glassSheenMat: THREE.MeshBasicMaterial;
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly textureLoader: THREE.TextureLoader;

  private readonly folios: {
    group: THREE.Group;
    paper: DynamicPaperMesh;
    baseRotY: number;
    baseRotZ: number;
    baseZ: number;
    spring: SpringValue;
  }[] = [];

  private readonly prismMesh: THREE.Mesh;
  private readonly prismCausticMesh: THREE.Mesh;
  private readonly shadowPlane: THREE.Mesh;

  // Distinct lightweight paper physics vs. dense crystal glass physics
  private readonly cornerLiftSpring = new SpringValue(0, { stiffness: 155, damping: 15, mass: 0.45 });
  private readonly dragFanSpring = new SpringValue(0, { stiffness: 115, damping: 16, mass: 0.72 });
  private readonly prismSpring = new SpringValue(0, { stiffness: 90, damping: 14, mass: 1.25 });

  private dragFanAccum = 0;
  private lastDeformValue = -99;
  private pageTurnFlash = 0;

  constructor(materials: MaterialLibrary, textureLoader: THREE.TextureLoader) {
    this.textureLoader = textureLoader;
    this.group.name = 'AsterismSculpture';
    this.group.add(this.rig);

    // 1. Floating Ultra-Thin Brushed-Aluminum Architectural Proof Plate
    this.proofPlate.position.set(0.34, 0.22, 0.05);
    this.proofPlate.rotation.set(-0.04, 0.06, 0.0);
    this.rig.add(this.proofPlate);

    const chassis = new THREE.Mesh(
      new RoundedBoxGeometry(2.96, 2.02, 0.054, 4, 0.018),
      materials.brushedAluminum,
    );
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.proofPlate.add(chassis);

    const bezel = new THREE.Mesh(
      new RoundedBoxGeometry(2.86, 1.92, 0.06, 3, 0.01),
      materials.anodizedBasalt,
    );
    this.proofPlate.add(bezel);

    // Official Asterism Write screenshot (pure editorial crispness, zero distortion)
    const editorTex = this.loadTexture('/assets/projects/asterism-write/editor.webp');
    this.screenMat = new THREE.MeshBasicMaterial({ map: editorTex, toneMapped: false });
    const displayPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.86), this.screenMat);
    displayPlane.position.z = 0.033;
    displayPlane.userData = { sculpture: 'asterism', part: 'plate' };
    this.interactiveMeshes.push(displayPlane);
    this.proofPlate.add(displayPlane);

    // Subtle traveling daylight glass highlight sweep on proof switch
    this.glassSheenMat = new THREE.MeshBasicMaterial({
      color: 0xe6f4fb,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sheenPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.86), this.glassSheenMat);
    sheenPlane.position.z = 0.036;
    this.proofPlate.add(sheenPlane);

    // 4 precision machined corner registration pins
    const pinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.068, 14);
    pinGeo.rotateX(Math.PI / 2);
    const pinCoords: [number, number][] = [
      [-1.44, 0.96],
      [1.44, 0.96],
      [-1.44, -0.96],
      [1.44, -0.96],
    ];
    for (const [px, py] of pinCoords) {
      const pin = new THREE.Mesh(pinGeo, materials.machinedChrome);
      pin.position.set(px, py, 0.002);
      this.proofPlate.add(pin);
    }

    // 2. Five Cascading S-Curved Archival Cotton Folios with Interactive Corner Lift
    const paperStack = new THREE.Group();
    paperStack.position.set(-1.14, -0.12, 0.36);
    this.rig.add(paperStack);

    const folioConfigs: {
      mat: THREE.Material;
      pos: [number, number, number];
      rot: [number, number, number];
      size: [number, number];
      curl: number;
      interactive: boolean;
    }[] = [
      {
        mat: materials.archivalPaperGrid,
        pos: [-0.26, 0.14, -0.44],
        rot: [-0.06, 0.16, 0.11],
        size: [1.22, 1.66],
        curl: 0.72,
        interactive: false,
      },
      {
        mat: materials.archivalPaper,
        pos: [-0.14, 0.06, -0.22],
        rot: [-0.07, 0.22, 0.06],
        size: [1.22, 1.66],
        curl: 0.88,
        interactive: false,
      },
      {
        mat: materials.archivalPaperFormula,
        pos: [0.0, -0.02, 0.0],
        rot: [-0.08, 0.28, 0.01],
        size: [1.2, 1.62],
        curl: 1.05,
        interactive: true,
      },
      {
        mat: materials.archivalPaperManuscript,
        pos: [0.14, -0.08, 0.22],
        rot: [-0.09, 0.36, -0.04],
        size: [1.18, 1.58],
        curl: 1.2,
        interactive: true,
      },
      {
        mat: materials.archivalPaperGrid,
        pos: [2.58, 0.26, -0.78],
        rot: [-0.04, -0.18, -0.14],
        size: [1.06, 1.48],
        curl: 0.9,
        interactive: false,
      },
    ];

    folioConfigs.forEach((cfg, i) => {
      const fGroup = new THREE.Group();
      fGroup.position.set(...cfg.pos);
      fGroup.rotation.set(...cfg.rot);

      const paper = createDynamicPaperFolio(
        cfg.size[0],
        cfg.size[1],
        cfg.curl,
        i * 0.4,
        cfg.mat,
        cfg.interactive,
      );
      paper.mesh.userData = { sculpture: 'asterism', part: 'paper', index: i };
      this.interactiveMeshes.push(paper.mesh);
      fGroup.add(paper.mesh);

      paperStack.add(fGroup);
      this.folios.push({
        group: fGroup,
        paper,
        baseRotY: cfg.rot[1],
        baseRotZ: cfg.rot[2],
        baseZ: cfg.pos[2],
        spring: new SpringValue(0, { stiffness: 108, damping: 14, mass: 0.68 + i * 0.12 }),
      });
    });

    // 3. Architectural Matte Stone Plinth + Brushed Aluminum Drafting Scale + Faceted Optical Crystal Prism
    const stonePlinth = new THREE.Mesh(
      new RoundedBoxGeometry(2.68, 0.16, 0.88, 4, 0.022),
      materials.matteStudioStone,
    );
    stonePlinth.position.set(0.28, -1.16, 0.42);
    stonePlinth.receiveShadow = true;
    stonePlinth.castShadow = true;
    this.rig.add(stonePlinth);

    const scaleBar = new THREE.Mesh(
      new RoundedBoxGeometry(2.42, 0.042, 0.17, 3, 0.01),
      materials.brushedAluminum,
    );
    scaleBar.position.set(0.24, -1.06, 0.66);
    scaleBar.castShadow = true;
    scaleBar.receiveShadow = true;
    this.rig.add(scaleBar);

    const cobaltBar = new THREE.Mesh(
      new RoundedBoxGeometry(0.68, 0.015, 0.032, 2, 0.005),
      materials.anodizedIris,
    );
    cobaltBar.position.set(-0.56, -1.035, 0.66);
    this.rig.add(cobaltBar);

    // Sculpted Faceted Optical-Glass Drafting Prism
    this.prismMesh = new THREE.Mesh(
      createFacetedPrismGeometry(1.08, 0.24),
      materials.crystalPrismGlass,
    );
    this.prismMesh.position.set(0.76, -0.92, 0.56);
    this.prismMesh.rotation.set(0.0, -0.26, 0.0);
    this.prismMesh.castShadow = true;
    this.prismMesh.userData = { sculpture: 'asterism', part: 'prism' };
    this.interactiveMeshes.push(this.prismMesh);
    this.rig.add(this.prismMesh);

    // Subtle refracted daylight spectral caustic glint cast beside the crystal prism on the stone plinth
    const causticGeo = new THREE.PlaneGeometry(0.95, 0.26);
    causticGeo.rotateX(-Math.PI / 2);
    this.prismCausticMesh = new THREE.Mesh(
      causticGeo,
      new THREE.MeshBasicMaterial({
        color: 0xaad9f5,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.prismCausticMesh.position.set(0.72, -1.072, 0.42);
    this.rig.add(this.prismCausticMesh);

    const cobaltMarker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.068, 0.042, 28),
      materials.anodizedIris,
    );
    cobaltMarker.position.set(-0.74, -1.06, 0.36);
    cobaltMarker.castShadow = true;
    this.rig.add(cobaltMarker);

    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 3.8),
      new THREE.MeshBasicMaterial({
        map: materials.contactShadowTex,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = -1.26;
    this.group.add(this.shadowPlane);

    this.hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 2.9, 1.8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.userData = { sculpture: 'asterism', part: 'body' };
    this.group.add(this.hitMesh);
  }

  public setReflectionPass(isReflection: boolean): void {
    this.shadowPlane.visible = !isReflection;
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

  public setScreen(src: string): void {
    const tex = this.loadTexture(src);
    this.screenMat.map = tex;
    this.screenMat.needsUpdate = true;
    this.pageTurnFlash = 0.72;
    this.triggerPageFan();
  }

  public setPaperHoverProximity(amount: number): void {
    this.cornerLiftSpring.setTarget(THREE.MathUtils.clamp(amount, 0, 1));
  }

  public setDragFan(deltaNormX: number): void {
    this.dragFanAccum = THREE.MathUtils.clamp(this.dragFanAccum + deltaNormX * 1.45, -1.0, 1.0);
    this.dragFanSpring.setTarget(this.dragFanAccum);
  }

  /**
   * Ends drag and returns whether the drag distance exceeded the page-turn threshold (+1 next, -1 prev, 0 none).
   */
  public releaseDrag(): -1 | 0 | 1 {
    const turnDir: -1 | 0 | 1 =
      this.dragFanAccum > 0.26 ? 1 : this.dragFanAccum < -0.26 ? -1 : 0;
    this.dragFanAccum = 0;
    this.dragFanSpring.setTarget(0);
    return turnDir;
  }

  public triggerPrismPulse(): void {
    this.prismSpring.impulse(4.2);
  }

  public triggerPageFan(): void {
    this.cornerLiftSpring.impulse(3.2);
    this.folios.forEach((f, idx) => {
      const dir = idx === 4 ? -1.4 : (idx - 1.5) * 1.55 + 0.55;
      f.spring.impulse(dir);
    });
  }

  private deformInteractivePaper(paper: DynamicPaperMesh, liftAmount: number, elapsed: number): void {
    const pos = paper.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = paper.basePositions;
    const halfW = paper.width * 0.5;
    const halfH = paper.height * 0.5;

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const nx = bx / halfW; // -1..1
      const ny = by / halfH; // -1..1

      // Smooth natural upper-right & outer-edge corner lift when pointer hovers or turns page
      const cornerWeight = Math.pow(Math.max(0, (nx + 0.35) / 1.35), 1.6) *
        Math.pow(Math.max(0, (ny + 0.45) / 1.45), 1.5);
      const liftZ = cornerWeight * liftAmount * 0.34;
      const liftX = -cornerWeight * liftAmount * 0.06;
      const breeze = Math.sin(elapsed * 1.4 + nx * 2.1 + paper.phase) * 0.008 * Math.max(0, nx + 0.5);

      pos.setXYZ(i, bx + liftX, by, bz + liftZ + breeze);
    }
    pos.needsUpdate = true;
    paper.mesh.geometry.computeVertexNormals();
  }

  public update(
    dt: number,
    elapsed: number,
    pointer: PointerDynamics,
    presence: number,
    offsetX: number,
    offsetY: number,
    baseScale: number,
    reducedMotion: boolean,
  ): void {
    this.group.visible = presence > 0.04;
    if (!this.group.visible) return;

    const inv = 1 - presence;
    this.group.position.set(offsetX, offsetY - inv * 2.1, -inv * 1.8);
    this.group.scale.setScalar(baseScale * (0.84 + presence * 0.16));

    const baseYRot = offsetX < 0 ? 0.22 : 0.08;
    const dragVal = reducedMotion ? 0 : this.dragFanSpring.step(dt);
    const liftVal = reducedMotion ? 0 : this.cornerLiftSpring.step(dt);
    const prismVal = reducedMotion ? 0 : this.prismSpring.step(dt);

    this.rig.rotation.set(
      0.06 + pointer.heavyY.value * 0.1,
      baseYRot + pointer.heavyX.value * 0.2 + dragVal * 0.12 - inv * 0.32,
      -pointer.heavyX.value * 0.022,
    );

    // Proof plate floats gently with crisp architectural poise + glass sheen sweep on switch
    this.proofPlate.position.y = 0.22 + (reducedMotion ? 0 : Math.sin(elapsed * 0.92) * 0.028);
    this.pageTurnFlash *= Math.exp(-dt * 6.5);
    this.glassSheenMat.opacity = this.pageTurnFlash * 0.18;

    // Curved paper folios fan gracefully with spring physics & interactive drag/corner curl
    const needsDeform = !reducedMotion && Math.abs(liftVal - this.lastDeformValue) > 0.004;
    if (needsDeform) this.lastDeformValue = liftVal;

    this.folios.forEach((folio, idx) => {
      const sign = idx === 4 ? -1 : 1;
      const targetFan =
        sign *
        ((idx - 1.5) * (0.065 + pointer.energy.value * 0.12 + Math.abs(dragVal) * 0.24) +
          pointer.midX.value * 0.05 +
          dragVal * 0.18);
      folio.spring.setTarget(targetFan);
      const val = reducedMotion ? 0 : folio.spring.step(dt);
      const breathe = reducedMotion ? 0 : Math.sin(elapsed * 0.95 + idx * 0.72) * 0.018;

      folio.group.rotation.y = folio.baseRotY + val + breathe;
      folio.group.rotation.z = folio.baseRotZ + val * 0.15;
      folio.group.position.z = folio.baseZ + val * 0.18;

      if (folio.paper.isTopInteractive && needsDeform) {
        const sheetFactor = idx === 3 ? 1.0 : 0.55;
        this.deformInteractivePaper(folio.paper, (liftVal + Math.abs(dragVal) * 0.65) * sheetFactor, elapsed);
      }
    });

    // Optical crystal drafting prism shifts refraction & caustic band with pointer light angle
    this.prismMesh.rotation.y = -0.26 + pointer.lightX.value * 0.26 + prismVal * 0.45;
    this.prismMesh.rotation.z = pointer.lightY.value * 0.07 + prismVal * 0.08;

    this.prismCausticMesh.position.x = 0.72 - pointer.lightX.value * 0.16;
    const cMat = this.prismCausticMesh.material as THREE.MeshBasicMaterial;
    cMat.opacity = (0.2 + Math.abs(pointer.lightX.value) * 0.16 + Math.abs(prismVal) * 0.18) * presence;

    (this.shadowPlane.material as THREE.MeshBasicMaterial).opacity = 0.22 * presence;
  }

  public dispose(): void {
    this.screenMat.dispose();
    this.glassSheenMat.dispose();
    (this.prismCausticMesh.material as THREE.Material).dispose();
    for (const tex of this.textures.values()) tex.dispose();
  }
}
