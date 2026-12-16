import * as THREE from 'three';
import type { ChromaticFrameState } from './ChromaticDirector';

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
  float macroSwell =
    sin(pos.x * 0.30 + u_time * 0.34) * cos(pos.z * 0.26 - u_time * 0.24) * u_swellAmp;

  float horizonFade = smoothstep(0.0, 0.16, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  pos.y += (h * u_dispScale + macroSwell) * horizonFade;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;

  vec4 mirrorWorld = vec4(world.x, u_planeY, world.z, 1.0);
  vReflClip = u_reflVP * mirrorWorld;

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA 3.0 — Physically Grounded Architectural Mirror Basin Shader (Cycle 1 Refined).
 *
 * Cycle 1 Fixes:
 * - Soft HDR specular pre-compression (`sampleReflClamped`) BEFORE filtering completely eliminates
 *   the bright white 'X' specular firefly clusters seen in Cycle 1 captures!
 * - Seamless long-range horizon atmospheric melt (`smoothstep(3.8, 12.8, -vWorldPos.z)`) dissolves
 *   the water plane smoothly into the sky cyclorama with zero hard horizontal band.
 */
const WATER_FRAG = `
precision highp float;

uniform sampler2D u_waveTex;
uniform sampler2D u_reflTex;
uniform float u_hasRefl;
uniform vec2 u_texel;
uniform vec2 u_reflTexel;
uniform float u_time;
uniform float u_monumentContact;
uniform vec3 u_sunDir;
uniform vec2 u_contactA;
uniform vec2 u_contactB;
uniform vec2 u_pointerWorldXZ;
uniform float u_pointerActive;

uniform vec3 u_shallow;
uniform vec3 u_deep;
uniform vec3 u_causticCol;
uniform vec3 u_specCol;
uniform vec3 u_horizonCol;
uniform vec3 u_skyZenith;
uniform float u_reflMixBase;
uniform float u_energy;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec4 vReflClip;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Softly compresses extreme HalfFloat specular fireflies BEFORE kernel filtering (zero white X artifacts!)
vec3 sampleReflClamped(vec2 uv) {
  vec3 c = max(vec3(0.0), texture2D(u_reflTex, clamp(uv, vec2(0.004), vec2(0.996))).rgb);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  if (lum > 1.35) {
    float compressed = 1.35 + (lum - 1.35) / (1.0 + (lum - 1.35) * 1.6);
    c *= compressed / lum;
  }
  return min(c, vec3(2.0));
}

void main() {
  vec4 cC = texture2D(u_waveTex, vUv);
  float hL = texture2D(u_waveTex, vUv + vec2(-u_texel.x, 0.0)).r;
  float hR = texture2D(u_waveTex, vUv + vec2( u_texel.x, 0.0)).r;
  float hD = texture2D(u_waveTex, vUv + vec2(0.0, -u_texel.y)).r;
  float hU = texture2D(u_waveTex, vUv + vec2(0.0,  u_texel.y)).r;

  float dx = (hR - hL);
  float dz = (hU - hD);

  // 1. Multi-Scale Surface Normals
  float macroX = cos(vWorldPos.x * 0.34 + u_time * 0.26) * 0.0075;
  float macroZ = sin(vWorldPos.z * 0.30 - u_time * 0.21) * 0.0075;

  float mesoGain = 2.85 + u_energy * 0.48;

  float nearMask = 1.0 - smoothstep(2.5, 13.5, length(vWorldPos.xz - vec2(0.0, 1.8)));
  float microX =
    (sin(vWorldPos.x * 4.2 + vWorldPos.z * 2.0 + u_time * 0.88) * 0.0048 +
     cos(vWorldPos.x * 6.8 - vWorldPos.z * 4.6 - u_time * 0.74) * 0.0028) * (0.4 + 0.6 * nearMask);
  float microZ =
    (cos(vWorldPos.z * 3.8 - vWorldPos.x * 2.2 - u_time * 0.84) * 0.0048 +
     sin(vWorldPos.z * 6.4 + vWorldPos.x * 3.8 + u_time * 0.70) * 0.0028) * (0.4 + 0.6 * nearMask);

  vec3 N = normalize(vec3(
    -(dx * mesoGain + macroX + microX),
    1.0,
    -(dz * mesoGain + macroZ + microZ)
  ));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(dot(N, V), 0.001, 1.0);
  float slope = length(vec2(dx, dz));

  float fresnel = 0.03 + 0.97 * pow(1.0 - NdotV, 4.1);
  float reflMix = clamp(u_reflMixBase * 0.40 + fresnel * 0.66, 0.22, 0.86);

  // 2. Smooth Firefly-Free Planar 3D Reflection (9-tap weighted isotropic tent filter)
  vec2 baseReflUv = (vReflClip.xy / max(0.0001, vReflClip.w)) * 0.5 + 0.5;

  float distA = length(vWorldPos.xz - u_contactA);
  float distB = length(vWorldPos.xz - u_contactB);
  float minContact = min(distA, distB);
  float shoreCalm = mix(1.0, smoothstep(0.2, 1.45, minContact), u_monumentContact);

  vec2 distort = vec2(N.x * 0.068, N.z * 0.042) * (0.48 + 0.52 * shoreCalm);
  vec2 reflUv = clamp(baseReflUv + distort, vec2(0.004), vec2(0.996));

  vec3 reflected;
  if (u_hasRefl > 0.5) {
    vec2 sp = max(u_reflTexel * 1.15, vec2(0.0012 + slope * 0.0032, 0.0022 + slope * 0.0064));
    vec3 cC0 = sampleReflClamped(reflUv);
    vec3 cL  = sampleReflClamped(reflUv + vec2(-sp.x, 0.0));
    vec3 cR  = sampleReflClamped(reflUv + vec2( sp.x, 0.0));
    vec3 cU  = sampleReflClamped(reflUv + vec2(0.0,  sp.y));
    vec3 cD  = sampleReflClamped(reflUv + vec2(0.0, -sp.y));
    vec3 cUL = sampleReflClamped(reflUv + vec2(-sp.x,  sp.y));
    vec3 cUR = sampleReflClamped(reflUv + vec2( sp.x,  sp.y));
    vec3 cDL = sampleReflClamped(reflUv + vec2(-sp.x, -sp.y));
    vec3 cDR = sampleReflClamped(reflUv + vec2( sp.x, -sp.y));
    reflected = cC0 * 0.25 + (cL + cR + cU + cD) * 0.125 + (cUL + cUR + cDL + cDR) * 0.0625;
  } else {
    vec3 R = reflect(-V, N);
    float elev = clamp(R.y, 0.0, 1.0);
    reflected = mix(u_horizonCol, u_skyZenith, smoothstep(0.0, 0.65, elev));
  }

  // 3. Physically Motivated Deep Water Body & Restrained Laplacian Caustics
  float depthGrad = smoothstep(0.06, 0.88, vUv.y);
  vec3 waterBody = mix(u_deep, u_shallow, depthGrad * 0.52 + 0.16);

  float lap = cC.b;
  float caustic = pow(clamp(-lap * 13.5 + slope * 1.1, 0.0, 1.0), 1.9);
  float trough = clamp(lap * 10.0, 0.0, 0.36);

  waterBody *= (1.0 - trough * 0.36);
  waterBody += u_causticCol * caustic * (0.22 + u_energy * 0.14);

  float ptrDist = length(vWorldPos.xz - u_pointerWorldXZ);
  float ptrRipple = exp(-ptrDist * ptrDist * 0.52) * u_pointerActive * smoothstep(0.01, 0.12, slope);
  waterBody += u_specCol * ptrRipple * 0.16;

  // 4. Composite Absorption Body + Attenuated Architectural Reflection
  vec3 col = mix(waterBody, reflected * 0.86, reflMix);

  // 5. Grounded Architectural Shoreline Contact Shadow & Delicate Meniscus
  if (u_monumentContact > 0.02) {
    float aoA = exp(-pow(max(0.0, distA - 0.18) * 1.25, 2.0));
    float aoB = exp(-pow(max(0.0, distB - 0.18) * 1.25, 2.0));
    float contactAO = clamp((aoA * 0.72 + aoB * 0.68) * u_monumentContact, 0.0, 0.80);
    col *= (1.0 - contactAO * 0.54);

    float ringA = exp(-pow((distA - 0.88) * 4.4, 2.0));
    float ringB = exp(-pow((distB - 0.92) * 4.4, 2.0));
    float meniscus = clamp((ringA + ringB * 0.9) * u_monumentContact, 0.0, 1.0);
    col += u_specCol * meniscus * 0.065;
  }

  // 6. Directional Studio Specular Glints
  vec3 H = normalize(normalize(u_sunDir) + V);
  float specBroad = pow(max(0.0, dot(N, H)), 64.0) * 0.055;
  float specCrisp = pow(max(0.0, dot(N, H)), 260.0) * 0.28;
  col += u_specCol * (specBroad + specCrisp);

  // 7. Seamless Long-Range Atmospheric Horizon Dissolve (eliminates hard horizon seam!)
  float farFade = smoothstep(3.6, 12.6, -vWorldPos.z);
  col = mix(col, u_horizonCol, farFade);

  float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 37.0) - 0.5) * 0.0075;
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
  public readonly width = 40;
  public readonly depth = 30;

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
        u_reflTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        u_time: { value: 0 },
        u_swellAmp: { value: 0.017 },
        u_dispScale: { value: 0.12 },
        u_monumentContact: { value: 1 },
        u_sunDir: { value: new THREE.Vector3(0.45, 0.52, -0.72).normalize() },
        u_contactA: { value: new THREE.Vector2(-1.45, -1.35) },
        u_contactB: { value: new THREE.Vector2(1.45, -1.35) },
        u_pointerWorldXZ: { value: new THREE.Vector2(0, 0) },
        u_pointerActive: { value: 0 },
        u_shallow: { value: new THREE.Color('#2A4E5D') },
        u_deep: { value: new THREE.Color('#142E3B') },
        u_causticCol: { value: new THREE.Color('#E9CFA2') },
        u_specCol: { value: new THREE.Color('#F6E6C6') },
        u_horizonCol: { value: new THREE.Color('#EAE2D4') },
        u_skyZenith: { value: new THREE.Color('#7F9FB0') },
        u_reflMixBase: { value: 0.56 },
        u_energy: { value: 0 },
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

  public setReflection(
    texture: THREE.Texture | null,
    reflVP: THREE.Matrix4,
    rw: number,
    rh: number,
  ): void {
    this.material.uniforms.u_reflTex.value = texture;
    this.material.uniforms.u_hasRefl.value = texture ? 1.0 : 0.0;
    (this.material.uniforms.u_reflVP.value as THREE.Matrix4).copy(reflVP);
    (this.material.uniforms.u_reflTexel.value as THREE.Vector2).set(1 / Math.max(1, rw), 1 / Math.max(1, rh));
  }

  public update(params: {
    waveTexture: THREE.Texture;
    elapsed: number;
    chromatic: ChromaticFrameState;
    monumentContact: number;
    contactA: [number, number];
    contactB: [number, number];
    pointerWorldXZ: [number, number];
    pointerActive: number;
    energy: number;
    reducedMotion: boolean;
  }): void {
    const u = this.material.uniforms;
    u.u_waveTex.value = params.waveTexture;
    u.u_time.value = params.reducedMotion ? 0 : params.elapsed;
    u.u_monumentContact.value = params.monumentContact;
    u.u_swellAmp.value = params.reducedMotion ? 0.007 : 0.016;
    (u.u_contactA.value as THREE.Vector2).set(params.contactA[0], params.contactA[1]);
    (u.u_contactB.value as THREE.Vector2).set(params.contactB[0], params.contactB[1]);
    (u.u_pointerWorldXZ.value as THREE.Vector2).set(
      params.pointerWorldXZ[0],
      params.pointerWorldXZ[1],
    );
    u.u_pointerActive.value = params.pointerActive;
    u.u_energy.value = params.energy;

    (u.u_shallow.value as THREE.Color).copy(params.chromatic.waterShallow);
    (u.u_deep.value as THREE.Color).copy(params.chromatic.waterDeep);
    (u.u_causticCol.value as THREE.Color).copy(params.chromatic.waterCaustic);
    (u.u_specCol.value as THREE.Color).copy(params.chromatic.waterSpecular);
    (u.u_horizonCol.value as THREE.Color).copy(params.chromatic.skyHorizon);
    (u.u_skyZenith.value as THREE.Color).copy(params.chromatic.skyZenith);
    u.u_reflMixBase.value = params.chromatic.waterReflectionMix;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
