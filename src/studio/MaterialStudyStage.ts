import * as THREE from 'three';
import type { MaterialLibrary } from './MaterialLibrary';

/**
 * Diagnostic Material Study Stage (`?studio=material&light=neutral|warm|cool|chromatic|lowkey|directional`).
 * Cycle 2 Refined:
 * - Upgraded 05 Cast Optical Glass specimen to match the 64-segment smooth bi-convex lens
 * - High-segment (64) cylindrical plinths with smooth cap shading (eliminates vertical specular banding)
 * - Clean rounded architectural specimen forms demonstrating all 5 tactile materials side-by-side
 */
export class MaterialStudyStage {
  public readonly group = new THREE.Group();
  private readonly specimens: THREE.Object3D[] = [];
  private readonly prismMesh: THREE.Mesh;
  private readonly materials: MaterialLibrary;

  constructor(materials: MaterialLibrary) {
    this.materials = materials;
    this.group.name = 'MaterialStudyStage';

    const plinthGeo = new THREE.CylinderGeometry(0.54, 0.62, 1.35, 64);
    const sphereGeo = new THREE.SphereGeometry(0.46, 64, 48);
    const metalDiscGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.54, 64);
    metalDiscGeo.rotateZ(0.28);

    const buildSmoothOpticalLens = () => {
      const pts: THREE.Vector2[] = [];
      const steps = 32;
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI;
        pts.push(new THREE.Vector2(Math.max(0.001, Math.sin(theta) * 0.48), -Math.cos(theta) * 0.36));
      }
      const geo = new THREE.LatheGeometry(pts, 64);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    const xs = [-2.7, -1.35, 0.0, 1.35, 2.7];

    // 1. Honed Mineral Limestone (raw matte porous architectural stone)
    const g1 = new THREE.Group();
    const p1 = new THREE.Mesh(plinthGeo, materials.mineralLimestone);
    p1.position.y = -0.3;
    p1.castShadow = true;
    p1.receiveShadow = true;
    const s1 = new THREE.Mesh(sphereGeo, materials.mineralLimestone);
    s1.position.y = 0.88;
    s1.castShadow = true;
    s1.receiveShadow = true;
    g1.add(p1, s1);
    g1.position.set(xs[0], 0, 0);
    this.group.add(g1);
    this.specimens.push(s1);

    // 2. Satin Glazed Porcelain (distinct architectural ceramic glaze sheen)
    const g2 = new THREE.Group();
    const p2 = new THREE.Mesh(plinthGeo, materials.glazedPorcelain);
    p2.position.y = -0.3;
    p2.castShadow = true;
    p2.receiveShadow = true;
    const s2 = new THREE.Mesh(sphereGeo, materials.glazedPorcelain);
    s2.position.y = 0.88;
    s2.castShadow = true;
    s2.receiveShadow = true;
    g2.add(p2, s2);
    g2.position.set(xs[1], 0, 0);
    this.group.add(g2);
    this.specimens.push(s2);

    // 3. Machined Brushed Titanium (directional anisotropic reflection)
    const g3 = new THREE.Group();
    const p3 = new THREE.Mesh(plinthGeo, materials.mineralLimestone);
    p3.position.y = -0.3;
    p3.castShadow = true;
    p3.receiveShadow = true;
    const s3 = new THREE.Mesh(sphereGeo, materials.brushedTitanium);
    s3.position.y = 0.88;
    s3.castShadow = true;
    s3.receiveShadow = true;
    g3.add(p3, s3);
    g3.position.set(xs[2], 0, 0);
    this.group.add(g3);
    this.specimens.push(s3);

    // 4. Deep Anodized Petrol-Cobalt Metal (dyed machined metal interior)
    const g4 = new THREE.Group();
    const p4 = new THREE.Mesh(plinthGeo, materials.mineralLimestone);
    p4.position.y = -0.3;
    p4.castShadow = true;
    p4.receiveShadow = true;
    const s4 = new THREE.Mesh(metalDiscGeo, materials.anodizedCavity);
    s4.position.y = 0.88;
    s4.castShadow = true;
    s4.receiveShadow = true;
    g4.add(p4, s4);
    g4.position.set(xs[3], 0, 0);
    this.group.add(g4);
    this.specimens.push(s4);

    // 5. Optically Polished Bi-Convex Cast Optical Glass + Embedded Amber Resonance Kernel
    const g5 = new THREE.Group();
    const p5 = new THREE.Mesh(plinthGeo, materials.mineralLimestone);
    p5.position.y = -0.3;
    p5.castShadow = true;
    p5.receiveShadow = true;
    const prism = new THREE.Mesh(buildSmoothOpticalLens(), materials.opticalCastGlass);
    prism.position.y = 0.88;
    const kernel = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 32, 24),
      materials.opticalCoreKernel,
    );
    kernel.position.y = 0.88;
    g5.add(p5, prism, kernel);
    g5.position.set(xs[4], 0, 0);
    this.group.add(g5);
    this.prismMesh = prism;
    this.specimens.push(prism);
  }

  public setReflectionPassMode(isReflectionPass: boolean): void {
    this.prismMesh.material = isReflectionPass
      ? this.materials.opticalGlassReflProxy
      : this.materials.opticalCastGlass;
  }

  public update(elapsed: number, waterPlaneY: number): void {
    this.group.position.set(0, waterPlaneY + 0.15, -0.6);
    for (let i = 0; i < this.specimens.length; i++) {
      this.specimens[i].rotation.y = elapsed * 0.25 + i * 0.42;
    }
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
    });
  }
}
