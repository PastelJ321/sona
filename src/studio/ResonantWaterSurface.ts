import * as THREE from 'three';

const WATER_VERT = `
uniform sampler2D u_waveTex;
uniform float u_time;
uniform float u_swellAmp;
uniform float u_dispScale;

varying vec2 vUv;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec3 pos = position;

  float h = texture2D(u_waveTex, uv).r;
  float gentleSwell =
    sin(pos.x * 0.36 + u_time * 0.42) * cos(pos.z * 0.3 - u_time * 0.32) * u_swellAmp;

  float horizonFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  pos.y += (h * u_dispScale + gentleSwell) * horizonFade;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA — RESONANT LIGHT Optical Shallow Water Shader (v2 — Calibrated Filmic Pastel).
 * Eliminates blown-out white glare, harmonizes seamlessly with the horizon sky gradient,
 * enriches Sea-Glass / Ocean depth contrast, and keeps Arcade twilight water deep & legible.
 */
const WATER_FRAG = `
precision highp float;

uniform sampler2D u_waveTex;
uniform vec2 u_texel;
uniform float u_time;
uniform float u_arcade;
uniform float u_asterism;
uniform vec3 u_sunDir;
uniform vec2 u_focalXZ;
uniform float u_focalGlow;

varying vec2 vUv;
varying vec3 vWorldPos;

vec3 sampleAtmosphericSky(vec3 dir, float arcade, float asterism) {
  float elev = clamp(dir.y, 0.0, 1.0);
  float az = dir.x;

  // HERO: Soft Peach horizon -> Warm Rose -> Lavender Mist -> Sky Reflection Blue
  vec3 hHorizon = vec3(0.952, 0.805, 0.742);
  vec3 hMid     = vec3(0.848, 0.775, 0.922);
  vec3 hZenith  = vec3(0.585, 0.775, 0.935);
  vec3 heroSky  = mix(hHorizon, hMid, smoothstep(0.0, 0.28, elev));
  heroSky       = mix(heroSky, hZenith, smoothstep(0.24, 0.76, elev));

  // Soft vertical sky-blue & warm-rose atmospheric reflections (Unseen-inspired luminosity)
  float colBlue = exp(-pow((az - 0.24) * 3.2, 2.0));
  float colRose = exp(-pow((az + 0.32) * 3.6, 2.0));
  heroSky = mix(heroSky, vec3(0.60, 0.80, 0.95), colBlue * 0.28);
  heroSky = mix(heroSky, vec3(0.95, 0.74, 0.71), colRose * 0.22);

  // ARCADE: Rich Deep Cobalt & Twilight Plum with vibrant Rose/Mint/Yellow wave glints (keeps white UI legible!)
  vec3 aHorizon = vec3(0.32, 0.21, 0.52);
  vec3 aMid     = vec3(0.16, 0.19, 0.44);
  vec3 aZenith  = vec3(0.08, 0.12, 0.29);
  vec3 arcSky   = mix(aHorizon, aMid, smoothstep(0.0, 0.32, elev));
  arcSky        = mix(arcSky, aZenith, smoothstep(0.28, 0.82, elev));
  // Concentrated chromatic highlight bands on right side under Arcade sculpture
  float arcRight = exp(-pow((az - 0.34) * 2.8, 2.0)) * (1.0 - elev * 0.65);
  arcSky += vec3(0.46, 0.16, 0.34) * arcRight * 0.72;
  arcSky += vec3(0.12, 0.34, 0.30) * exp(-pow((az - 0.08) * 3.4, 2.0)) * (1.0 - elev) * 0.45;

  // ASTERISM: Porcelain Ivory -> Calm Sea Glass -> Soft Sky Reflection
  vec3 sHorizon = vec3(0.958, 0.936, 0.896);
  vec3 sMid     = vec3(0.845, 0.916, 0.908);
  vec3 sZenith  = vec3(0.755, 0.865, 0.945);
  vec3 astSky   = mix(sHorizon, sMid, smoothstep(0.0, 0.34, elev));
  astSky        = mix(astSky, sZenith, smoothstep(0.30, 0.82, elev));

  vec3 sky = mix(heroSky, arcSky, arcade);
  sky = mix(sky, astSky, asterism);

  // Subtle restrained solar reflection (soft shoulder prevents white blowout!)
  float sunDot = max(0.0, dot(normalize(dir), normalize(u_sunDir)));
  vec3 sunTint = mix(vec3(0.99, 0.90, 0.83), vec3(0.98, 0.76, 0.42), arcade);
  sunTint = mix(sunTint, vec3(0.99, 0.97, 0.93), asterism);
  sky += sunTint * (pow(sunDot, 16.0) * 0.14 + pow(sunDot, 96.0) * 0.22);

  return sky;
}

void main() {
  vec4 cC = texture2D(u_waveTex, vUv);
  float hL = texture2D(u_waveTex, vUv + vec2(-u_texel.x, 0.0)).r;
  float hR = texture2D(u_waveTex, vUv + vec2( u_texel.x, 0.0)).r;
  float hD = texture2D(u_waveTex, vUv + vec2(0.0, -u_texel.y)).r;
  float hU = texture2D(u_waveTex, vUv + vec2(0.0,  u_texel.y)).r;

  float dx = (hR - hL);
  float dz = (hU - hD);

  // Fine capillary surface shimmer layered delicately with real PDE heightfield
  float microX = cos(vWorldPos.x * 1.9 + u_time * 0.78 + vWorldPos.z * 0.75) * 0.015;
  float microZ = sin(vWorldPos.z * 1.75 - u_time * 0.68 - vWorldPos.x * 0.55) * 0.015;

  float normalStrength = mix(3.4, 3.85, u_arcade);
  normalStrength = mix(normalStrength, 2.25, u_asterism);
  vec3 N = normalize(vec3(-(dx * normalStrength + microX), 1.0, -(dz * normalStrength + microZ)));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);

  // Calibrated Schlick Fresnel
  float fresnel = 0.08 + 0.92 * pow(1.0 - NdotV, 3.1);

  // 1. Reflected sky with refined RGB chromatic dispersion along ripple slopes
  vec3 R = reflect(-V, N);
  R.y = max(0.012, R.y);
  float slope = length(vec2(dx, dz));
  float dispAmt = clamp(slope * 0.28, 0.0, 0.052) * mix(1.0, 1.4, u_arcade);

  vec3 reflR = sampleAtmosphericSky(normalize(R + vec3( dispAmt, 0.0, 0.0)), u_arcade, u_asterism);
  vec3 reflG = sampleAtmosphericSky(R, u_arcade, u_asterism);
  vec3 reflB = sampleAtmosphericSky(normalize(R + vec3(-dispAmt, 0.0, 0.0)), u_arcade, u_asterism);
  vec3 reflected = vec3(reflR.r, reflG.g, reflB.b);

  // Soft reflected shadow-and-pearl imprint directly beneath floating Hero membranes
  vec2 dFocal = vWorldPos.xz - u_focalXZ + N.xz * 1.4;
  float focalRing = exp(-abs(length(dFocal) - 1.35) * 1.6) * u_focalGlow;
  float focalSoft = exp(-dot(dFocal, dFocal) * 0.22) * u_focalGlow;
  reflected = mix(reflected, vec3(0.48, 0.65, 0.84), focalSoft * 0.16 * (1.0 - u_arcade));
  reflected += vec3(0.97, 0.84, 0.80) * focalRing * 0.14 * (1.0 - u_arcade);

  // 2. Translucent shallow water body (Sea Glass & Deep Ocean tones give luminous richness!)
  vec3 heroShallow = vec3(0.66, 0.84, 0.83); // Crisp Sea Glass
  vec3 heroDeep    = vec3(0.24, 0.44, 0.64); // Deep Ocean reflection tint
  vec3 arcShallow  = vec3(0.18, 0.19, 0.45); // Rich Twilight Cobalt
  vec3 arcDeep     = vec3(0.09, 0.12, 0.28); // Deep Midnight Cobalt
  vec3 astShallow  = vec3(0.94, 0.92, 0.88); // Warm Porcelain Ivory
  vec3 astDeep     = vec3(0.75, 0.87, 0.88); // Calm Sea Glass

  vec3 cShallow = mix(mix(heroShallow, arcShallow, u_arcade), astShallow, u_asterism);
  vec3 cDeep    = mix(mix(heroDeep, arcDeep, u_arcade), astDeep, u_asterism);

  float depthFactor = smoothstep(0.02, 0.88, vUv.y);
  vec3 bodyColor = mix(cDeep, cShallow, depthFactor * 0.58 + 0.34);

  // Real-time converging light caustics from heightfield Laplacian curvature
  float lap = cC.b;
  float caustic = pow(clamp(-lap * 13.5 + slope * 1.5, 0.0, 1.0), 1.75);
  float trough  = clamp(lap * 9.5, 0.0, 0.35);

  vec3 causticCol = mix(
    vec3(0.98, 0.84, 0.76),  // Sunlit Warm Peach-Rose caustics
    vec3(1.0, 0.56, 0.78),   // Chromatic Rose-Gold arcade ripple glow
    u_arcade
  );
  causticCol = mix(causticCol, vec3(0.68, 0.84, 0.96), u_asterism);

  bodyColor -= vec3(0.08, 0.07, 0.05) * trough * (1.0 - u_asterism * 0.5);
  bodyColor += causticCol * caustic * mix(0.32, 0.48, u_arcade) * mix(1.0, 0.48, u_asterism);

  // Thin-film opal iridescence along sharp wave crests
  float iridPhase = slope * 10.5 + (1.0 - NdotV) * 3.5 + u_time * 0.25;
  vec3 irid = 0.5 + 0.5 * cos(iridPhase + vec3(0.0, 1.9, 3.8));
  float iridMask = smoothstep(0.025, 0.20, slope) * (0.20 + 0.28 * u_arcade);

  vec3 col = mix(bodyColor, reflected, clamp(fresnel * 0.72 + 0.2, 0.0, 0.92));
  col = mix(col, mix(col, irid * 0.92 + 0.1, 0.38), iridMask);

  // Controlled diffused specular facet glints (never clipped white)
  vec3 H = normalize(normalize(u_sunDir) + V);
  float specBroad = pow(max(0.0, dot(N, H)), 48.0) * 0.12;
  float specCrisp = pow(max(0.0, dot(N, H)), 220.0) * 0.36;
  vec3 specCol = mix(vec3(1.0, 0.95, 0.90), vec3(1.0, 0.84, 0.52), u_arcade);
  col += specCol * (specBroad + specCrisp);

  // Soft shoulder roll-off preserves delicate pastel color detail in bright highlights!
  col = col / (vec3(1.0) + max(vec3(0.0), col - 0.88) * 0.85);

  // Seamless mist melt matching exact sky horizon color (eliminates hard horizon line!)
  float farFade = smoothstep(7.2, 14.5, -vWorldPos.z);
  vec3 horizonMatch = mix(
    mix(vec3(0.956, 0.812, 0.750), vec3(0.26, 0.20, 0.48), u_arcade),
    vec3(0.958, 0.938, 0.898),
    u_asterism
  );
  col = mix(col, horizonMatch, farFade);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class ResonantWaterSurface {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.ShaderMaterial;
  public readonly planeY = -1.35;
  public readonly width = 36;
  public readonly depth = 26;

  constructor(waveTexture: THREE.Texture, simSize: number, isMobile: boolean) {
    const segW = isMobile ? 88 : 156;
    const segD = isMobile ? 64 : 112;
    const geo = new THREE.PlaneGeometry(this.width, this.depth, segW, segD);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      uniforms: {
        u_waveTex: { value: waveTexture },
        u_texel: { value: new THREE.Vector2(1 / simSize, 1 / simSize) },
        u_time: { value: 0 },
        u_swellAmp: { value: 0.042 },
        u_dispScale: { value: 0.34 },
        u_arcade: { value: 0 },
        u_asterism: { value: 0 },
        u_sunDir: { value: new THREE.Vector3(0.32, 0.44, -0.84).normalize() },
        u_focalXZ: { value: new THREE.Vector2(1.15, -1.4) },
        u_focalGlow: { value: 1.0 },
      },
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.set(0, this.planeY, -2.5);
  }

  public worldToWaveUv(worldPt: THREE.Vector3): { u: number; v: number } | null {
    const localX = worldPt.x - this.mesh.position.x;
    const localZ = worldPt.z - this.mesh.position.z;
    const u = localX / this.width + 0.5;
    const v = 0.5 - localZ / this.depth;
    if (u < 0.02 || u > 0.98 || v < 0.02 || v > 0.98) return null;
    return { u, v };
  }

  public update(
    waveTexture: THREE.Texture,
    elapsed: number,
    arcadeBlend: number,
    asterismBlend: number,
    focalX: number,
    focalGlow: number,
    reducedMotion: boolean,
  ): void {
    this.material.uniforms.u_waveTex.value = waveTexture;
    this.material.uniforms.u_time.value = reducedMotion ? 0 : elapsed;
    this.material.uniforms.u_arcade.value = arcadeBlend;
    this.material.uniforms.u_asterism.value = asterismBlend;
    this.material.uniforms.u_swellAmp.value = reducedMotion
      ? 0.015
      : THREE.MathUtils.lerp(0.042, 0.018, asterismBlend);
    (this.material.uniforms.u_focalXZ.value as THREE.Vector2).set(focalX, -1.4);
    this.material.uniforms.u_focalGlow.value = focalGlow;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
