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

function generateBrushedHeight(size: number): Float32Array {
  const rand = mulberry32(4201);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const rowBase = (rand() - 0.5) * 0.45;
    const fineFreq = 0.08 + rand() * 0.14;
    const phase = rand() * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const micro = (rand() - 0.5) * 0.15;
      const streak = Math.sin(x * fineFreq + phase) * 0.2;
      height[y * size + x] = Math.max(0, Math.min(1, 0.5 + rowBase + streak + micro));
    }
  }
  return height;
}

function generateMicroGrainHeight(size: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  const raw = new Float32Array(size * size);
  for (let i = 0; i < raw.length; i++) raw[i] = rand();
  const out = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const wy = (y + dy + size) % size;
        for (let dx = -1; dx <= 1; dx++) {
          const wx = (x + dx + size) % size;
          sum += raw[wy * size + wx];
        }
      }
      out[y * size + x] = sum / 9;
    }
  }
  return out;
}

/**
 * Generates high-contrast, tactile cotton-rag archival paper textures with subtle deckle-edge
 * vignette so every individual paper folio separates crisply against Porcelain daylight.
 */
function createEditorialFolioTexture(variant: 'grid' | 'manuscript' | 'formula'): THREE.CanvasTexture {
  const w = 512;
  const h = 680;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm tactile museum cotton rag base (richer than background so sheets read cleanly!)
  ctx.fillStyle = '#F7F1E6';
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain
  const rand = mulberry32(variant === 'grid' ? 771 : variant === 'manuscript' ? 882 : 993);
  for (let i = 0; i < 2200; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const alpha = 0.02 + rand() * 0.032;
    ctx.fillStyle = rand() > 0.5 ? `rgba(118,105,88,${alpha})` : `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, y, 2 + rand() * 5, 1);
  }

  // Crisp subtle outer edge shading gives physical paper thickness against bright sky
  const edgeGrad = ctx.createLinearGradient(0, 0, w, h);
  edgeGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
  edgeGrad.addColorStop(0.7, 'rgba(23,37,54,0.0)');
  edgeGrad.addColorStop(1, 'rgba(39,75,121,0.075)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(23, 37, 54, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

  ctx.strokeStyle = 'rgba(23, 37, 54, 0.14)';
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 44, w - 80, h - 88);

  // Editorial header register mark
  ctx.fillStyle = '#274B79';
  ctx.fillRect(58, 68, 76, 5);
  ctx.fillStyle = 'rgba(23, 37, 54, 0.62)';
  ctx.font = '600 13px monospace';
  ctx.fillText(
    variant === 'manuscript' ? 'ASTW · 01' : variant === 'formula' ? 'PDF · NOTE' : 'GRID · A4',
    w - 140,
    76,
  );

  if (variant === 'manuscript') {
    ctx.fillStyle = '#172536';
    ctx.fillRect(58, 108, 240, 12);
    ctx.fillStyle = 'rgba(23, 37, 54, 0.28)';
    for (let i = 0; i < 11; i++) {
      const y = 148 + i * 24;
      const lineW = i === 4 || i === 10 ? 248 : 380;
      ctx.fillRect(58, y, lineW, 3.5);
    }
    ctx.fillStyle = 'rgba(184, 217, 245, 0.35)';
    ctx.fillRect(58, 438, 394, 38);
    ctx.strokeStyle = 'rgba(39, 75, 121, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(58, 438, 394, 144);
    ctx.beginPath();
    ctx.moveTo(58, 476);
    ctx.lineTo(452, 476);
    ctx.moveTo(190, 438);
    ctx.lineTo(190, 582);
    ctx.moveTo(322, 438);
    ctx.lineTo(322, 582);
    ctx.stroke();
  } else if (variant === 'formula') {
    ctx.fillStyle = 'rgba(184, 217, 245, 0.52)';
    ctx.fillRect(58, 132, 356, 38);
    ctx.fillStyle = '#274B79';
    ctx.fillRect(58, 132, 5, 38);

    // Subtle yellow highlighter annotation strip (PDF pen & highlighter feel)
    ctx.fillStyle = 'rgba(246, 201, 190, 0.52)';
    ctx.fillRect(58, 266, 260, 18);

    ctx.strokeStyle = 'rgba(23, 37, 54, 0.16)';
    for (let row = 0; row < 12; row++) {
      const y = 210 + row * 30;
      ctx.beginPath();
      ctx.moveTo(58, y);
      ctx.lineTo(w - 58, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(39, 75, 121, 0.85)';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(84, 354);
    ctx.bezierCurveTo(160, 304, 248, 412, 376, 322);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(39, 75, 121, 0.24)';
    for (let gy = 110; gy < h - 70; gy += 28) {
      for (let gx = 64; gx < w - 58; gx += 28) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
    ctx.strokeStyle = 'rgba(39, 75, 121, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(92, 166, 328, 224);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(23, 37, 54, 0.45)');
  grad.addColorStop(0.45, 'rgba(23, 37, 54, 0.18)');
  grad.addColorStop(1, 'rgba(23, 37, 54, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MaterialLibrary {
  private readonly textures: THREE.Texture[] = [];
  private readonly materials: THREE.Material[] = [];

  // Resonant Light 2.0 Hero Architectural Ceramic, Pearlescent & Optical Materials
  public readonly satinCeramicShell: THREE.MeshPhysicalMaterial;
  public readonly pearlescentLensCore: THREE.MeshPhysicalMaterial;
  public readonly iridescentMetalArc: THREE.MeshPhysicalMaterial;

  // Exhibition Tactile Materials (Arcade & Asterism)
  public readonly brushedAluminum: THREE.MeshPhysicalMaterial;
  public readonly anodizedBasalt: THREE.MeshPhysicalMaterial;
  public readonly anodizedIris: THREE.MeshPhysicalMaterial;
  public readonly machinedChrome: THREE.MeshPhysicalMaterial;
  public readonly crystalPrismGlass: THREE.MeshPhysicalMaterial;
  public readonly matteStudioStone: THREE.MeshPhysicalMaterial;
  public readonly archivalPaper: THREE.MeshStandardMaterial;
  public readonly archivalPaperManuscript: THREE.MeshStandardMaterial;
  public readonly archivalPaperFormula: THREE.MeshStandardMaterial;
  public readonly archivalPaperGrid: THREE.MeshStandardMaterial;
  public readonly lacqueredIndigo: THREE.MeshPhysicalMaterial;
  public readonly lacqueredYellow: THREE.MeshPhysicalMaterial;
  public readonly lacqueredPink: THREE.MeshPhysicalMaterial;
  public readonly lacqueredMint: THREE.MeshPhysicalMaterial;
  public readonly contactShadowTex: THREE.CanvasTexture;

  constructor() {
    const texSize = 256;
    const brushedH = generateBrushedHeight(texSize);
    const grainH = generateMicroGrainHeight(texSize, 9103);
    const paperH = generateMicroGrainHeight(texSize, 3371);

    const brushedNormal = buildNormalTextureFromHeight(brushedH, texSize, 1.5, [2, 2]);
    const brushedRough = buildGrayTexture(brushedH, texSize, 0.14, 0.3, [2, 2]);

    const beadNormal = buildNormalTextureFromHeight(grainH, texSize, 0.95, [3, 3]);
    const beadRough = buildGrayTexture(grainH, texSize, 0.2, 0.38, [3, 3]);

    const ceramicNormal = buildNormalTextureFromHeight(grainH, texSize, 0.36, [4, 4]);
    const ceramicRough = buildGrayTexture(grainH, texSize, 0.14, 0.28, [4, 4]);

    const paperBump = buildGrayTexture(paperH, texSize, 0.2, 0.85, [2, 2]);
    const paperRough = buildGrayTexture(paperH, texSize, 0.76, 0.9, [2, 2]);

    const texManuscript = createEditorialFolioTexture('manuscript');
    const texFormula = createEditorialFolioTexture('formula');
    const texGrid = createEditorialFolioTexture('grid');
    this.contactShadowTex = createSoftContactShadowTexture();

    this.textures.push(
      brushedNormal,
      brushedRough,
      beadNormal,
      beadRough,
      ceramicNormal,
      ceramicRough,
      paperBump,
      paperRough,
      texManuscript,
      texFormula,
      texGrid,
      this.contactShadowTex,
    );

    // 1. Satin Architectural Ceramic-Alabaster Shell (tactile porcelain glaze with subtle rose-sky sheen)
    this.satinCeramicShell = new THREE.MeshPhysicalMaterial({
      color: 0xe9e1dc,
      metalness: 0.12,
      roughness: 1.0,
      roughnessMap: ceramicRough,
      normalMap: ceramicNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      clearcoat: 0.82,
      clearcoatRoughness: 0.08,
      iridescence: 0.58,
      iridescenceIOR: 1.38,
      iridescenceThicknessRange: [180, 460],
      sheen: 0.65,
      sheenColor: new THREE.Color(0xf6c9be),
      sheenRoughness: 0.36,
      envMapIntensity: 1.38,
    });

    // 2. Sculpted Optical Lenticular Lens Core (refractive pearlescent crystal)
    this.pearlescentLensCore = new THREE.MeshPhysicalMaterial({
      color: 0xdcebf8,
      metalness: 0.34,
      roughness: 0.06,
      iridescence: 1.0,
      iridescenceIOR: 1.48,
      iridescenceThicknessRange: [240, 580],
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      sheen: 0.55,
      sheenColor: new THREE.Color(0xf4c2b6),
      envMapIntensity: 1.65,
    });

    // 3. Machined Deep-Ocean Iridescent Phase Arc (architectural contrast element)
    this.iridescentMetalArc = new THREE.MeshPhysicalMaterial({
      color: 0x264875,
      metalness: 0.88,
      roughness: 0.14,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.18, 0.18),
      iridescence: 0.85,
      iridescenceIOR: 1.46,
      iridescenceThicknessRange: [220, 520],
      clearcoat: 0.9,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
    });

    // 4. Exhibition Hardware, Paper & Crystal Prism Materials
    this.brushedAluminum = new THREE.MeshPhysicalMaterial({
      color: 0xe3e8f1,
      metalness: 0.92,
      roughness: 1.0,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.34, 0.34),
      anisotropy: 0.8,
      clearcoat: 0.3,
      clearcoatRoughness: 0.18,
    });

    this.anodizedBasalt = new THREE.MeshPhysicalMaterial({
      color: 0x1d2b42,
      metalness: 0.82,
      roughness: 1.0,
      roughnessMap: beadRough,
      normalMap: beadNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
    });

    this.anodizedIris = new THREE.MeshPhysicalMaterial({
      color: 0x29548d,
      metalness: 0.85,
      roughness: 1.0,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      anisotropy: 0.7,
      clearcoat: 0.68,
      clearcoatRoughness: 0.12,
    });

    this.machinedChrome = new THREE.MeshPhysicalMaterial({
      color: 0xf6f8fd,
      metalness: 0.98,
      roughness: 0.05,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.06, 0.06),
      clearcoat: 0.92,
      clearcoatRoughness: 0.03,
    });

    this.crystalPrismGlass = new THREE.MeshPhysicalMaterial({
      color: 0xe5f4f8,
      metalness: 0.04,
      roughness: 0.02,
      transmission: 0.86,
      ior: 1.58,
      thickness: 1.45,
      attenuationColor: new THREE.Color(0x7fbce2),
      attenuationDistance: 1.8,
      iridescence: 0.82,
      iridescenceIOR: 1.42,
      iridescenceThicknessRange: [200, 520],
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.85,
    });

    this.matteStudioStone = new THREE.MeshPhysicalMaterial({
      color: 0xe6ddd0,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: paperRough,
      normalMap: beadNormal,
      normalScale: new THREE.Vector2(0.24, 0.24),
      clearcoat: 0.06,
    });

    this.archivalPaper = new THREE.MeshStandardMaterial({
      color: 0xf7f1e6,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: paperRough,
      bumpMap: paperBump,
      bumpScale: 0.009,
      side: THREE.DoubleSide,
    });

    this.archivalPaperManuscript = new THREE.MeshStandardMaterial({
      map: texManuscript,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: paperRough,
      bumpMap: paperBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });

    this.archivalPaperFormula = new THREE.MeshStandardMaterial({
      map: texFormula,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: paperRough,
      bumpMap: paperBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });

    this.archivalPaperGrid = new THREE.MeshStandardMaterial({
      map: texGrid,
      metalness: 0.0,
      roughness: 1.0,
      roughnessMap: paperRough,
      bumpMap: paperBump,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });

    this.lacqueredIndigo = new THREE.MeshPhysicalMaterial({
      color: 0x222d6b,
      metalness: 0.16,
      roughness: 0.14,
      normalMap: beadNormal,
      normalScale: new THREE.Vector2(0.04, 0.04),
      iridescence: 0.48,
      iridescenceIOR: 1.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.035,
    });

    this.lacqueredYellow = new THREE.MeshPhysicalMaterial({
      color: 0xffd23f,
      metalness: 0.06,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    this.lacqueredPink = new THREE.MeshPhysicalMaterial({
      color: 0xff6aad,
      metalness: 0.06,
      roughness: 0.13,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    this.lacqueredMint = new THREE.MeshPhysicalMaterial({
      color: 0x56f0c4,
      metalness: 0.08,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    this.materials.push(
      this.satinCeramicShell,
      this.pearlescentLensCore,
      this.iridescentMetalArc,
      this.brushedAluminum,
      this.anodizedBasalt,
      this.anodizedIris,
      this.machinedChrome,
      this.crystalPrismGlass,
      this.matteStudioStone,
      this.archivalPaper,
      this.archivalPaperManuscript,
      this.archivalPaperFormula,
      this.archivalPaperGrid,
      this.lacqueredIndigo,
      this.lacqueredYellow,
      this.lacqueredPink,
      this.lacqueredMint,
    );
  }

  public dispose(): void {
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}
