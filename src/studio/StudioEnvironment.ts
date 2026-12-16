import * as THREE from 'three';

export interface StudioEnvTextures {
  architectural: THREE.WebGLRenderTarget;
  dispose: () => void;
}

/**
 * High-Contrast Architectural Studio PMREM Environment Rig — SONA 3.0 (Resonant Matter).
 *
 * Key Upgrade over 2.0:
 * - Eliminates abrupt mid-scroll PMREM texture swapping (zero sudden reflection popping!)
 * - Eliminates competing neon RGB panels (pink/mint/yellow)
 * - Uses ONE calibrated museum-grade architectural softbox + deep negative-fill studio rig,
 *   paired with continuous linear-space 6-role direct lighting, dynamic optical core radiance,
 *   and subtle environmentRotation coupling for buttery continuous specular transitions.
 */
export function buildStudioEnvironments(renderer: THREE.WebGLRenderer): StudioEnvTextures {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Deep calibrated slate-mineral surround so metallic reflections carry genuine value depth
  envScene.background = new THREE.Color('#1B2B36');

  const addPanel = (
    colorHex: number,
    intensity: number,
    size: [number, number],
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0],
  ) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // 1. Primary Warm Overhead Architectural Skylight Strip (sculpts long specular glide on titanium & glass)
  addPanel(0xfff1dc, 5.4, [14, 3.6], [5.8, 11.2, 4.2]);

  // 2. Crisp Cool North-Window Side Softbox (warm/cool temperature separation on brushed metal)
  addPanel(0xbdd7e6, 3.4, [7.5, 11.5], [-12.0, 4.5, 4.8]);

  // 3. Controlled Grazing Horizon Rim Strip (defines optical glass Fresnel & beveled rebates)
  addPanel(0xf3dba5, 3.8, [16, 2.2], [1.5, 5.2, -12.0]);

  // 4. Secondary Glacial-Silver Catch-Light (razor edge highlight on chamfered stone/metal)
  addPanel(0xdbe8f0, 2.9, [3.2, 10.0], [11.5, 3.2, -2.5]);

  // 5. Architectural Negative-Fill Flags (essential! Without dark flags, metals & glass look milky/plastic)
  addPanel(0x070d12, 0.14, [11.0, 14.0], [-7.8, -1.0, -7.2]);
  addPanel(0x081118, 0.16, [10.0, 13.0], [8.5, -2.2, -6.4]);
  addPanel(0x0a141c, 0.22, [8.5, 9.5], [0.0, 1.8, 12.2]);

  // 6. Petrol-Slate Water Basin Floor Bounce
  addPanel(0x22414f, 1.15, [28, 28], [0, -10.5, 0]);

  const architectural = pmrem.fromScene(envScene, 0.025);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  return {
    architectural,
    dispose: () => {
      architectural.dispose();
    },
  };
}
