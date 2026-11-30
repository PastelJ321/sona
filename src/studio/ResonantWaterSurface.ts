import * as THREE from 'three';

const WATER_VERT = `
uniform sampler2D u_waveTex;
uniform mat4 u_reflVP;
uniform float u_planeY;
uniform float u_time;
uniform float u_swellAmp;
uniform float u_dispScale;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec4 vReflClip;

void main() {
  vUv = uv;
  vec3 pos = position;

  float h = texture2D(u_waveTex, uv).r;
  // Restrained macro architectural swell (avoids bulky jelly waves)
  float macroSwell =
    sin(pos.x * 0.34 + u_time * 0.38) * cos(pos.z * 0.28 - u_time * 0.26) * u_swellAmp;

  float horizonFade = smoothstep(0.0, 0.15, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  pos.y += (h * u_dispScale + macroSwell) * horizonFade;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;

  // Project flat mirror plane point into the planar reflection camera clip space
  vec4 mirrorWorld = vec4(world.x, u_planeY, world.z, 1.0);
  vReflClip = u_reflVP * mirrorWorld;

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA — RESONANT LIGHT 2.0 High-Fidelity Linear Optical Water Shader.
 * Computes physically coherent linear Fresnel blending between refracted shallow water body
 * and real-time Planar 3D Scene Reflections (Hero, Arcade, Asterism & Sky), ending with
 * Three.js ACESFilmic tone-mapping & sRGB output so reflections match 3D sculptures seamlessly.
 */
const WATER_FRAG = `
precision highp float;

uniform sampler2D u_waveTex;
uniform sampler2D u_reflTex;
uniform float u_hasRefl;
uniform vec2 u_texel;
uniform float u_time;
uniform float u_arcade;
uniform float u_asterism;
uniform float u_heroPresence;
uniform vec3 u_sunDir;
uniform vec3 u_arcadeAccent;
uniform vec2 u_contactA;
uniform vec2 u_contactB;
uniform vec2 u_pointerWorldXZ;
uniform float u_pointerActive;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec4 vReflClip;

vec3 srgbToLin(vec3 c) {
  return pow(max(c, vec3(0.0)), vec3(2.2));
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 sampleFallbackSky(vec3 dir, float arcade, float asterism) {
  float elev = clamp(dir.y, 0.0, 1.0);
  vec3 heroSky = mix(srgbToLin(vec3(0.954, 0.822, 0.774)), srgbToLin(vec3(0.845, 0.785, 0.922)), smoothstep(0.0, 0.3, elev));
  heroSky = mix(heroSky, srgbToLin(vec3(0.615, 0.795, 0.942)), smoothstep(0.26, 0.78, elev));

  vec3 arcSky = mix(srgbToLin(vec3(0.22, 0.18, 0.44)), srgbToLin(vec3(0.10, 0.14, 0.34)), smoothstep(0.0, 0.5, elev));
  vec3 astSky = mix(srgbToLin(vec3(0.958, 0.938, 0.900)), srgbToLin(vec3(0.79, 0.885, 0.945)), smoothstep(0.0, 0.65, elev));

  return mix(mix(heroSky, arcSky, arcade), astSky, asterism);
}

void main() {
  vec4 cC = texture2D(u_waveTex, vUv);
  float hL = texture2D(u_waveTex, vUv + vec2(-u_texel.x, 0.0)).r;
  float hR = texture2D(u_waveTex, vUv + vec2( u_texel.x, 0.0)).r;
  float hD = texture2D(u_waveTex, vUv + vec2(0.0, -u_texel.y)).r;
  float hU = texture2D(u_waveTex, vUv + vec2(0.0,  u_texel.y)).r;

  float dx = (hR - hL);
  float dz = (hU - hD);

  // 1. Multi-Scale Surface Normals (Macro breeze + Meso PDE ripples + Micro capillary shimmer)
  float macroX = cos(vWorldPos.x * 0.42 + u_time * 0.34) * 0.011;
  float macroZ = sin(vWorldPos.z * 0.38 - u_time * 0.28) * 0.011;

  float mesoGain = mix(3.55, 3.65, u_arcade);
  mesoGain = mix(mesoGain, 2.35, u_asterism);

  float nearMask = 1.0 - smoothstep(2.4, 12.8, length(vWorldPos.xz - vec2(0.0, 2.0)));
  float microX =
    (sin(vWorldPos.x * 4.1 + vWorldPos.z * 2.2 + u_time * 1.1) * 0.0075 +
     cos(vWorldPos.x * 6.8 - vWorldPos.z * 4.6 - u_time * 0.88) * 0.004) * (0.45 + 0.55 * nearMask);
  float microZ =
    (cos(vWorldPos.z * 3.8 - vWorldPos.x * 2.5 - u_time * 1.02) * 0.0075 +
     sin(vWorldPos.z * 6.4 + vWorldPos.x * 4.0 + u_time * 0.82) * 0.004) * (0.45 + 0.55 * nearMask);

  vec3 N = normalize(vec3(
    -(dx * mesoGain + macroX + microX),
    1.0,
    -(dz * mesoGain + macroZ + microZ)
  ));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(dot(N, V), 0.001, 1.0);
  float slope = length(vec2(dx, dz));

  // Physical Schlick Fresnel (IOR 1.333 -> F0 = 0.04) tuned for soft architectural mirror pool
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.6);
  float reflMix = clamp(0.42 + fresnel * 0.54, 0.38, 0.94);

  // 2. Real-Time 3D Planar Reflection with Unseen-Inspired Soft Ripple Streaks
  vec2 baseReflUv = (vReflClip.xy / max(0.0001, vReflClip.w)) * 0.5 + 0.5;

  float distA = length(vWorldPos.xz - u_contactA);
  float distB = length(vWorldPos.xz - u_contactB);
  float minContact = min(distA, distB);
  float shoreCalm = mix(1.0, smoothstep(0.16, 1.15, minContact), u_heroPresence);

  // Anisotropic ripple warp: subtle clean vertical/horizontal streaks without breaking silhouettes
  vec2 distort = vec2(N.x * 0.088, N.z * 0.052) * (0.48 + 0.52 * shoreCalm);
  vec2 reflUv = clamp(baseReflUv + distort, vec2(0.004), vec2(0.996));

  vec3 reflected;
  if (u_hasRefl > 0.5) {
    float disp = clamp(slope * 0.04, 0.0, 0.0075) * mix(1.0, 1.35, u_arcade);
    vec2 uvR = clamp(reflUv + vec2(disp, 0.0), vec2(0.004), vec2(0.996));
    vec2 uvB = clamp(reflUv - vec2(disp, 0.0), vec2(0.004), vec2(0.996));

    float blurY = 0.002 + slope * 0.0055;
    vec3 cCenter = vec3(
      texture2D(u_reflTex, uvR).r,
      texture2D(u_reflTex, reflUv).g,
      texture2D(u_reflTex, uvB).b
    );
    vec3 cUp = texture2D(u_reflTex, clamp(reflUv + vec2(0.0, blurY), vec2(0.004), vec2(0.996))).rgb;
    vec3 cDn = texture2D(u_reflTex, clamp(reflUv - vec2(0.0, blurY), vec2(0.004), vec2(0.996))).rgb;
    reflected = cCenter * 0.56 + (cUp + cDn) * 0.22;
  } else {
    vec3 R = reflect(-V, N);
    R.y = max(0.015, R.y);
    reflected = sampleFallbackSky(R, u_arcade, u_asterism);
  }

  // 3. Depth-Based Translucent Shallow Water Body (Chromatic Pastel-Calibrated for ACESFilmic!)
  vec3 heroShallow = srgbToLin(vec3(0.60, 0.83, 0.86));  // Vivid Translucent Sea Glass
  vec3 heroDeep    = srgbToLin(vec3(0.22, 0.43, 0.68));  // Rich Deep Ocean Depth
  vec3 arcShallow  = srgbToLin(vec3(0.17, 0.19, 0.46));  // Deep Cobalt Pool
  vec3 arcDeep     = srgbToLin(vec3(0.06, 0.09, 0.24));  // Midnight Indigo
  vec3 astShallow  = srgbToLin(vec3(0.96, 0.92, 0.85));  // Warm Sunlit Porcelain Ivory
  vec3 astDeep     = srgbToLin(vec3(0.72, 0.87, 0.88));  // Calm Sea-Glass Mineral

  vec3 cShallow = mix(mix(heroShallow, arcShallow, u_arcade), astShallow, u_asterism);
  vec3 cDeep    = mix(mix(heroDeep, arcDeep, u_arcade), astDeep, u_asterism);

  float depthGrad = smoothstep(0.04, 0.86, vUv.y);
  vec3 waterBody = mix(cDeep, cShallow, depthGrad * 0.56 + 0.24);

  // Converging Underwater Caustics from real Laplacian curvature
  float lap = cC.b;
  float caustic = pow(clamp(-lap * 16.5 + slope * 1.5, 0.0, 1.0), 1.65);
  float trough  = clamp(lap * 11.5, 0.0, 0.38);

  vec3 causticCol = mix(
    srgbToLin(vec3(1.0, 0.82, 0.72)),
    mix(srgbToLin(vec3(1.0, 0.54, 0.78)), u_arcadeAccent, 0.55),
    u_arcade
  );
  causticCol = mix(causticCol, srgbToLin(vec3(0.68, 0.86, 0.98)), u_asterism);

  waterBody *= (1.0 - trough * 0.36 * (1.0 - u_asterism * 0.45));
  waterBody += causticCol * caustic * mix(0.42, 0.58, u_arcade) * mix(1.0, 0.44, u_asterism);

  // Pointer optical clarity shimmer
  float ptrDist = length(vWorldPos.xz - u_pointerWorldXZ);
  float ptrGlow = exp(-ptrDist * ptrDist * 0.45) * u_pointerActive;
  waterBody += causticCol * ptrGlow * 0.055 * (1.0 - u_asterism * 0.5);

  // 4. Blend Shallow Water Body & Real Planar Reflection
  vec3 col = mix(waterBody, reflected, reflMix);

  // Restrained thin-film opal glint strictly on active meso ripple crests
  float iridPhase = slope * 9.5 + (1.0 - NdotV) * 2.8 + u_time * 0.2;
  vec3 irid = srgbToLin(0.5 + 0.5 * cos(iridPhase + vec3(0.1, 2.0, 3.9)));
  float iridMask = smoothstep(0.025, 0.17, slope) * (0.14 + 0.2 * u_arcade) * (1.0 - u_asterism * 0.65);
  col = mix(col, mix(col, irid, 0.35), iridMask);

  // 5. Shoreline Architectural AO Contact Seam & Sunlit Meniscus Ring around Hero Emergence
  if (u_heroPresence > 0.02) {
    float aoA = exp(-pow(max(0.0, distA - 0.18) * 2.3, 2.0));
    float aoB = exp(-pow(max(0.0, distB - 0.16) * 2.6, 2.0));
    float contactAO = clamp((aoA * 0.62 + aoB * 0.46) * u_heroPresence, 0.0, 0.72);
    col *= (1.0 - contactAO * 0.34);

    float ringA = exp(-pow((distA - 0.56) * 5.0, 2.0));
    float ringB = exp(-pow((distB - 0.48) * 5.4, 2.0));
    float meniscus = clamp((ringA + ringB * 0.8) * u_heroPresence, 0.0, 1.0);
    col += srgbToLin(vec3(0.99, 0.92, 0.88)) * meniscus * 0.14;
  }

  // 6. Diffused Studio Specular Glints
  vec3 H = normalize(normalize(u_sunDir) + V);
  float specBroad = pow(max(0.0, dot(N, H)), 56.0) * 0.08;
  float specCrisp = pow(max(0.0, dot(N, H)), 260.0) * 0.38;
  vec3 specCol = mix(srgbToLin(vec3(1.0, 0.94, 0.90)), mix(srgbToLin(vec3(1.0, 0.84, 0.50)), u_arcadeAccent, 0.35), u_arcade);
  specCol = mix(specCol, srgbToLin(vec3(0.99, 0.98, 0.96)), u_asterism);
  col += specCol * (specBroad + specCrisp);

  // 7. Seamless Atmospheric Horizon Melt (exact linear match with Sky Cyclorama at y = planeY!)
  float farFade = smoothstep(6.6, 14.0, -vWorldPos.z);
  vec3 horizonMatch = mix(
    mix(srgbToLin(vec3(0.985, 0.765, 0.695)), srgbToLin(vec3(0.22, 0.18, 0.44)), u_arcade),
    srgbToLin(vec3(0.985, 0.945, 0.875)),
    u_asterism
  );
  col = mix(col, horizonMatch, farFade);

  // Ultra-fine photographic film grain dither prevents pastel banding
  float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 37.0) - 0.5) * 0.008;
  col = max(vec3(0.0), col + grain);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class ResonantWaterSurface {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.ShaderMaterial;
  public readonly planeY = -1.35;
  public readonly width = 38;
  public readonly depth = 28;

  constructor(waveTexture: THREE.Texture, simSize: number, isMobile: boolean) {
    const segW = isMobile ? 96 : 168;
    const segD = isMobile ? 72 : 124;
    const geo = new THREE.PlaneGeometry(this.width, this.depth, segW, segD);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      uniforms: {
        u_waveTex: { value: waveTexture },
        u_reflTex: { value: null },
        u_hasRefl: { value: 0 },
        u_reflVP: { value: new THREE.Matrix4() },
        u_planeY: { value: this.planeY },
        u_texel: { value: new THREE.Vector2(1 / simSize, 1 / simSize) },
        u_time: { value: 0 },
        u_swellAmp: { value: 0.022 },
        u_dispScale: { value: 0.14 },
        u_arcade: { value: 0 },
        u_asterism: { value: 0 },
        u_heroPresence: { value: 1 },
        u_sunDir: { value: new THREE.Vector3(0.36, 0.48, -0.80).normalize() },
        u_arcadeAccent: { value: new THREE.Color('#ff6aad') },
        u_contactA: { value: new THREE.Vector2(0.85, -1.45) },
        u_contactB: { value: new THREE.Vector2(1.45, -1.25) },
        u_pointerWorldXZ: { value: new THREE.Vector2(0, 0) },
        u_pointerActive: { value: 0 },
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

  public setReflection(texture: THREE.Texture | null, reflVP: THREE.Matrix4): void {
    this.material.uniforms.u_reflTex.value = texture;
    this.material.uniforms.u_hasRefl.value = texture ? 1.0 : 0.0;
    (this.material.uniforms.u_reflVP.value as THREE.Matrix4).copy(reflVP);
  }

  public update(params: {
    waveTexture: THREE.Texture;
    elapsed: number;
    arcadeBlend: number;
    asterismBlend: number;
    heroPresence: number;
    contactA: [number, number];
    contactB: [number, number];
    arcadeAccent: THREE.Color;
    pointerWorldXZ: [number, number];
    pointerActive: number;
    reducedMotion: boolean;
  }): void {
    this.material.uniforms.u_waveTex.value = params.waveTexture;
    this.material.uniforms.u_time.value = params.reducedMotion ? 0 : params.elapsed;
    this.material.uniforms.u_arcade.value = params.arcadeBlend;
    this.material.uniforms.u_asterism.value = params.asterismBlend;
    this.material.uniforms.u_heroPresence.value = params.heroPresence;
    this.material.uniforms.u_swellAmp.value = params.reducedMotion
      ? 0.008
      : THREE.MathUtils.lerp(0.022, 0.010, params.asterismBlend);
    (this.material.uniforms.u_contactA.value as THREE.Vector2).set(
      params.contactA[0],
      params.contactA[1],
    );
    (this.material.uniforms.u_contactB.value as THREE.Vector2).set(
      params.contactB[0],
      params.contactB[1],
    );
    (this.material.uniforms.u_arcadeAccent.value as THREE.Color).copy(params.arcadeAccent);
    (this.material.uniforms.u_pointerWorldXZ.value as THREE.Vector2).set(
      params.pointerWorldXZ[0],
      params.pointerWorldXZ[1],
    );
    this.material.uniforms.u_pointerActive.value = params.pointerActive;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
