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
  // Restrained macro architectural swell preserves crisp planar mirror coherence
  float macroSwell =
    sin(pos.x * 0.34 + u_time * 0.36) * cos(pos.z * 0.28 - u_time * 0.25) * u_swellAmp;

  float horizonFade = smoothstep(0.0, 0.15, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  pos.y += (h * u_dispScale + macroSwell) * horizonFade;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;

  // Project flat mirror plane point into planar reflection camera clip space
  vec4 mirrorWorld = vec4(world.x, u_planeY, world.z, 1.0);
  vReflClip = u_reflVP * mirrorWorld;

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA — Unified Reflective Water Stage Shader.
 * Serves as the continuous architectural stage floor across Hero, Bridge, Arcade, and Asterism:
 * - True real-time Planar 3D Reflection of SONA's evolving Resonant Monument & Sky
 * - Multi-scale normals (Macro breeze + Meso GPU PDE waves + Micro capillary facets)
 * - Dynamic shoreline AO contact seam & luminous meniscus tracking the monument's piers across chapters
 * - Linear HDR ACESFilmic pipeline with subtle photographic film-grain dither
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
uniform float u_monumentContact;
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
  vec3 heroSky = mix(srgbToLin(vec3(0.985, 0.765, 0.695)), srgbToLin(vec3(0.835, 0.735, 0.965)), smoothstep(0.0, 0.3, elev));
  heroSky = mix(heroSky, srgbToLin(vec3(0.545, 0.795, 0.985)), smoothstep(0.26, 0.78, elev));

  vec3 arcSky = mix(srgbToLin(vec3(0.21, 0.17, 0.44)), srgbToLin(vec3(0.09, 0.13, 0.32)), smoothstep(0.0, 0.5, elev));
  vec3 astSky = mix(srgbToLin(vec3(0.985, 0.945, 0.875)), srgbToLin(vec3(0.75, 0.885, 0.975)), smoothstep(0.0, 0.65, elev));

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

  // 1. Multi-Scale Surface Normals (Macro swell + Meso PDE ripples + Micro capillary shimmer)
  float macroX = cos(vWorldPos.x * 0.42 + u_time * 0.32) * 0.01;
  float macroZ = sin(vWorldPos.z * 0.38 - u_time * 0.26) * 0.01;

  float mesoGain = mix(3.35, 3.65, u_arcade);
  mesoGain = mix(mesoGain, 2.25, u_asterism);

  float nearMask = 1.0 - smoothstep(2.4, 12.8, length(vWorldPos.xz - vec2(0.0, 2.0)));
  float microX =
    (sin(vWorldPos.x * 4.1 + vWorldPos.z * 2.2 + u_time * 1.05) * 0.007 +
     cos(vWorldPos.x * 6.8 - vWorldPos.z * 4.6 - u_time * 0.85) * 0.0038) * (0.45 + 0.55 * nearMask);
  float microZ =
    (cos(vWorldPos.z * 3.8 - vWorldPos.x * 2.5 - u_time * 0.98) * 0.007 +
     sin(vWorldPos.z * 6.4 + vWorldPos.x * 4.0 + u_time * 0.78) * 0.0038) * (0.45 + 0.55 * nearMask);

  vec3 N = normalize(vec3(
    -(dx * mesoGain + macroX + microX),
    1.0,
    -(dz * mesoGain + macroZ + microZ)
  ));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(dot(N, V), 0.001, 1.0);
  float slope = length(vec2(dx, dz));

  // Physical Schlick Fresnel (IOR 1.333 -> F0 = 0.04) tuned for soft architectural mirror pool
  float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 3.5);
  float reflMix = clamp(0.46 + fresnel * 0.50, 0.42, 0.95);

  // 2. Real-Time 3D Planar Reflection with Soft Horizontal Wave Streaks
  vec2 baseReflUv = (vReflClip.xy / max(0.0001, vReflClip.w)) * 0.5 + 0.5;

  float distA = length(vWorldPos.xz - u_contactA);
  float distB = length(vWorldPos.xz - u_contactB);
  float minContact = min(distA, distB);
  float shoreCalm = mix(1.0, smoothstep(0.18, 1.25, minContact), u_monumentContact);

  vec2 distort = vec2(N.x * 0.082, N.z * 0.048) * (0.46 + 0.54 * shoreCalm);
  vec2 reflUv = clamp(baseReflUv + distort, vec2(0.004), vec2(0.996));

  vec3 reflected;
  if (u_hasRefl > 0.5) {
    float disp = clamp(slope * 0.036, 0.0, 0.0068) * mix(1.0, 1.3, u_arcade);
    vec2 uvR = clamp(reflUv + vec2(disp, 0.0), vec2(0.004), vec2(0.996));
    vec2 uvB = clamp(reflUv - vec2(disp, 0.0), vec2(0.004), vec2(0.996));

    float blurY = 0.002 + slope * 0.0052;
    vec3 cCenter = vec3(
      texture2D(u_reflTex, uvR).r,
      texture2D(u_reflTex, reflUv).g,
      texture2D(u_reflTex, uvB).b
    );
    vec3 cUp = texture2D(u_reflTex, clamp(reflUv + vec2(0.0, blurY), vec2(0.004), vec2(0.996))).rgb;
    vec3 cDn = texture2D(u_reflTex, clamp(reflUv - vec2(0.0, blurY), vec2(0.004), vec2(0.996))).rgb;
    reflected = cCenter * 0.58 + (cUp + cDn) * 0.21;
  } else {
    vec3 R = reflect(-V, N);
    R.y = max(0.015, R.y);
    reflected = sampleFallbackSky(R, u_arcade, u_asterism);
  }

  // 3. Unified Translucent Shallow Water Body (One Chromatic World, Three Atmospheric Shifts)
  vec3 heroShallow = srgbToLin(vec3(0.58, 0.82, 0.85));  // Translucent Sea Glass
  vec3 heroDeep    = srgbToLin(vec3(0.21, 0.41, 0.66));  // Deep Ocean Foundation
  vec3 arcShallow  = srgbToLin(vec3(0.16, 0.19, 0.46));  // Deep Cobalt Pool
  vec3 arcDeep     = srgbToLin(vec3(0.06, 0.09, 0.24));  // Midnight Indigo
  vec3 astShallow  = srgbToLin(vec3(0.96, 0.92, 0.85));  // Sunlit Porcelain Ivory
  vec3 astDeep     = srgbToLin(vec3(0.70, 0.86, 0.88));  // Quiet Sea-Glass Mineral

  vec3 cShallow = mix(mix(heroShallow, arcShallow, u_arcade), astShallow, u_asterism);
  vec3 cDeep    = mix(mix(heroDeep, arcDeep, u_arcade), astDeep, u_asterism);

  float depthGrad = smoothstep(0.04, 0.86, vUv.y);
  vec3 waterBody = mix(cDeep, cShallow, depthGrad * 0.56 + 0.24);

  // Real Laplacian-driven Underwater Caustics
  float lap = cC.b;
  float caustic = pow(clamp(-lap * 16.0 + slope * 1.45, 0.0, 1.0), 1.68);
  float trough  = clamp(lap * 11.0, 0.0, 0.36);

  vec3 causticCol = mix(
    srgbToLin(vec3(1.0, 0.83, 0.74)),
    mix(srgbToLin(vec3(1.0, 0.54, 0.78)), u_arcadeAccent, 0.55),
    u_arcade
  );
  causticCol = mix(causticCol, srgbToLin(vec3(0.68, 0.86, 0.97)), u_asterism);

  waterBody *= (1.0 - trough * 0.34 * (1.0 - u_asterism * 0.45));
  waterBody += causticCol * caustic * mix(0.38, 0.56, u_arcade) * mix(1.0, 0.42, u_asterism);

  // Subtle pointer proximity optical clarity shimmer
  float ptrDist = length(vWorldPos.xz - u_pointerWorldXZ);
  float ptrGlow = exp(-ptrDist * ptrDist * 0.44) * u_pointerActive;
  waterBody += causticCol * ptrGlow * 0.05 * (1.0 - u_asterism * 0.5);

  // 4. Blend Shallow Water Body & Real Planar Reflection
  vec3 col = mix(waterBody, reflected, reflMix);

  // Restrained thin-film opal sheen strictly on active wave crests
  float iridPhase = slope * 9.2 + (1.0 - NdotV) * 2.8 + u_time * 0.2;
  vec3 irid = srgbToLin(0.5 + 0.5 * cos(iridPhase + vec3(0.1, 2.0, 3.9)));
  float iridMask = smoothstep(0.028, 0.17, slope) * (0.12 + 0.18 * u_arcade) * (1.0 - u_asterism * 0.65);
  col = mix(col, mix(col, irid, 0.34), iridMask);

  // 5. Dynamic Shoreline Architectural AO Contact Seam & Sunlit Meniscus around Monument Piers
  if (u_monumentContact > 0.02) {
    float aoA = exp(-pow(max(0.0, distA - 0.22) * 2.1, 2.0));
    float aoB = exp(-pow(max(0.0, distB - 0.20) * 2.3, 2.0));
    float contactAO = clamp((aoA * 0.62 + aoB * 0.48) * u_monumentContact, 0.0, 0.72);
    col *= (1.0 - contactAO * mix(0.32, 0.2, u_asterism));

    float ringA = exp(-pow((distA - 0.62) * 4.6, 2.0));
    float ringB = exp(-pow((distB - 0.56) * 4.8, 2.0));
    float meniscus = clamp((ringA + ringB * 0.85) * u_monumentContact, 0.0, 1.0);
    vec3 meniscusCol = mix(srgbToLin(vec3(0.99, 0.92, 0.88)), u_arcadeAccent, u_arcade * 0.45);
    col += meniscusCol * meniscus * mix(0.13, 0.09, u_asterism);
  }

  // 6. Diffused Studio Specular Glints
  vec3 H = normalize(normalize(u_sunDir) + V);
  float specBroad = pow(max(0.0, dot(N, H)), 56.0) * 0.075;
  float specCrisp = pow(max(0.0, dot(N, H)), 260.0) * 0.36;
  vec3 specCol = mix(srgbToLin(vec3(1.0, 0.94, 0.90)), mix(srgbToLin(vec3(1.0, 0.84, 0.50)), u_arcadeAccent, 0.35), u_arcade);
  specCol = mix(specCol, srgbToLin(vec3(0.99, 0.98, 0.96)), u_asterism);
  col += specCol * (specBroad + specCrisp);

  // 7. Seamless Atmospheric Horizon Melt (exact linear match with Sky Cyclorama at y = planeY)
  float farFade = smoothstep(6.6, 14.0, -vWorldPos.z);
  vec3 horizonMatch = mix(
    mix(srgbToLin(vec3(0.985, 0.765, 0.695)), srgbToLin(vec3(0.21, 0.17, 0.44)), u_arcade),
    srgbToLin(vec3(0.992, 0.955, 0.885)),
    u_asterism
  );
  col = mix(col, horizonMatch, farFade);

  // Ultra-fine photographic film grain dither prevents 8-bit pastel banding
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
    const segW = isMobile ? 84 : 136;
    const segD = isMobile ? 64 : 100;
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
        u_swellAmp: { value: 0.02 },
        u_dispScale: { value: 0.13 },
        u_arcade: { value: 0 },
        u_asterism: { value: 0 },
        u_monumentContact: { value: 1 },
        u_sunDir: { value: new THREE.Vector3(0.36, 0.48, -0.80).normalize() },
        u_arcadeAccent: { value: new THREE.Color('#ff6aad') },
        u_contactA: { value: new THREE.Vector2(-0.6, -1.2) },
        u_contactB: { value: new THREE.Vector2(2.2, -1.2) },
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
    monumentContact: number;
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
    this.material.uniforms.u_monumentContact.value = params.monumentContact;
    this.material.uniforms.u_swellAmp.value = params.reducedMotion
      ? 0.008
      : THREE.MathUtils.lerp(0.02, 0.009, params.asterismBlend);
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
