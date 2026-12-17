import * as T from 'three';

// Spine, width, bank angle in degrees. The handles are spaced by distance, not time.
export type Knot = [number, number, number, number, number];
export const current: Knot[] = [
  [-8, 1.7, -1, 1.6, -12],
  [-4.6, 0.39, -1.6, 1.42, -25],
  [-3.35, 0.12, -0.85, 1.15, -74],
  [-2.28, 0.62, 0.42, 0.94, -157],
  [-1.53, 0.33, 0.95, 1.04, -211],
  [-0.66, -0.53, 0.36, 1.42, -282],
  [0.42, -0.36, -0.82, 1.67, -333],
  [1.56, 1.16, -1, 1.02, -404],
  [2.23, 1.29, -0.16, 0.85, -465],
  [3.02, 0.26, 0.79, 1.13, -522],
  [4.23, 0.32, 1, 1.52, -550],
  [7.7, 2, -1, 1.45, -635],
];
export const echo: Knot[] = [
  [-8, 0.4, -4, 0.48, -20],
  [-4.22, 1.2, -3.7, 0.58, -70],
  [-2.94, 1.01, -3, 0.46, -142],
  [-0.85, -0.39, -2.7, 0.22, -220],
  [0.46, 0.24, -3, 0.55, -352],
  [2.12, 0.38, -3.5, 0.38, -374],
  [3.71, -0.56, -2.7, 0.62, -453],
  [6.9, 0.9, -2.5, 0.88, -508],
];
const profile = [
  [-1, 0],
  [-0.99, 0.64],
  [-0.96, 0.91],
  [-0.88, 1],
  [-0.53, 1.15],
  [0, 1.23],
  [0.53, 1.15],
  [0.88, 1],
  [0.96, 0.91],
  [0.99, 0.64],
  [1, 0],
];
const section = [
  ...profile,
  ...profile
    .slice(1, -1)
    .reverse()
    .map(([x, y]) => [x, -y]),
];
const mix = T.MathUtils.lerp;
export function sweep(knots: Knot[], steps: number) {
  const curve = new T.CatmullRomCurve3(knots.map(([x, y, z]) => new T.Vector3(x, y, z)));
  curve.arcLengthDivisions = 900;
  const positions = [],
    uv = [],
    indices = [],
    depth = [],
    centers = [];
  const count = section.length;
  const axis = new T.Vector3(),
    side = new T.Vector3(),
    v = new T.Vector3();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const t = curve.getUtoTmapping(u, 0) * (knots.length - 1);
    const k = Math.min(knots.length - 2, Math.floor(t));
    const fraction = t - k;
    const at = (n: number) => knots[T.MathUtils.clamp(n, 0, knots.length - 1)];
    function cubic(c: number) {
      const a = at(k)[c],
        b = at(k + 1)[c],
        f = fraction;
      return (
        mix(a, b, f * f * (3 - 2 * f)) +
        0.5 * f * (1 - f) * ((1 - f) * (b - at(k - 1)[c]) - f * (at(k + 2)[c] - a))
      );
    }
    const p = curve.getPointAt(u),
      tan = curve.getTangentAt(u);
    axis
      .set(-tan.y, tan.x, 0)
      .normalize()
      .applyAxisAngle(tan, (cubic(4) * Math.PI) / 180);
    side.crossVectors(tan, axis);
    const width = cubic(3),
      thick = 0.042 + 0.069 * width;
    for (let j = 0; j < count; j++) {
      const [x, y] = section[j];
      v.copy(p)
        .addScaledVector(axis, x * width * 0.5)
        .addScaledVector(side, thick * y * 0.5);
      positions.push(v.x, v.y, v.z);
      centers.push(p.x, p.y, p.z);
      uv.push(u, x);
      depth.push(thick);
      if (i === steps) continue;
      const a = i * count + j,
        b = i * count + ((j + 1) % count);
      indices.push(a, a + count, b, b, a + count, b + count);
    }
  }
  for (let j = 1; j < count - 1; j++) {
    const end = steps * count;
    indices.push(0, j, j + 1, end, end + j + 1, end + j);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('centerline', new T.Float32BufferAttribute(centers, 3));
  geo.setAttribute('depth', new T.Float32BufferAttribute(depth, 1));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
