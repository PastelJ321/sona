import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildValueNoise2D(size: number, grid: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const lattice = new Float32Array(grid * grid);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rand();

  const out = new Float32Array(size * size);
  const smooth = (t: number) => t * t * (3 - 2 * t);

  for (let y = 0; y < size; y++) {
    const gy = (y / size) * grid;
    const y0 = Math.floor(gy) % grid;
    const y1 = (y0 + 1) % grid;
    const ty = smooth(gy - Math.floor(gy));

    for (let x = 0; x < size; x++) {
      const gx = (x / size) * grid;
      const x0 = Math.floor(gx) % grid;
      const x1 = (x0 + 1) % grid;
      const tx = smooth(gx - Math.floor(gx));

      const v00 = lattice[y0 * grid + x0];
      const v10 = lattice[y0 * grid + x1];
      const v01 = lattice[y1 * grid + x0];
      const v11 = lattice[y1 * grid + x1];

      const a = v00 + (v10 - v00) * tx;
      const b = v01 + (v11 - v01) * tx;
      out[y * size + x] = a + (b - a) * ty;
    }
  }
  return out;
}

/**
 * Multi-Scale Architectural Mineral Limestone Heightfield (512px):
 * Separates macro geological bedding/masonry joints from meso travertine veins
 * and micro mineral pores — zero plastic smoothness, zero noisy RGB speckle.
 */
function generateMineralLimestoneMaps(size: number): {
  height: Float32Array;
  roughness: Float32Array;
  albedoMod: Float32Array;
} {
  const macro = buildValueNoise2D(size, 6, 3101);
  const meso = buildValueNoise2D(size, 20, 4721);
  const micro = buildValueNoise2D(size, 72, 8191);
  const pores = buildValueNoise2D(size, 140, 9973);

  const n = size * size;
  const height = new Float32Array(n);
  const roughness = new Float32Array(n);
  const albedoMod = new Float32Array(n);

  for (let y = 0; y < size; y++) {
    const ny = y / size;

    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const courseFrac = (ny * 2.0) % 1.0;
      const joint = courseFrac < 0.006 || courseFrac > 0.994 ? 0.08 : 0.0;

      // Gentle mineral travertine strata
      const warp = (macro[i] - 0.5) * 0.18 + (meso[i] - 0.5) * 0.06;
      const vein = Math.sin((ny * 8.0 + warp * 6.0) * Math.PI) * 0.5 + 0.5;

      // Tiny recessed mineral pores (thresholded so they read as stone cavities, not noise)
      const poreMask = pores[i] > 0.87 ? (pores[i] - 0.87) * 5.2 : 0.0;

      const h =
        0.54 +
        (macro[i] - 0.5) * 0.24 +
        (meso[i] - 0.5) * 0.16 +
        (micro[i] - 0.5) * 0.11 +
        (vein - 0.5) * 0.08 -
        poreMask * 0.32 -
        joint;

      height[i] = Math.max(0, Math.min(1, h));

      // Honed mineral matte roughness: broad variation 0.68..0.88 (pores & joints slightly rougher)
      roughness[i] = Math.max(
        0,
        Math.min(1, 0.72 + (1 - macro[i]) * 0.10 + (1 - micro[i]) * 0.06 + poreMask * 0.14 + joint * 0.2),
      );

      // Subtle warm mineral density shift (darker in veins, pores, and masonry reveals)
      albedoMod[i] = Math.max(
        0.72,
        Math.min(1.03, 0.95 + (macro[i] - 0.5) * 0.09 - (1 - vein) * 0.04 - poreMask * 0.10 - joint * 0.28),
      );
    }
  }

  return { height, roughness, albedoMod };
}

/**
 * Subtle Kiln-Fired Glazed Architectural Porcelain Heightfield (512px):
 * Long-wavelength hand-thrown ceramic undulation + ultra-fine glaze micro-ripple.
 */
function generateGlazedPorcelainHeight(size: number): Float32Array {
  const macro = buildValueNoise2D(size, 5, 6131);
  const fine = buildValueNoise2D(size, 28, 7417);
  const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.max(0, Math.min(1, 0.5 + (macro[i] - 0.5) * 0.34 + (fine[i] - 0.5) * 0.1));
  }
  return out;
}

/**
 * Ultra-Fine Continuous Directional Brushed Metal Maps (512px):
 * Pure horizontal machined satin hairlines with smooth long-wavelength rolling —
 * eliminates any diagonal/vertical grid tiling on curved surfaces or cylindrical pedestals.
 */
function generateBrushedMetalMaps(size: number): { height: Float32Array; roughness: Float32Array } {
  const rand = mulberry32(4207);
  const height = new Float32Array(size * size);
  const roughness = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const rowBase = (rand() - 0.5) * 0.28;
    const rowFine = (rand() - 0.5) * 0.12;
    const waveFreq = ((Math.floor(rand() * 3) + 1) * Math.PI * 2) / size; // Exact periodic tile!
    const phase = rand() * Math.PI * 2;
    const rowRough = (rand() - 0.5) * 0.06;

    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const longitudinal = Math.sin(x * waveFreq + phase) * 0.08;
      const micro = (rand() - 0.5) * 0.03;
      height[i] = Math.max(0, Math.min(1, 0.5 + rowBase + rowFine + longitudinal + micro));
      roughness[i] = Math.max(0.16, Math.min(0.34, 0.23 + rowRough + longitudinal * 0.18));
    }
  }
  return { height, roughness };
}

function buildNormalTextureFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; // Linear normal data!
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function buildLinearDataTexture(
  values: Float32Array,
  size: number,
  minVal: number,
  maxVal: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let i = 0; i < size * size; i++) {
    const clamped = Math.max(0, Math.min(1, values[i]));
    const v = Math.round((minVal + clamped * (maxVal - minVal)) * 255);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; // Linear roughness/data!
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function buildMineralAlbedoTexture(
  albedoMod: Float32Array,
  size: number,
  repeat: [number, number],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Neutral-warm stone modulation map multiplied cleanly by material.color in linear space
  for (let i = 0; i < size * size; i++) {
    const m = albedoMod[i];
    const idx = i * 4;
    data[idx] = Math.round(Math.min(255, 250 * m));
    data[idx + 1] = Math.round(Math.min(255, 246 * m));
    data[idx + 2] = Math.round(Math.min(255, 238 * m));
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; // sRGB Albedo!
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

/**
 * SONA 3.0 — Tactile Architectural Material Library ("RESONANT MATTER").
 *
 * Strictly distinguishes 5 real-world physical materials (legible even in grayscale):
 * - Material A1: Honed Mineral Limestone (true matte porous stone, 0 clearcoat, 0 iridescence)
 * - Material A2: Satin Glazed Porcelain (subtle architectural glaze distinct from raw stone)
 * - Material B1: Machined Brushed Titanium (directional anisotropic reflection, crisp bevel highlights)
 * - Material B2: Deep Anodized Petrol-Cobalt Metal (satin dyed metal interior cavity, zero rainbow gloss)
 * - Material C : True Optical Cast Prism Glass (real transmission, IOR 1.52, thickness, absorption & subtle dispersion)
 */
export class MaterialLibrary {
  private readonly textures: THREE.Texture[] = [];
  private readonly materials: THREE.Material[] = [];

  public readonly mineralLimestone: THREE.MeshPhysicalMaterial;
  public readonly glazedPorcelain: THREE.MeshPhysicalMaterial;
  public readonly brushedTitanium: THREE.MeshPhysicalMaterial;
  public readonly anodizedCavity: THREE.MeshPhysicalMaterial;
  public readonly opticalCastGlass: THREE.MeshPhysicalMaterial;
  public readonly opticalGlassReflProxy: THREE.MeshPhysicalMaterial;
  public readonly opticalCoreKernel: THREE.MeshPhysicalMaterial;

  constructor(isMobile = false) {
    const texSize = isMobile ? 256 : 512;

    const stoneMaps = generateMineralLimestoneMaps(texSize);
    const stoneNormal = buildNormalTextureFromHeight(stoneMaps.height, texSize, 1.35, [3, 2]);
    const stoneRough = buildLinearDataTexture(stoneMaps.roughness, texSize, 0.0, 1.0, [3, 2]);
    const stoneAlbedo = buildMineralAlbedoTexture(stoneMaps.albedoMod, texSize, [3, 2]);

    const porcHeight = generateGlazedPorcelainHeight(texSize);
    const porcNormal = buildNormalTextureFromHeight(porcHeight, texSize, 0.42, [2, 2]);
    const porcRough = buildLinearDataTexture(porcHeight, texSize, 0.34, 0.50, [2, 2]);

    const metalMaps = generateBrushedMetalMaps(texSize);
    const metalNormal = buildNormalTextureFromHeight(metalMaps.height, texSize, 0.72, [2, 2]);
    const metalRough = buildLinearDataTexture(metalMaps.roughness, texSize, 0.0, 1.0, [2, 2]);

    this.textures.push(
      stoneNormal,
      stoneRough,
      stoneAlbedo,
      porcNormal,
      porcRough,
      metalNormal,
      metalRough,
    );

    // MATERIAL A1 — Honed Mineral Limestone (zero plastic sheen/clearcoat/iridescence!)
    this.mineralLimestone = new THREE.MeshPhysicalMaterial({
      color: 0xece4d6,
      map: stoneAlbedo,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: stoneRough,
      normalMap: stoneNormal,
      normalScale: new THREE.Vector2(0.46, 0.46),
      clearcoat: 0.0,
      iridescence: 0.0,
      sheen: 0.0,
      envMapIntensity: 0.68,
    });

    // MATERIAL A2 — Architectural Glazed Porcelain (distinct tactile sheen vs raw stone)
    this.glazedPorcelain = new THREE.MeshPhysicalMaterial({
      color: 0xf3eee4,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: porcRough,
      normalMap: porcNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
      iridescence: 0.0,
      sheen: 0.0,
      envMapIntensity: 0.85,
    });

    // MATERIAL B1 — Machined Brushed Titanium (directional anisotropic bevel highlights)
    this.brushedTitanium = new THREE.MeshPhysicalMaterial({
      color: 0xc8cdcc,
      metalness: 0.94,
      roughness: 1.0,
      roughnessMap: metalRough,
      normalMap: metalNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      anisotropy: 0.82,
      anisotropyRotation: 0.0,
      clearcoat: 0.0,
      iridescence: 0.0,
      envMapIntensity: 1.26,
    });

    // MATERIAL B2 — Deep Anodized Petrol-Cobalt Cavity Metal (dyed brushed metal, zero tiling artifacts)
    this.anodizedCavity = new THREE.MeshPhysicalMaterial({
      color: 0x1b4357,
      metalness: 0.86,
      roughness: 1.0,
      roughnessMap: metalRough,
      normalMap: metalNormal,
      normalScale: new THREE.Vector2(0.08, 0.08),
      anisotropy: 0.56,
      clearcoat: 0.12,
      clearcoatRoughness: 0.22,
      iridescence: 0.0,
      envMapIntensity: 1.24,
    });

    // MATERIAL C — True Cast Optical Prism Glass (calibrated IOR 1.24 & thickness 0.42 -> crisp pure lensing)
    this.opticalCastGlass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.025,
      transmission: isMobile ? 0.90 : 0.96,
      ior: 1.24,
      thickness: 0.42,
      attenuationColor: new THREE.Color(0xd8ecf6),
      attenuationDistance: 4.4,
      dispersion: isMobile ? 0.0 : 0.22,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xf6f9fc),
      clearcoat: 0.26,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.52,
    });

    // Fast reflection-pass proxy for the optical prism (prevents expensive nested transmission passes!)
    this.opticalGlassReflProxy = new THREE.MeshPhysicalMaterial({
      color: 0xc5dce7,
      metalness: 0.18,
      roughness: 0.06,
      transparent: true,
      opacity: 0.52,
      envMapIntensity: 1.6,
    });

    // MATERIAL C2 — Sculpted Amber-Copper Resonance Kernel suspended inside the glass prism
    this.opticalCoreKernel = new THREE.MeshPhysicalMaterial({
      color: 0xd69a45,
      emissive: new THREE.Color(0xd69a45),
      emissiveIntensity: 0.9,
      metalness: 0.62,
      roughness: 0.24,
      envMapIntensity: 1.2,
    });

    this.materials.push(
      this.mineralLimestone,
      this.glazedPorcelain,
      this.brushedTitanium,
      this.anodizedCavity,
      this.opticalCastGlass,
      this.opticalGlassReflProxy,
      this.opticalCoreKernel,
    );
  }

  public dispose(): void {
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}
