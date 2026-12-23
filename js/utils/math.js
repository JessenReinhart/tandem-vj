export function lerp(a, b, t) { return a + (b - a) * t; }
export function deg2rad(d) { return (d * Math.PI) / 180; }
export function easeInOutSine(x) { return -(Math.cos(Math.PI * x) - 1) / 2; }

export function solveIK(sx, sy, tx, ty, L1, L2, bendDir = 1) {
  const dx = tx - sx;
  const dy = ty - sy;
  const rawDist = Math.hypot(dx, dy) || 0.001;
  const minD = Math.abs(L1 - L2) + 0.5;
  const maxD = L1 + L2 - 0.5;
  const dist = Math.max(minD, Math.min(maxD, rawDist));

  const ux = dx / rawDist;
  const uy = dy / rawDist;
  const hx = sx + ux * dist;
  const hy = sy + uy * dist;

  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));

  const mx = sx + a * ux;
  const my = sy + a * uy;

  const px = -uy;
  const py = ux;

  return {
    ex: mx + bendDir * h * px,
    ey: my + bendDir * h * py,
    hx,
    hy
  };
}

export function simpleHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 6);
}
