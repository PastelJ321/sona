import * as THREE from 'three';

export interface StudioEnvTextures {
  luminousDaylight: THREE.WebGLRenderTarget;
  chromaticPulse: THREE.WebGLRenderTarget;
  quietPorcelain: THREE.WebGLRenderTarget;
  dispose: () => void;
}

/**
 * Architectural Gallery PMREM Environment Rigs for SONA's Unified Sculptural World.
 * Three related chromatic states of ONE light studio:
 * - luminousDaylight: Warm Peach skylight + Blush Rose & Sky Reflection windows + Deep Ocean contrast flags
 * - chromaticPulse: Deep Cobalt studio + Vibrant Pink, Electric Mint & Sun Yellow architectural rim strips
 * - quietPorcelain: Crisp natural north-window daylight + Sea Glass bounce + Ocean shadow flags
 */
export function buildStudioEnvironments(renderer: THREE.WebGLRenderer): StudioEnvTextures {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildRig = (mode: 'luminous' | 'chromatic' | 'porcelain'): THREE.WebGLRenderTarget => {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(
      mode === 'luminous' ? '#7E98BC' : mode === 'chromatic' ? '#10173B' : '#B5C8D6',
    );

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

    if (mode === 'luminous') {
      addPanel(0xfff4e6, 4.2, [13, 4.8], [4.8, 11.5, 4.5]);
      addPanel(0xf5a698, 3.2, [11, 8.5], [-11.5, 2.8, 5.5]);
      addPanel(0x74b8f4, 3.9, [9.5, 12], [11.5, 5.0, 4.8]);
      addPanel(0xcca6f0, 3.3, [14, 4.6], [-1, 6.2, -11.5]);
      // Deep Ocean architectural negative-fill panels sculpt real weight into stoneware & titanium
      addPanel(0x11233e, 0.36, [9.0, 14], [-8.8, -1.5, -5.6]);
      addPanel(0x163054, 0.46, [8.0, 12], [8.5, -4.0, -5.0]);
      addPanel(0x1d3452, 0.55, [6.5, 9.0], [0.5, 2.5, 11.5]);
      addPanel(0x88c8c0, 2.0, [24, 24], [0, -10.5, 0]);
    } else if (mode === 'chromatic') {
      addPanel(0xfff4e8, 4.0, [14, 4.8], [1.5, 11.0, 4.0]);
      addPanel(0xff5fa8, 4.0, [10, 11.5], [-10.8, 3.8, 6.8]);
      addPanel(0x4ef2c6, 3.7, [8.5, 11.5], [11.2, 2.8, 5.2]);
      addPanel(0xffd23f, 3.9, [14.5, 3.8], [0, 7.0, -10.5]);
      addPanel(0x090f2e, 0.38, [10, 14], [-6, -2, -8]);
      addPanel(0x152052, 1.0, [26, 26], [0, -10, 0]);
    } else {
      addPanel(0xfffcf5, 4.1, [14, 6.2], [-6.5, 10.5, 5.5]);
      addPanel(0x96c6ec, 3.1, [10, 11], [11.5, 5.5, 4.0]);
      addPanel(0xb4ddd6, 2.5, [13, 6], [0, 5.5, -11.5]);
      // Crisp ocean negative-fill defines carved porcelain chamfers and titanium rails
      addPanel(0x172b45, 0.38, [8.0, 13], [8.5, -1.5, -6.0]);
      addPanel(0x233f60, 0.48, [7.0, 11], [-9.5, -2.5, -4.5]);
      addPanel(0xf0e8dc, 1.75, [24, 24], [0, -10.5, 0]);
    }

    const rt = pmrem.fromScene(envScene, 0.022);

    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });

    return rt;
  };

  const luminousDaylight = buildRig('luminous');
  const chromaticPulse = buildRig('chromatic');
  const quietPorcelain = buildRig('porcelain');
  pmrem.dispose();

  return {
    luminousDaylight,
    chromaticPulse,
    quietPorcelain,
    dispose: () => {
      luminousDaylight.dispose();
      chromaticPulse.dispose();
      quietPorcelain.dispose();
    },
  };
}
