import * as THREE from 'three';

export interface StudioEnvTextures {
  luminousDaylight: THREE.WebGLRenderTarget;
  chromaticTwilight: THREE.WebGLRenderTarget;
  quietPorcelain: THREE.WebGLRenderTarget;
  dispose: () => void;
}

/**
 * Virtual Architectural Daylight, Chromatic Pulse, and Quiet Porcelain PMREM Rigs (Resonant Light 2.0).
 * Pairs sculpted warm/cool architectural skylight windows with deliberate dark contrast flags
 * so ceramic, optical glass, brushed aluminum, and lacquered acrylics hold crisp dimensional gradients.
 */
export function buildStudioEnvironments(renderer: THREE.WebGLRenderer): StudioEnvTextures {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildRig = (mode: 'luminous' | 'chromatic' | 'porcelain'): THREE.WebGLRenderTarget => {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(
      mode === 'luminous' ? '#7E98BA' : mode === 'chromatic' ? '#10163A' : '#B8C8D4',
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
      // Focused architectural skylight strip (Warm Ivory-Apricot key)
      addPanel(0xfff5e9, 4.1, [12, 4.8], [4.5, 11.5, 4.5]);
      // Soft Blush-Rose gallery wall bounce (left)
      addPanel(0xf3a899, 3.1, [11, 8.5], [-11.5, 2.8, 5.5]);
      // Crisp Sky Reflection window (right-upper)
      addPanel(0x78b9f2, 3.8, [9.5, 12], [11.5, 5.0, 4.8]);
      // Lavender Mist rear silhouette rim
      addPanel(0xc8a4ee, 3.3, [14, 4.6], [-1, 6.2, -11.5]);
      // Deliberate Deep Ocean negative-fill flags carve crisp sculptural curves in ceramic & glass
      addPanel(0x132642, 0.42, [8.5, 14], [-8.5, -1.5, -5.8]);
      addPanel(0x193458, 0.52, [7.5, 12], [8.2, -4.0, -5.2]);
      addPanel(0x1f3654, 0.65, [6.0, 9.0], [0.5, 2.5, 11.5]);
      // Shallow Sea Glass water bounce from below
      addPanel(0x88c8c0, 2.0, [24, 24], [0, -10.5, 0]);
    } else if (mode === 'chromatic') {
      // Vibrant Chromatic Pulse Studio for 〈서준이네 오락실〉
      addPanel(0xfff6ea, 4.2, [15, 5.0], [1, 10.8, 3.8]);
      addPanel(0xff5fa8, 3.9, [9.5, 11.5], [-10.8, 3.8, 6.8]);
      addPanel(0x4ef2c6, 3.6, [8.5, 11.5], [11.2, 2.8, 5.2]);
      addPanel(0xffd23f, 3.8, [14.5, 3.6], [0, 7.0, -10.5]);
      // Deep Cobalt shadow cavities keep glossy indigo cabinet dramatic
      addPanel(0x0b1030, 0.5, [10, 14], [-6, -2, -8]);
      addPanel(0x152052, 1.0, [26, 26], [0, -10, 0]);
    } else {
      // Quiet Daylight Print Atelier for 〈Asterism Write〉 (crisp natural raking north-light)
      addPanel(0xfffcf6, 4.0, [14, 6.5], [-6.5, 10.5, 5.5]);
      addPanel(0x9bc7ea, 3.0, [10, 11], [11.5, 5.5, 4.0]);
      addPanel(0xb6ddd7, 2.4, [13, 6], [0, 5.5, -11.5]);
      // Architectural charcoal-ocean negative-fill flags give brushed aluminum & crystal prism sharp facets!
      addPanel(0x1a2e47, 0.45, [7.5, 13], [8.5, -1.5, -6.0]);
      addPanel(0x284363, 0.55, [6.5, 11], [-9.5, -2.5, -4.5]);
      addPanel(0xefe8dc, 1.75, [24, 24], [0, -10.5, 0]);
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
  const chromaticTwilight = buildRig('chromatic');
  const quietPorcelain = buildRig('porcelain');
  pmrem.dispose();

  return {
    luminousDaylight,
    chromaticTwilight,
    quietPorcelain,
    dispose: () => {
      luminousDaylight.dispose();
      chromaticTwilight.dispose();
      quietPorcelain.dispose();
    },
  };
}
