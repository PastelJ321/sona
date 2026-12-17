// Uneven shoulders meet a quick return. The oblique cut reappears in S, N and A.
export const letters = [
  'M96 8L86 32C69 21 36 21 36 32C36 43 95 35 95 68C95 97 50 110 1 92L12 67C33 80 62 81 62 70C62 60 3 67 3 34C3 5 49 -9 96 8Z',
  'M150 0C184 0 204 19 204 48C204 81 180 100 148 100C116 100 95 82 95 52C95 18 119 0 150 0ZM155 24C135 24 121 76 144 76C164 76 178 24 155 24Z',
  'M207 98V2H236C243 2 249 7 253 15L280 62L276 2H306V98H277C268 98 264 94 259 85L233 38L237 98Z',
  'M306 98L344 12Q348 2 358 2H391L423 98H387L382 79Q363 73 345 88L341 98ZM352 64Q366 54 377 58L369 22Z',
];
export function drawWordmark() {
  const canvas = document.createElement('canvas');
  canvas.width = 2115;
  canvas.height = 500;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(5, 5);
  ctx.fillStyle = '#fff';
  for (const path of letters) ctx.fill(new Path2D(path), 'evenodd');
  return canvas;
}
