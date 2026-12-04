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

function buildNormalTextureFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  repeat: [number, number] = [1, 1],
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
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function buildGrayTexture(
  values: Float32Array,
  size: number,
  minVal: number,
  maxVal: number,
  repeat: [number, number] = [1, 1],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let i = 0; i < size * size; i++) {
    const v = Math.round((minVal + values[i] * (maxVal - minVal)) * 255);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  return tex;
}

function generateBrushedMetalHeight(size: number): Float32Array {
  const rand = mulberry32(4201);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const rowBase = (rand() - 0.5) * 0.42;
    const fineFreq = 0.08 + rand() * 0.16;
    const phase = rand() * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const micro = (rand() - 0.5) * 0.14;
      const streak = Math.sin(x * fineFreq + phase) * 0.22;
      height[y * size + x] = Math.max(0, Math.min(1, 0.5 + rowBase + streak + micro));
    }
  }
  return height;
}

/**
 * Multi-octave mineral stoneware micro-relief heightfield.
 * Gives ceramic-stone sculptural arches tactile architectural weight instead of flat plastic CG shading.
 */
function generateMineralStoneHeight(size: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const raw = new Float32Array(size * size);
  for (let i = 0; i < raw.length; i++) raw[i] = rand();

  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        const wy = (y + dy + size) % size;
        for (let dx = -2; dx <= 2; dx++) {
          const wx = (x + dx + size) % size;
          const w = dx === 0 && dy === 0 ? 4 : Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? 2 : 1;
          sum += raw[wy * size + wx] * w;
        }
      }
      // Subtle horizontal mineral striation layered with fine tactile grain
      const vein = Math.sin((y / size) * Math.PI * 10 + Math.sin((x / size) * Math.PI * 4) * 0.7) * 0.08;
      const fine = (raw[y * size + x] - 0.5) * 0.16;
      out[y * size + x] = Math.max(0, Math.min(1, sum / 36 + vein + fine));
    }
  }
  return out;
}

/**
 * Unified Architectural Material Library for SONA's Shared Sculptural World.
 * Pure sculptural materials only (carved ceramic-stone, brushed titanium, deep-ocean anodized metal,
 * optical crystal core) — zero literal plastic arcade toys or paper-prop materials.
 */
export class MaterialLibrary {
  private readonly textures: THREE.Texture[] = [];
  private readonly materials: THREE.Material[] = [];

  public readonly sculpturalCeramicPrimary: THREE.MeshPhysicalMaterial;
  public readonly sculpturalCeramicCounter: THREE.MeshPhysicalMaterial;
  public readonly brushedTitaniumSpine: THREE.MeshPhysicalMaterial;
  public readonly deepOceanMetalRing: THREE.MeshPhysicalMaterial;
  public readonly opticalCrystalLens: THREE.MeshPhysicalMaterial;

  constructor() {
    const texSize = 256;
    const brushedH = generateBrushedMetalHeight(texSize);
    const stoneH = generateMineralStoneHeight(texSize, 9103);

    const brushedNormal = buildNormalTextureFromHeight(brushedH, texSize, 1.55, [3, 2]);
    const brushedRough = buildGrayTexture(brushedH, texSize, 0.12, 0.28, [3, 2]);

    const stoneNormal = buildNormalTextureFromHeight(stoneH, texSize, 0.55, [5, 3]);
    const stoneRough = buildGrayTexture(stoneH, texSize, 0.24, 0.44, [5, 3]);

    this.textures.push(brushedNormal, brushedRough, stoneNormal, stoneRough);

    // 1. Primary Carved Ceramic-Stone Mass (architectural travertine-porcelain with subtle glaze sheen)
    this.sculpturalCeramicPrimary = new THREE.MeshPhysicalMaterial({
      color: 0xebe2dc,
      metalness: 0.06,
      roughness: 1.0,
      roughnessMap: stoneRough,
      normalMap: stoneNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      clearcoat: 0.42,
      clearcoatRoughness: 0.16,
      iridescence: 0.32,
      iridescenceIOR: 1.38,
      iridescenceThicknessRange: [180, 420],
      sheen: 0.52,
      sheenColor: new THREE.Color(0xf6c9be),
      sheenRoughness: 0.42,
      envMapIntensity: 1.32,
    });

    // 2. Counter-Arch Mineral Stone-Ceramic (cooler sculptural complement for tonal hierarchy)
    this.sculpturalCeramicCounter = new THREE.MeshPhysicalMaterial({
      color: 0xd8e0ec,
      metalness: 0.1,
      roughness: 1.0,
      roughnessMap: stoneRough,
      normalMap: stoneNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      clearcoat: 0.48,
      clearcoatRoughness: 0.14,
      iridescence: 0.42,
      iridescenceIOR: 1.4,
      iridescenceThicknessRange: [210, 480],
      sheen: 0.48,
      sheenColor: new THREE.Color(0xb8d9f5),
      sheenRoughness: 0.38,
      envMapIntensity: 1.38,
    });

    // 3. Machined Brushed Champagne-Titanium Spines & Architectural Rails
    this.brushedTitaniumSpine = new THREE.MeshPhysicalMaterial({
      color: 0xe6ebf3,
      metalness: 0.94,
      roughness: 1.0,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      anisotropy: 0.85,
      clearcoat: 0.36,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.55,
    });

    // 4. Deep-Ocean Anodized Architectural Metal (Phase Rings & Horizon Spine Accents)
    this.deepOceanMetalRing = new THREE.MeshPhysicalMaterial({
      color: 0x1e3f6b,
      metalness: 0.88,
      roughness: 0.16,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.2, 0.2),
      iridescence: 0.78,
      iridescenceIOR: 1.46,
      iridescenceThicknessRange: [220, 520],
      clearcoat: 0.85,
      clearcoatRoughness: 0.07,
      envMapIntensity: 1.52,
    });

    // 5. Layered Refractive Optical Crystal Lens Core
    this.opticalCrystalLens = new THREE.MeshPhysicalMaterial({
      color: 0xe0eef9,
      metalness: 0.24,
      roughness: 0.045,
      iridescence: 1.0,
      iridescenceIOR: 1.52,
      iridescenceThicknessRange: [240, 580],
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xf6c9be),
      envMapIntensity: 1.85,
    });

    this.materials.push(
      this.sculpturalCeramicPrimary,
      this.sculpturalCeramicCounter,
      this.brushedTitaniumSpine,
      this.deepOceanMetalRing,
      this.opticalCrystalLens,
    );
  }

  public dispose(): void {
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}
