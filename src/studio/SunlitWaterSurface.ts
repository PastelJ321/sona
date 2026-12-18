import * as THREE from 'three';

const SUNLIT_WATER_VERT = `
uniform sampler2D u_waveTex;
uniform mat4 u_reflVP;
uniform float u_planeY;
uniform float u_time;
uniform float u_swellAmp;
uniform float u_dispScale;
uniform float u_rippleEnabled;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec4 vReflClip;

void main() {
  vUv = uv;
  vec3 pos = position;

  float h = texture2D(u_waveTex, uv).r * u_rippleEnabled;
  // Ultra-calm idle breathing swell so undisturbed water feels serene and clear
  float macroSwell =
    (sin(pos.x * 0.28 + u_time * 0.42) * cos(pos.z * 0.24 - u_time * 0.31)) * u_swellAmp;

  float edgeFade = smoothstep(0.0, 0.14, uv.y) * smoothstep(0.0, 0.12, 1.0 - uv.y);
  pos.y += (h * u_dispScale + macroSwell) * edgeFade;

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;

  vec4 mirrorWorld = vec4(world.x, u_planeY, world.z, 1.0);
  vReflClip = u_reflVP * mirrorWorld;

  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

/**
 * SONA 4.0 — Bright Sunlit Clear Water Shader (inspired by Unseen Interactive Water & Convex Seascape).
 *
 * Completely eliminates dark black/oil petrol water and glowing amber rings:
 * - Translucent Glacial Blue (#D8EFF5) -> Clear Aqua (#BCE0EC) -> Lagoon Blue (#72B5CA) -> Deep Water (#397E9B)
 * - Physical view-angle Schlick Fresnel mixing crisp planar reflection with refracted sunlit seabed caustics
 * - Clean cyan-white sparkling caustics along user pointer wakes & interference crests
 * - Seamless atmospheric melt into Warm Paper horizon (#F4F1E8) connecting Act I to Act II
 */
const SUNLIT_WATER_FRAG = `
precision highp float;

uniform sampler2D u_waveTex;
uniform sampler2D u_reflTex;
uniform float u_hasRefl;
uniform float u_rippleEnabled;
uniform vec2 u_texel;
uniform vec2 u_reflTexel;
uniform float u_time;
uniform vec3 u_sunDir;
uniform vec2 u_pointerWorldXZ;
uniform float u_pointerActive;

uniform vec3 u_shallow;
uniform vec3 u_lagoon;
uniform vec3 u_deep;
uniform vec3 u_causticCol;
uniform vec3 u_specCol;
uniform vec3 u_horizonCol;
uniform vec3 u_skyZenith;

varying vec2 vUv;
varying vec3 vWorldPos;
varying vec4 vReflClip;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Crossing capillary waves focus light where neighbouring rays converge.
// J approximates the Jacobian of the refracted ray footprint on the bed.
float bedLight(vec2 p,float t,float depth) {
  vec2 drift=vec2(sin(dot(p,vec2(.94,.63))+.24*t),cos(dot(p,vec2(-.48,1.1))-.31*t));
  p+=.39*drift;
  vec4 phase=vec4(dot(p,vec2(3.8,1.7)),dot(p,vec2(-1.6,4.2)),
                  dot(p,vec2(5.1,-3.3)),dot(p,vec2(1.8,7.7)))+
             t*vec4(.71,-.57,-.86,1.14);
  vec4 curve=cos(phase)*vec4(.72,.68,.39,.23)*depth;
  float xx=1.-dot(curve,vec4(.83,.13,.705,.052));
  float zz=1.-dot(curve,vec4(.17,.87,.295,.948));
  float xz=dot(curve,vec4(.373,-.333,-.456,.222));
  float area=abs(xx*zz-xz*xz);
  float spread=.048+min(.35,.58*fwidth(area));
  return (.055+.037*drift.x)*spread/(area*area+spread*spread);
}

vec3 sampleReflSoft(vec2 uv) {
  vec3 c = max(vec3(0.0), texture2D(u_reflTex, clamp(uv, vec2(0.004), vec2(0.996))).rgb);
  return min(c, vec3(2.2));
}

void main() {
  vec4 cC = texture2D(u_waveTex, vUv) * u_rippleEnabled;
  float hL = texture2D(u_waveTex, vUv + vec2(-u_texel.x, 0.0)).r * u_rippleEnabled;
  float hR = texture2D(u_waveTex, vUv + vec2( u_texel.x, 0.0)).r * u_rippleEnabled;
  float hD = texture2D(u_waveTex, vUv + vec2(0.0, -u_texel.y)).r * u_rippleEnabled;
  float hU = texture2D(u_waveTex, vUv + vec2(0.0,  u_texel.y)).r * u_rippleEnabled;

  float dx = (hR - hL);
  float dz = (hU - hD);
  float slope = length(vec2(dx, dz));

  // Calm multi-scale sunlit water normals
  vec2 p=vWorldPos.xz;
  float t=u_time;
  vec2 swell=vec2(dot(p,vec2(.78,.49)),dot(p,vec2(-.43,1.34)))+t*vec2(.41,-.52);
  vec2 warp=sin(swell);
  vec2 slopeLarge=vec2(.78,.49)*cos(swell.x)*.018 + vec2(-.43,1.34)*cos(swell.y)*.014;
  vec2 q=p+.21*warp.yx;
  vec2 chop=vec2(.008,.014)*cos(dot(q,vec2(2.65,4.89))-.98*t)
            +vec2(-.006,.011)*sin(dot(q,vec2(-4.31,8.2))+1.16*t);
  float nearMask=1.-smoothstep(.018,.17,length(fwidth(p)));
  chop+=nearMask*(.004+.003*warp.x)*vec2(
    sin(dot(q,vec2(11.,-13.))+.91*t),
    cos(dot(q,vec2(-8.,19.))-1.63*t)+.63*sin(dot(p,vec2(5.,28.))+2.04*t));
  vec2 facets=slopeLarge+chop;
  float mesoGain = .94;
  vec3 N = normalize(vec3(
    -(dx * mesoGain + facets.x),
    1.0,
    -(-dz * mesoGain + facets.y)
  ));

  vec3 V = normalize(cameraPosition - vWorldPos);
  float NdotV = clamp(dot(N, V), 0.001, 1.0);

  // Physical water Schlick Fresnel (F0 = 0.02) — clear luminous aqua water body + crisp mirror reflection!
  float fresnel = 0.02 + 0.98 * pow(1.0 - NdotV, 4.8);
  float reflMix = clamp(0.13 + fresnel * 0.87, 0.13, 0.91);

  // 1. Planar 3D Reflection of Sunlit Sky & Sculpted Glass Ribbon (5-tap smooth filter)
  vec2 baseReflUv = (vReflClip.xy / max(0.0001, vReflClip.w)) * 0.5 + 0.5;
  vec2 distort = vec2(N.x * .38, N.z * .72);
  vec2 reflUv = clamp(baseReflUv + distort, vec2(0.004), vec2(0.996));

  vec3 reflected;
  if (u_hasRefl > 0.5) {
    vec2 sp = max(u_reflTexel * 1.1, vec2(0.0012 + slope * 0.003, 0.002 + slope * 0.005));
    vec3 c0 = sampleReflSoft(reflUv);
    vec3 c1 = sampleReflSoft(reflUv + vec2(-sp.x, 0.0));
    vec3 c2 = sampleReflSoft(reflUv + vec2( sp.x, 0.0));
    vec3 c3 = sampleReflSoft(reflUv + vec2(0.0,  sp.y));
    vec3 c4 = sampleReflSoft(reflUv + vec2(0.0, -sp.y));
    reflected = c0 * 0.4 + (c1 + c2 + c3 + c4) * 0.15;
  } else {
    vec3 R = reflect(-V, N);
    reflected = mix(u_horizonCol, u_skyZenith, smoothstep(0.0, 0.6, clamp(R.y, 0.0, 1.0)));
  }

  // 2. Translucent Depth-Stratified Clear Aqua Water Body + Refracted Sunlit Bed Caustics
  float depthFactor = smoothstep(-6.0, 4.0, vWorldPos.z);
  vec3 waterBody = mix(u_shallow, u_lagoon, smoothstep(0.0, 0.52, depthFactor));
  waterBody = mix(waterBody, u_deep, smoothstep(0.42, 1.0, depthFactor) * 0.72);

  // Simulated refracted bright sunlight caustics dancing on a clean pale sand/chalk pool bed
  float depth=.7+.34*depthFactor+.16*warp.x+.1*warp.y;
  vec3 ray=refract(-V,N,.751);
  vec2 bedUv=p+depth*(ray.xz/max(.35,-ray.y)-.34*u_sunDir.xz);
  float ambientCaustic=bedLight(bedUv,t,depth)*nearMask*.49;
  waterBody*=exp(-vec3(.76,.16,.055)*depth/max(.55,-ray.y));
  waterBody+=vec3(.016,.082,.07)*(1.+.47*warp.y);
  // Dynamic PDE wave-crest caustics & crisp ripple wakes (Unseen Interactive Water sparkle!)
  float lap = cC.b;
  float waveCaustic = pow(clamp(-lap * 16.0 + slope * 1.65, 0.0, 1.0), 1.55) * 0.62;
  float waveTrough = clamp(lap * 9.0, 0.0, 0.24);

  waterBody *= (1.0 - waveTrough * 0.20);
  waterBody += u_causticCol * (ambientCaustic + waveCaustic);

  // Subtle luminous wake trail shimmer right around active pointer motion
  float ptrDist = length(vWorldPos.xz - u_pointerWorldXZ);
  float ptrShimmer = exp(-ptrDist * ptrDist * 0.65) * u_pointerActive * (0.08 + slope * 0.6);
  waterBody += u_specCol * ptrShimmer * 0.22;

  // 3. Optical Composite (Clear Water Absorption + Crisp Sky/Ribbon Reflection)
  vec3 col = mix(waterBody, reflected, reflMix);
  col*=vec3(.84,.99,1.);
  col*=1.-.12*exp(-.27*pow(abs(vWorldPos.z-.26),2.));

  // 4. Clean Sunlit Specular Sparkles
  vec3 H = normalize(normalize(u_sunDir) + V);
  float specBroad = pow(max(0.0, dot(N, H)), 42.0) * 0.08;
  float specCrisp = pow(max(0.0, dot(N, H)), 240.0) * 0.42;
  col += u_specCol * (specBroad + specCrisp);

  // 5. Seamless Atmospheric Horizon Dissolve (pushed back so bright turquoise water shines across foreground & midground!)
  float farFade = smoothstep(3.8, 15.2, -vWorldPos.z);
  col = mix(col, vec3(.99,.985,.95), farFade);

  // Ultra-fine dithering eliminates 8-bit gradient banding
  float grain = (hash12(gl_FragCoord.xy + fract(u_time) * 31.0) - 0.5) * 0.0055;
  col = max(vec3(0.0), col + grain);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class SunlitWaterSurface {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.ShaderMaterial;
  public readonly planeY = -1.25;
  public readonly width = 38;
  public readonly depth = 28;

  constructor(
    waveTexture: THREE.Texture,
    simSize: number,
    lite: boolean,
    rippleEnabled: boolean,
  ) {
    const segW = lite ? 76 : 128;
    const segD = lite ? 58 : 96;
    const geo = new THREE.PlaneGeometry(this.width, this.depth, segW, segD);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      vertexShader: SUNLIT_WATER_VERT,
      fragmentShader: SUNLIT_WATER_FRAG,
      uniforms: {
        u_waveTex: { value: waveTexture },
        u_reflTex: { value: null },
        u_hasRefl: { value: 0 },
        u_rippleEnabled: { value: rippleEnabled ? 1.0 : 0.0 },
        u_reflVP: { value: new THREE.Matrix4() },
        u_planeY: { value: this.planeY },
        u_texel: { value: new THREE.Vector2(1 / simSize, 1 / simSize) },
        u_reflTexel: { value: new THREE.Vector2(1 / 640, 1 / 360) },
        u_time: { value: 0 },
        u_swellAmp: { value: 0.015 },
        u_dispScale: { value: 0.14 },
        u_sunDir: { value: new THREE.Vector3(-.34, .38, -1.).normalize() },
        u_pointerWorldXZ: { value: new THREE.Vector2(0, 0) },
        u_pointerActive: { value: 0 },
        // Bright sunlit Clear Aqua / Lagoon / Deep Water palette (crisp luminous sunlit coastal water!)
        u_shallow: { value: new THREE.Color('#a6deef') },
        u_lagoon: { value: new THREE.Color('#6ac6db') },
        u_deep: { value: new THREE.Color('#278fb6') },
        u_causticCol: { value: new THREE.Color('#E3FBFF') },
        u_specCol: { value: new THREE.Color('#FFFCF4') },
        u_horizonCol: { value: new THREE.Color('#E4F4F7') },
        u_skyZenith: { value: new THREE.Color('#62BEE4') },
      },
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.set(0, this.planeY, -2.2);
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
    (this.material.uniforms.u_reflTexel.value as THREE.Vector2).set(
      1 / Math.max(1, rw),
      1 / Math.max(1, rh),
    );
  }

  public update(params: {
    waveTexture: THREE.Texture;
    elapsed: number;
    pointerWorldXZ: [number, number];
    pointerActive: number;
    reducedMotion: boolean;
  }): void {
    const u = this.material.uniforms;
    u.u_waveTex.value = params.waveTexture;
    u.u_time.value = params.reducedMotion ? 0 : params.elapsed;
    u.u_swellAmp.value = params.reducedMotion ? 0.005 : 0.015;
    (u.u_pointerWorldXZ.value as THREE.Vector2).set(
      params.pointerWorldXZ[0],
      params.pointerWorldXZ[1],
    );
    u.u_pointerActive.value = params.pointerActive;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
