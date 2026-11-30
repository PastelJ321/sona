import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { MaterialLibrary } from '../MaterialLibrary';
import { PointerDynamics, SpringValue } from '../SpringPhysics';

/**
 * Generates an authentic backlit retro-modern arcade marquee graphic texture
 * with subtle diffuser ribs and crisp backlit framing.
 */
function createMarqueeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#FFCA2C');
  grad.addColorStop(0.5, '#FFE26E');
  grad.addColorStop(1, '#FFCA2C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }

  ctx.strokeStyle = '#181242';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.fillStyle = '#FF5E9C';
  ctx.fillRect(36, 36, 22, h - 72);
  ctx.fillStyle = '#38E0B4';
  ctx.fillRect(w - 58, 36, 22, h - 72);

  ctx.fillStyle = '#16103B';
  ctx.font = '700 54px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEOJUN ARCADE  ·  01', w / 2, h / 2 + 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const ARCADE_ACCENT_HEX = [0xff6aad, 0x56f0c4, 0xffd23f];

/**
 * Sculpted Retro-Modern Tabletop Arcade Object for 〈서준이네 오락실〉 (Resonant Light 2.0).
 * Upgrades:
 * - Sculpted concave candy buttons with illuminated active collars & direct 3D raycast interaction
 * - Chrome ball-top joystick responsive to pointer velocity and drag
 * - Dynamic CRT screen micro-recoil + chromatic scan flash on game switches
 * - Game-reactive dynamic accent rim light + clean Planar Reflection compatibility
 */
export class ArcadeSculpture {
  public readonly group = new THREE.Group();
  public readonly hitMesh: THREE.Mesh;
  public readonly interactiveMeshes: THREE.Object3D[] = [];

  private readonly rig = new THREE.Group();
  private readonly screenGroup = new THREE.Group();
  private readonly screenMat: THREE.MeshBasicMaterial;
  private readonly screenFlashMat: THREE.MeshBasicMaterial;
  private readonly marqueeTex: THREE.CanvasTexture;
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly textureLoader: THREE.TextureLoader;

  private readonly stickPivot = new THREE.Group();
  private readonly stickSpringX = new SpringValue(0, { stiffness: 205, damping: 14, mass: 0.62 });
  private readonly stickSpringZ = new SpringValue(0, { stiffness: 205, damping: 14, mass: 0.62 });
  private readonly screenKickSpring = new SpringValue(0, { stiffness: 240, damping: 17, mass: 0.5 });
  private readonly cabinetDragSpring = new SpringValue(0, { stiffness: 86, damping: 15, mass: 1.3 });

  private readonly buttons: {
    mesh: THREE.Mesh;
    collarMat: THREE.MeshStandardMaterial;
    baseY: number;
    spring: SpringValue;
    accentHex: number;
  }[] = [];

  private readonly shadowPlane: THREE.Mesh;
  private readonly trimLedMat: THREE.MeshStandardMaterial;

  private activeScreenIdx = 0;
  private screenFlash = 0;
  private dragYawOffset = 0;
  public readonly activeAccent = new THREE.Color(ARCADE_ACCENT_HEX[0]);
  private readonly targetAccent = new THREE.Color(ARCADE_ACCENT_HEX[0]);

  constructor(materials: MaterialLibrary, textureLoader: THREE.TextureLoader) {
    this.textureLoader = textureLoader;
    this.group.name = 'ArcadeSculpture';
    this.group.add(this.rig);

    // 1. Curved Multi-Profile Extruded Lacquered Cabinet Shell
    const profile = new THREE.Shape();
    profile.moveTo(-0.78, -1.25);
    profile.lineTo(0.86, -1.25);
    profile.quadraticCurveTo(1.06, -1.25, 1.06, -1.02);
    profile.lineTo(1.06, -0.52);
    profile.quadraticCurveTo(1.06, -0.34, 0.84, -0.32);
    profile.lineTo(0.42, -0.26);
    profile.lineTo(0.28, 0.96);
    profile.lineTo(0.78, 1.12);
    profile.quadraticCurveTo(0.88, 1.18, 0.86, 1.35);
    profile.lineTo(0.8, 1.5);
    profile.quadraticCurveTo(0.75, 1.58, 0.56, 1.58);
    profile.lineTo(-0.56, 1.58);
    profile.quadraticCurveTo(-0.84, 1.58, -0.86, 1.24);
    profile.lineTo(-0.88, -1.04);
    profile.quadraticCurveTo(-0.88, -1.25, -0.78, -1.25);

    const shellGeo = new THREE.ExtrudeGeometry(profile, {
      depth: 2.32,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 1,
      bevelSize: 0.068,
      bevelThickness: 0.068,
    });
    shellGeo.center();
    shellGeo.rotateY(-Math.PI / 2);

    const shellMesh = new THREE.Mesh(shellGeo, materials.lacqueredIndigo);
    shellMesh.castShadow = true;
    shellMesh.receiveShadow = true;
    this.rig.add(shellMesh);

    // 2. Machined Brushed-Aluminum Side Cheek Plates + Sculpted Edge Trim Rails
    const cheekGeo = new RoundedBoxGeometry(0.064, 2.44, 1.42, 4, 0.028);
    const cheekL = new THREE.Mesh(cheekGeo, materials.brushedAluminum);
    cheekL.position.set(-1.23, -0.08, -0.14);
    cheekL.castShadow = true;
    const cheekR = cheekL.clone();
    cheekR.position.x = 1.23;
    this.rig.add(cheekL, cheekR);

    // Chrome side highlight trim strips framing the silhouette
    const railGeo = new RoundedBoxGeometry(0.025, 2.26, 0.036, 2, 0.01);
    const railL = new THREE.Mesh(railGeo, materials.machinedChrome);
    railL.position.set(-1.26, -0.06, 0.52);
    const railR = railL.clone();
    railR.position.x = 1.26;
    this.rig.add(railL, railR);

    // 3. Backlit Arcade Marquee Box + Illuminated Graphic Fascia
    const marqueeHousing = new THREE.Mesh(
      new RoundedBoxGeometry(2.22, 0.36, 0.48, 4, 0.055),
      materials.anodizedBasalt,
    );
    marqueeHousing.position.set(0, 1.34, 0.64);
    marqueeHousing.rotation.x = 0.04;
    marqueeHousing.castShadow = true;
    this.rig.add(marqueeHousing);

    this.marqueeTex = createMarqueeTexture();
    const marqueeFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.08, 0.27),
      new THREE.MeshBasicMaterial({ map: this.marqueeTex, toneMapped: false }),
    );
    marqueeFace.position.set(0, 1.34, 0.892);
    marqueeFace.rotation.x = 0.04;
    this.rig.add(marqueeFace);

    // 4. SONA-Motif Acoustic Speaker Grille Slits along the recessed canopy apron
    const slitGeo = new RoundedBoxGeometry(0.18, 0.016, 0.03, 2, 0.006);
    for (let s = -3; s <= 3; s++) {
      const slit = new THREE.Mesh(slitGeo, materials.machinedChrome);
      slit.position.set(s * 0.26, 1.02, 0.52);
      this.rig.add(slit);
    }

    // Dynamic Luminous Accent Trim Strip along control lip (shifts with active game!)
    this.trimLedMat = new THREE.MeshStandardMaterial({
      color: 0x56f0c4,
      emissive: 0x56f0c4,
      emissiveIntensity: 1.1,
      roughness: 0.22,
      metalness: 0.15,
    });
    const mintTrim = new THREE.Mesh(
      new RoundedBoxGeometry(2.24, 0.038, 0.068, 2, 0.015),
      this.trimLedMat,
    );
    mintTrim.position.set(0, -0.43, 0.98);
    this.rig.add(mintTrim);

    // Front recessed twin coin-return bezels + warm ruby LED glow
    const coinFrame = new THREE.Mesh(
      new RoundedBoxGeometry(0.56, 0.3, 0.06, 3, 0.022),
      materials.anodizedBasalt,
    );
    coinFrame.position.set(0.56, -0.92, 0.98);
    const coinLed = new THREE.Mesh(
      new RoundedBoxGeometry(0.12, 0.15, 0.032, 2, 0.012),
      new THREE.MeshStandardMaterial({
        color: 0xff6e54,
        emissive: 0xff4f38,
        emissiveIntensity: 2.3,
        roughness: 0.18,
      }),
    );
    coinLed.position.set(0.42, -0.92, 1.012);
    const coinLed2 = coinLed.clone();
    coinLed2.position.x = 0.58;
    const coinSlot = new THREE.Mesh(
      new RoundedBoxGeometry(0.12, 0.032, 0.03, 2, 0.008),
      materials.machinedChrome,
    );
    coinSlot.position.set(0.74, -0.92, 1.012);
    this.rig.add(coinFrame, coinLed, coinLed2, coinSlot);

    // 5. Recessed Monitor Hood + Tack-Sharp Real Game Screenshot + Recoil Group
    this.screenGroup.position.set(0, 0.34, 0.35);
    this.screenGroup.rotation.x = -0.1;
    this.rig.add(this.screenGroup);

    const hood = new THREE.Mesh(
      new RoundedBoxGeometry(2.12, 1.36, 0.14, 4, 0.042),
      materials.anodizedBasalt,
    );
    this.screenGroup.add(hood);

    const portalTex = this.loadTexture('/assets/projects/seojun-arcade/portal.webp');
    this.screenMat = new THREE.MeshBasicMaterial({ map: portalTex, toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.22), this.screenMat);
    screen.position.z = 0.08;
    screen.userData = { sculpture: 'arcade', part: 'screen' };
    this.screenGroup.add(screen);
    this.interactiveMeshes.push(screen);

    // Subtle chromatic CRT switching flash overlay (0 opacity at rest so screenshot stays tack-sharp)
    this.screenFlashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flashPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.97, 1.23), this.screenFlashMat);
    flashPlane.position.z = 0.086;
    this.screenGroup.add(flashPlane);

    const screenGlaze = new THREE.Mesh(
      new THREE.PlaneGeometry(1.98, 1.24),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.04,
        metalness: 0.0,
        transparent: true,
        opacity: 0.035,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      }),
    );
    screenGlaze.position.z = 0.092;
    this.screenGroup.add(screenGlaze);

    // 6. Machined Control Deck: Chrome Joystick + Concave Illuminated Candy Buttons
    const deckPlate = new THREE.Mesh(
      new RoundedBoxGeometry(2.08, 0.056, 0.58, 3, 0.02),
      materials.anodizedBasalt,
    );
    deckPlate.position.set(0, -0.4, 0.69);
    deckPlate.rotation.x = 0.08;
    deckPlate.receiveShadow = true;
    this.rig.add(deckPlate);

    const washer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.165, 0.185, 0.028, 28),
      materials.brushedAluminum,
    );
    washer.position.set(-0.58, -0.37, 0.69);
    washer.rotation.x = 0.08;
    this.rig.add(washer);

    this.stickPivot.position.set(-0.58, -0.36, 0.69);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.032, 0.3, 20),
      materials.machinedChrome,
    );
    shaft.position.y = 0.15;
    const ballTop = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 32), materials.lacqueredPink);
    ballTop.position.y = 0.33;
    ballTop.castShadow = true;
    ballTop.userData = { sculpture: 'arcade', part: 'joystick' };
    this.interactiveMeshes.push(ballTop);
    this.stickPivot.add(shaft, ballTop);
    this.rig.add(this.stickPivot);

    const buttonMats = [
      materials.lacqueredPink,
      materials.lacqueredMint,
      materials.lacqueredYellow,
      materials.anodizedIris,
    ];
    const buttonGlowHex = [0xff6aad, 0x56f0c4, 0xffd23f, 0x7cb8f7];
    const buttonCoords: [number, number][] = [
      [0.12, 0.63],
      [0.44, 0.6],
      [0.24, 0.82],
      [0.56, 0.79],
    ];
    const bezelGeo = new THREE.TorusGeometry(0.102, 0.019, 14, 32);
    bezelGeo.rotateX(Math.PI / 2);

    // Lathe concave arcade button plunger cap
    const plungerPts = [
      new THREE.Vector2(0.0, 0.044),
      new THREE.Vector2(0.058, 0.049),
      new THREE.Vector2(0.084, 0.056),
      new THREE.Vector2(0.09, 0.044),
      new THREE.Vector2(0.094, 0.0),
    ];
    const plungerGeo = new THREE.LatheGeometry(plungerPts, 28);

    buttonCoords.forEach(([bx, bz], i) => {
      const by = -0.36 - (bz - 0.63) * 0.07;

      // Illuminated button collar ring lights up cleanly for the active game!
      const collarMat = new THREE.MeshStandardMaterial({
        color: buttonGlowHex[i],
        emissive: buttonGlowHex[i],
        emissiveIntensity: i === 0 ? 1.8 : 0.25,
        roughness: 0.25,
        metalness: 0.4,
      });
      const collar = new THREE.Mesh(bezelGeo, collarMat);
      collar.position.set(bx, by - 0.008, bz);
      collar.rotation.x = 0.08;
      this.rig.add(collar);

      const cap = new THREE.Mesh(plungerGeo, buttonMats[i]);
      cap.position.set(bx, by - 0.01, bz);
      cap.rotation.x = 0.08;
      cap.castShadow = true;
      cap.userData = { sculpture: 'arcade', part: 'button', index: i };
      this.interactiveMeshes.push(cap);
      this.rig.add(cap);

      this.buttons.push({
        mesh: cap,
        collarMat,
        baseY: by - 0.01,
        spring: new SpringValue(0, { stiffness: 310, damping: 16, mass: 0.52 }),
        accentHex: buttonGlowHex[i],
      });
    });

    // Grounded soft studio shadow (hidden during planar reflection pass)
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 4.2),
      new THREE.MeshBasicMaterial({
        map: materials.contactShadowTex,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
    );
    this.shadowPlane.rotation.x = -Math.PI / 2;
    this.shadowPlane.position.y = -1.52;
    this.group.add(this.shadowPlane);

    this.hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.1, 2.1),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.hitMesh.userData = { sculpture: 'arcade', part: 'body' };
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

  public setScreen(src: string, buttonIdx = 0): void {
    this.activeScreenIdx = buttonIdx % 3;
    const tex = this.loadTexture(src);
    this.screenMat.map = tex;
    this.screenMat.needsUpdate = true;

    this.targetAccent.setHex(ARCADE_ACCENT_HEX[this.activeScreenIdx] ?? ARCADE_ACCENT_HEX[0]);
    this.screenFlash = 0.65;
    this.screenKickSpring.impulse(-2.2);
    this.triggerTactilePress(buttonIdx);
  }

  public triggerTactilePress(index = 0): void {
    const btn = this.buttons[index % this.buttons.length];
    if (btn) btn.spring.impulse(-1.95);
    this.stickSpringX.impulse((index % 2 === 0 ? 1 : -1) * 4.8);
    this.stickSpringZ.impulse(2.8);
  }

  public flickJoystick(dirX: number, dirY: number): void {
    this.stickSpringX.impulse(THREE.MathUtils.clamp(dirX * 8.5, -7, 7));
    this.stickSpringZ.impulse(THREE.MathUtils.clamp(dirY * 6.5, -5, 5));
  }

  public addDragYaw(deltaNormX: number): void {
    this.dragYawOffset = THREE.MathUtils.clamp(this.dragYawOffset + deltaNormX * 1.15, -0.48, 0.48);
    this.cabinetDragSpring.setTarget(this.dragYawOffset);
  }

  public releaseDrag(): void {
    this.dragYawOffset = 0;
    this.cabinetDragSpring.setTarget(0);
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
    this.group.position.set(offsetX, offsetY - inv * 2.2, -inv * 2.0);
    this.group.scale.setScalar(baseScale * (0.84 + presence * 0.16));

    // Smoothly transition game-reactive accent color & emissive trim glow
    this.activeAccent.lerp(this.targetAccent, Math.min(1, dt * 6.5));
    this.trimLedMat.color.copy(this.activeAccent);
    this.trimLedMat.emissive.copy(this.activeAccent);

    // Subtle physical screen micro-recoil + switching flash decay
    const kickVal = reducedMotion ? 0 : this.screenKickSpring.step(dt);
    this.screenGroup.position.z = 0.35 + Math.max(-0.04, Math.min(0.02, kickVal * 0.024));
    this.screenFlash *= Math.exp(-dt * 9.0);
    this.screenFlashMat.opacity = this.screenFlash * 0.24;
    this.screenFlashMat.color.copy(this.activeAccent);

    const dragYaw = reducedMotion ? 0 : this.cabinetDragSpring.step(dt);
    const baseYRot = offsetX > 0 ? -0.32 : -0.14;
    const hoverTiltY = pointer.heavyX.value * 0.26 + dragYaw;
    const hoverTiltX = 0.06 + pointer.heavyY.value * 0.12;
    const breatheY = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.036;

    this.rig.rotation.set(
      hoverTiltX,
      baseYRot + hoverTiltY + inv * 0.4,
      -pointer.heavyX.value * 0.03,
    );
    this.rig.position.y = breatheY;

    // Tactile chrome joystick responds dynamically to pointer speed & direction
    this.stickSpringX.setTarget(pointer.lightX.value * 0.28 + pointer.velX * 0.015);
    this.stickSpringZ.setTarget(pointer.lightY.value * 0.22 + pointer.velY * 0.015);
    const sx = reducedMotion ? 0 : this.stickSpringX.step(dt);
    const sz = reducedMotion ? 0 : this.stickSpringZ.step(dt);
    this.stickPivot.rotation.z = -THREE.MathUtils.clamp(sx, -0.45, 0.45);
    this.stickPivot.rotation.x = THREE.MathUtils.clamp(sz, -0.38, 0.38);

    // Concave buttons depress with crisp tactile snap + luminous active collar glow
    this.buttons.forEach((btn, i) => {
      const dy = reducedMotion ? 0 : btn.spring.step(dt);
      btn.mesh.position.y = btn.baseY + Math.max(-0.042, Math.min(0.01, dy * 0.032));
      const targetGlow = i === this.activeScreenIdx ? 2.1 : 0.22;
      btn.collarMat.emissiveIntensity += (targetGlow - btn.collarMat.emissiveIntensity) * Math.min(1, dt * 8);
    });

    (this.shadowPlane.material as THREE.MeshBasicMaterial).opacity = 0.5 * presence;
  }

  public dispose(): void {
    this.marqueeTex.dispose();
    this.screenMat.dispose();
    this.screenFlashMat.dispose();
    this.trimLedMat.dispose();
    for (const btn of this.buttons) btn.collarMat.dispose();
    for (const tex of this.textures.values()) tex.dispose();
  }
}
