import * as THREE from 'three';

export interface StudioEnvTextures {
  luminousDaylight: THREE.WebGLRenderTarget;
  chromaticTwilight: THREE.WebGLRenderTarget;
  dispose: () => void;
}

/**
 * Virtual Daylight & Chromatic Optical Studio Lightformer Rigs (RESONANT LIGHT v2).
 * Balances luminous Warm Rose, Sky Reflection, and Lavender softboxes with deliberate
 * Deep Ocean contrast flags so pearlescent glass and optical membranes read sculpturally
 * instead of flattening into pale white.
 */
export function buildStudioEnvironments(renderer: THREE.WebGLRenderer): StudioEnvTextures {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildRig = (mode: 'luminous' | 'chromatic'): THREE.WebGLRenderTarget => {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(mode === 'luminous' ? '#8CA8C8' : '#131A40');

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
      // Sculpted overhead warm ivory key strip
      addPanel(0xfff6eb, 3.6, [14, 5.5], [3, 11, 4]);
      // Rich Warm Rose & Peach wrap card (left)
      addPanel(0xf2a796, 3.2, [11, 9], [-11, 2.5, 6]);
      // Luminous Sky Blue window reflector (right-upper)
      addPanel(0x78b9ef, 3.5, [9, 12], [11, 4.5, 5]);
      // Lavender Mist rear rim strip
      addPanel(0xc8a4ec, 3.2, [14, 5], [0, 6.0, -11]);
      // Deep Ocean Blue architectural dark-contrast bands (gives optical glass & pearl jewel-like depth!)
      addPanel(0x162d4d, 0.55, [7.5, 13], [-8, -2, -6]);
      addPanel(0x1d3b63, 0.65, [6.5, 10], [8, -4.5, -5]);
      // Sea Glass shallow water bounce from below
      addPanel(0x7ec4bc, 1.9, [22, 22], [0, -10, 0]);
    } else {
      // Vibrant Chromatic Pulse Studio for 〈서준이네 오락실〉
      addPanel(0xfff4e6, 3.8, [16, 5.5], [0, 10.5, 3.5]);
      addPanel(0xff62ac, 3.6, [9, 11], [-10.5, 3.5, 7]);
      addPanel(0x4deac0, 3.2, [8, 11], [11, 2.5, 5]);
      addPanel(0xffd23f, 3.4, [14, 3.5], [0, 6.8, -10.5]);
      addPanel(0x16204d, 1.1, [26, 26], [0, -10, 0]);
    }

    const rt = pmrem.fromScene(envScene, 0.024);

    envScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        (obj.material as THREE.Material).dispose();
      }
    });

    return rt;
  };

  const luminousDaylight = buildRig('luminous');
  const chromaticTwilight = buildRig('chromatic');
  pmrem.dispose();

  return {
    luminousDaylight,
    chromaticTwilight,
    dispose: () => {
      luminousDaylight.dispose();
      chromaticTwilight.dispose();
    },
  };
}
