import * as T from 'three';
import { current, echo, sweep } from './Sweep';
import { vertexShader, fragmentShader } from './optics';

// Displacements live in arc-length coordinates. A fixed step keeps propagation
// independent of screen refresh rate, tessellation and pointer sampling.
const N = 96;
interface Grip {
  at: number;
  x: number;
  y: number;
  time: number;
  lift: number;
}
class Strand {
  readonly mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private rest: Float32Array;
  private height = new Float32Array(N + 1);
  private speed = new Float32Array(N + 1);
  private bank = new Float32Array(N + 1);
  private spin = new Float32Array(N + 1);
  constructor(
    private secondary: boolean,
    segments: number,
  ) {
    const geometry = sweep(secondary ? echo : current, segments);
    this.rest = new Float32Array(geometry.attributes.position.array);
    this.mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          resolution: { value: new T.Vector2() },
          transmission: { value: 0 },
          backdrop: { value: null },
          secondary: { value: +secondary },
          mirrorPass: { value: 0 },
        },
      }),
    );
    this.mesh.frustumCulled = false;
  }
  resize(segments: number) {
    if (this.mesh.geometry.attributes.position.count === (segments + 1) * 20) return;
    this.mesh.geometry.dispose();
    this.mesh.geometry = sweep(this.secondary ? echo : current, segments);
    this.rest = new Float32Array(this.mesh.geometry.attributes.position.array);
  }
  kick(at: number, force: number) {
    for (let j = 1; j < N; j++) {
      const weight = Math.exp(-(((j - N * at) / 5) ** 2));
      this.speed[j] = T.MathUtils.clamp(this.speed[j] + weight * force, -6, 6);
      this.spin[j] = T.MathUtils.clamp(this.spin[j] + weight * force * 1.7, -9, 9);
    }
  }
  step(leader?: Strand, grip?: Grip | null) {
    const h = this.height,
      b = this.bank;
    for (let j = 1; j < N; j++) {
      const coupling = leader ? 75 * (leader.height[j] - h[j]) : 0;
      // Hold the contacted segment against a soft constraint even between
      // pointer samples. Only the immediate neighbourhood follows the finger.
      const weight = grip?.lift ? Math.exp(-(((j - N * grip.at) / 5) ** 2)) : 0;
      const pull = grip ? weight * (210 * (grip.lift - h[j]) - 17 * this.speed[j]) : 0;
      this.speed[j] +=
        (1500 * (h[j - 1] + h[j + 1] - 2 * h[j]) - 37 * h[j] + coupling + pull - 5 * this.speed[j]) / 120;
      this.spin[j] += (950 * (b[j - 1] + b[j + 1] - 2 * b[j]) - 52 * b[j] - 5 * this.spin[j]) / 120;
    }
    for (let j = 1; j < N; j++) {
      h[j] += this.speed[j] / 120;
      b[j] += this.spin[j] / 120;
    }
  }
  deform(time: number) {
    const geo = this.mesh.geometry;
    const { position, centerline, uv } = geo.attributes;
    const rest = this.rest;
    for (let i = 0; i < position.count; i += 20) {
      const s = uv.getX(i) * N,
        j = Math.min(N - 1, Math.floor(s));
      const a =
        T.MathUtils.lerp(this.bank[j], this.bank[j + 1], s - j) +
        0.079 * Math.sin(time * 0.68 - s * 0.105);
      const h =
        T.MathUtils.lerp(this.height[j], this.height[j + 1], s - j) +
        0.052 * Math.sin(time * 0.82 - s * 0.151);
      const ca = Math.cos(a),
        sa = Math.sin(a),
        y = centerline.getY(i),
        z = centerline.getZ(i);
      for (let k = i; k < i + 20; k++) {
        const dy = rest[k * 3 + 1] - y,
          dz = rest[k * 3 + 2] - z;
        position.setXYZ(k, rest[k * 3], y + dy * ca - dz * sa + h, z + dy * sa + dz * ca);
      }
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
  dispose() {
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}

export class GlassRibbonSculpture {
  readonly group = new T.Group();
  private primary = new Strand(false, 320);
  private echo = new Strand(true, 160);
  private anchor: Grip | null = null;
  private accumulator = 0;
  constructor() {
    this.group.add(this.primary.mesh, this.echo.mesh);
  }
  configure(
    aspect: number,
    segments: number,
    width: number,
    height: number,
    texture: T.Texture | null,
    precise: boolean,
  ) {
    this.primary.resize(segments);
    this.echo.resize(segments / 2);
    this.group.scale.set(Math.max(0.46, aspect * 0.66), aspect < 0.65 ? 0.92 : 1, 1);
    for (const s of [this.primary, this.echo]) {
      const u = s.mesh.material.uniforms;
      u.resolution.value.set(width, height);
      u.transmission.value = texture && !u.secondary.value ? (precise ? 1 : 0.5) : 0;
      u.backdrop.value = u.secondary.value ? null : texture;
    }
  }
  get front() {
    return this.primary.mesh;
  }
  pick(ray: T.Raycaster) {
    const hit = ray.intersectObjects(this.group.children, false)[0];
    return hit?.uv ? { at: hit.uv.x, point: hit.point } : null;
  }
  grab(at: number, x: number, y: number) {
    this.anchor = { at, x, y, time: performance.now(), lift: 0 };
  }
  drag(x: number, y: number) {
    const start = this.anchor;
    if (!start) return;
    const time = performance.now();
    const dx = x - start.x,
      dy = y - start.y;
    const distance = dx * 1.9 - dy * 3.3;
    start.lift = T.MathUtils.clamp(start.lift + distance, -0.6, 0.6);
    const speed = Math.abs(distance) * 1000 / Math.max(8, time - start.time);
    const force = T.MathUtils.clamp(distance * (3 + Math.min(5, speed)), -1.8, 1.8);
    this.primary.kick(start.at, force);
    Object.assign(start, { x, y, time });
  }
  endDrag() {
    this.anchor = null;
  }
  pulse(at: number) {
    this.primary.kick(at, 5.2);
  }
  setReflectionPassMode(on: boolean) {
    for (const s of [this.primary, this.echo]) s.mesh.material.uniforms.mirrorPass.value = +on;
  }
  update(dt: number, time: number, scroll: number) {
    this.accumulator += dt;
    while (this.accumulator >= 1 / 120) {
      this.primary.step(undefined, this.anchor);
      this.echo.step(this.primary);
      this.accumulator -= 1 / 120;
    }
    this.group.position.y = 0.085 - scroll * 0.35;
    this.group.rotation.z = -0.046 + scroll * 0.13;
    this.primary.deform(time);
    this.echo.deform(time - 0.48);
  }
  dispose() {
    this.primary.dispose();
    this.echo.dispose();
  }
}
