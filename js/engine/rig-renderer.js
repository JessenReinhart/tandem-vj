import { lerp, deg2rad, easeInOutSine, solveIK } from '../utils/math.js';

export const RIG = {
  bg: '#0A0A0E',
  grid: 'rgba(255,255,255,0.035)',
  floor: 'rgba(255,255,255,0.12)',
  equipDark: '#262630',
  equipLight: '#3A3A47',
  equipEdge: '#525263',
  silhouette: '#2B2B34',
  silhouetteFar: '#1E1E26',
  skeleton: '#E6E6EE',
  skeletonFar: '#6E6E7E'
};

// Static studio chrome (background + grid + floor). Identical for every
// exercise, so it is rendered once per <svg> and never rebuilt per frame.
const RIG_CHROME = `
  <rect width="240" height="176" fill="${RIG.bg}"/>
  <line x1="0" y1="44" x2="240" y2="44" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="0" y1="88" x2="240" y2="88" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="0" y1="132" x2="240" y2="132" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="60" y1="0" x2="60" y2="176" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="120" y1="0" x2="120" y2="176" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="180" y1="0" x2="180" y2="176" stroke="${RIG.grid}" stroke-width="1"/>
  <line x1="18" y1="158" x2="222" y2="158" stroke="${RIG.floor}" stroke-width="1.8" stroke-linecap="round"/>
`;

function svgLine(x1, y1, x2, y2, stroke, width, extra = '') {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
}
function svgBone(x1, y1, x2, y2, width = 9.5, far = false) {
  const outer = far ? RIG.silhouetteFar : RIG.silhouette;
  const inner = far ? RIG.skeletonFar : RIG.skeleton;
  return svgLine(x1, y1, x2, y2, outer, width) + svgLine(x1, y1, x2, y2, inner, far ? 1.5 : 2.1);
}
function svgJoint(x, y, accent, r = 2.6) {
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r + 2.2).toFixed(1)}" fill="${accent}" opacity="0.22"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${accent}"/>`;
}
function svgMuscle(x1, y1, x2, y2, width, accent, p) {
  const op = (0.18 + 0.72 * Math.max(0, Math.min(1, p))).toFixed(2);
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${accent}" stroke-width="${width}" stroke-linecap="round" opacity="${op}"/>`;
}
function svgHead(cx, cy) {
  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9.5" fill="${RIG.silhouette}" stroke="${RIG.skeleton}" stroke-width="1.6"/>`;
}
function svgDumbbell(cx, cy, angleDeg, accent, len = 14) {
  return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
    <line x1="${-len/2}" y1="0" x2="${len/2}" y2="0" stroke="${RIG.equipEdge}" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="${-len/2 - 3.2}" y="-4.8" width="4.4" height="9.6" rx="1.6" fill="${accent}"/>
    <rect x="${len/2 - 1.2}" y="-4.8" width="4.4" height="9.6" rx="1.6" fill="${accent}"/>
  </g>`;
}

export function renderRigSVG(svgEl, exId, phase, accent) {
  if (!svgEl) return;
  const t = Math.max(0, Math.min(1, phase));

  // Only the moving rig is rebuilt each frame; the static chrome lives in
  // its own <g> that is written once per <svg> element.
  let s = '';

  switch (exId) {
    // 1. INCLINE DB PRESS (Side view, 38° incline bench)
    case 'incline_db_press': {
      s += svgLine(98, 120, 98, 158, RIG.equipEdge, 4);
      s += svgLine(154, 91, 158, 158, RIG.equipEdge, 4);
      s += svgLine(96, 120, 116, 120, RIG.equipLight, 8);
      s += svgLine(116, 120, 162, 84, RIG.equipLight, 8);

      s += svgLine(138, 66, 138, 34, accent, 1.4, 'stroke-dasharray="3 3" opacity="0.48"');

      const hx = 138;
      const hy = lerp(66, 34, t);

      const farArm = solveIK(154, 82, hx + 4, hy - 2, 27, 25, -1);
      s += svgBone(154, 82, farArm.ex, farArm.ey, 7, true);
      s += svgBone(farArm.ex, farArm.ey, farArm.hx, farArm.hy, 6.5, true);

      s += svgBone(68, 158, 82, 122, 8.5);
      s += svgBone(82, 122, 110, 117, 9.5);
      s += svgBone(110, 117, 152, 84, 12);
      s += svgHead(167, 72);

      s += svgMuscle(134, 94, 149, 82, 7.5, accent, t);

      const arm = solveIK(152, 84, hx, hy, 27, 25, -1);
      s += svgBone(152, 84, arm.ex, arm.ey, 8.5);
      s += svgBone(arm.ex, arm.ey, arm.hx, arm.hy, 7.8);
      s += svgDumbbell(arm.hx, arm.hy, 0, accent, 15);
      s += svgJoint(152, 84, accent);
      s += svgJoint(arm.ex, arm.ey, accent, 2.3);
      s += svgJoint(arm.hx, arm.hy, accent, 2.2);
      break;
    }

    // 2. SEATED CHEST FLY (Front view, hugging arc)
    case 'chest_fly': {
      s += svgLine(120, 124, 120, 158, RIG.equipEdge, 5);
      s += `<rect x="105" y="68" width="30" height="54" rx="6" fill="${RIG.equipLight}"/>`;
      s += svgLine(98, 122, 142, 122, RIG.equipLight, 7);

      s += svgBone(108, 120, 96, 128, 9);
      s += svgBone(132, 120, 144, 128, 9);
      s += svgBone(96, 128, 96, 158, 8);
      s += svgBone(144, 128, 144, 158, 8);
      s += `<rect x="103" y="72" width="34" height="50" rx="11" fill="${RIG.silhouette}" stroke="${RIG.skeleton}" stroke-width="1.4"/>`;
      s += svgHead(120, 56);

      s += svgMuscle(109, 83, 117, 83, 6.5, accent, t);
      s += svgMuscle(123, 83, 131, 83, 6.5, accent, t);

      s += `<path d="M 58 66 Q 86 56 112 66" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.45"/>`;
      s += `<path d="M 182 66 Q 154 56 128 66" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.45"/>`;

      const elLX = lerp(76, 95, t), elLY = lerp(84, 86, t) + Math.sin(t * Math.PI) * 5;
      const hLX = lerp(58, 111, t), hLY = lerp(76, 76, t) + Math.sin(t * Math.PI) * 3;
      const elRX = 240 - elLX, elRY = elLY;
      const hRX = 240 - hLX, hRY = hLY;

      s += svgBone(103, 76, elLX, elLY, 8);
      s += svgBone(elLX, elLY, hLX, hLY, 7.4);
      s += svgDumbbell(hLX, hLY, 90, accent, 14);

      s += svgBone(137, 76, elRX, elRY, 8);
      s += svgBone(elRX, elRY, hRX, hRY, 7.4);
      s += svgDumbbell(hRX, hRY, 90, accent, 14);

      s += svgJoint(103, 76, accent) + svgJoint(137, 76, accent);
      s += svgJoint(elLX, elLY, accent, 2.2) + svgJoint(elRX, elRY, accent, 2.2);
      break;
    }

    // 3. SEATED SHOULDER PRESS (Front view, 2-bone IK)
    case 'shoulder_press': {
      s += svgLine(120, 124, 120, 158, RIG.equipEdge, 5);
      s += `<rect x="106" y="76" width="28" height="46" rx="6" fill="${RIG.equipLight}"/>`;
      s += svgLine(98, 122, 142, 122, RIG.equipLight, 7);

      s += svgBone(108, 122, 98, 128, 8.5);
      s += svgBone(132, 122, 142, 128, 8.5);
      s += svgBone(98, 128, 98, 158, 7.8);
      s += svgBone(142, 128, 142, 158, 7.8);
      s += `<rect x="103" y="82" width="34" height="42" rx="11" fill="${RIG.silhouette}" stroke="${RIG.skeleton}" stroke-width="1.4"/>`;
      s += svgHead(120, 66);

      s += `<circle cx="103" cy="86" r="6" fill="${accent}" opacity="${(0.22 + 0.72 * t).toFixed(2)}"/>`;
      s += `<circle cx="137" cy="86" r="6" fill="${accent}" opacity="${(0.22 + 0.72 * t).toFixed(2)}"/>`;

      const hxL = lerp(78, 100, t), hy = lerp(66, 38, t);
      const hxR = lerp(162, 140, t);
      const leftArm = solveIK(103, 86, hxL, hy, 24, 24, -1);
      const rightArm = solveIK(137, 86, hxR, hy, 24, 24, +1);

      s += svgLine(78, 66, 100, 38, accent, 1.3, 'stroke-dasharray="3 3" opacity="0.4"');
      s += svgLine(162, 66, 140, 38, accent, 1.3, 'stroke-dasharray="3 3" opacity="0.4"');

      s += svgBone(103, 86, leftArm.ex, leftArm.ey, 8);
      s += svgBone(leftArm.ex, leftArm.ey, leftArm.hx, leftArm.hy, 7.4);
      s += svgDumbbell(leftArm.hx, leftArm.hy, 0, accent, 14);

      s += svgBone(137, 86, rightArm.ex, rightArm.ey, 8);
      s += svgBone(rightArm.ex, rightArm.ey, rightArm.hx, rightArm.hy, 7.4);
      s += svgDumbbell(rightArm.hx, rightArm.hy, 0, accent, 14);

      s += svgJoint(leftArm.ex, leftArm.ey, accent, 2.2) + svgJoint(rightArm.ex, rightArm.ey, accent, 2.2);
      break;
    }

    // 4. DB LATERAL RAISE (Front standing, pure FK)
    case 'lateral_raise': {
      s += svgBone(112, 102, 110, 128, 8.5);
      s += svgBone(110, 128, 108, 158, 7.8);
      s += svgBone(128, 102, 130, 128, 8.5);
      s += svgBone(130, 128, 132, 158, 7.8);
      s += `<rect x="104" y="62" width="32" height="44" rx="10" fill="${RIG.silhouette}" stroke="${RIG.skeleton}" stroke-width="1.4"/>`;
      s += svgHead(120, 46);

      s += `<circle cx="104" cy="66" r="6" fill="${accent}" opacity="${(0.22 + 0.72 * t).toFixed(2)}"/>`;
      s += `<circle cx="136" cy="66" r="6" fill="${accent}" opacity="${(0.22 + 0.72 * t).toFixed(2)}"/>`;

      const L1 = 24, L2 = 23;
      const a1 = deg2rad(lerp(12, 88, t));
      const a2 = a1 - deg2rad(15);

      const exL = 104 - Math.sin(a1) * L1, eyL = 66 + Math.cos(a1) * L1;
      const hxL = exL - Math.sin(a2) * L2, hyL = eyL + Math.cos(a2) * L2;
      const exR = 136 + Math.sin(a1) * L1, eyR = 66 + Math.cos(a1) * L1;
      const hxR = exR + Math.sin(a2) * L2, hyR = eyR + Math.cos(a2) * L2;

      s += svgBone(104, 66, exL, eyL, 7.8);
      s += svgBone(exL, eyL, hxL, hyL, 7.2);
      s += svgDumbbell(hxL, hyL, lerp(12, 88, t), accent, 13);

      s += svgBone(136, 66, exR, eyR, 7.8);
      s += svgBone(exR, eyR, hxR, hyR, 7.2);
      s += svgDumbbell(hxR, hyR, -lerp(12, 88, t), accent, 13);

      s += svgJoint(exL, eyL, accent, 2.2) + svgJoint(exR, eyR, accent, 2.2);
      break;
    }

    // 5. CABLE TRICEP PUSHDOWN (Side view, pinned elbow FK + weight stack)
    case 'tricep_pushdown': {
      s += `<rect x="172" y="20" width="12" height="138" rx="3" fill="${RIG.equipDark}" stroke="${RIG.equipEdge}" stroke-width="1"/>`;
      s += svgLine(178, 22, 132, 24, RIG.equipEdge, 4);
      s += `<circle cx="132" cy="24" r="4.5" fill="${RIG.equipLight}" stroke="${RIG.skeleton}" stroke-width="1.2"/>`;

      const stackY = lerp(118, 84, t);
      s += `<rect x="170" y="${stackY.toFixed(1)}" width="16" height="24" rx="2.5" fill="${accent}" opacity="0.9"/>`;

      s += svgBone(92, 158, 97, 127, 8.2);
      s += svgBone(97, 127, 93, 96, 9);
      s += svgBone(93, 96, 104, 60, 11.5);
      s += svgHead(109, 43);

      const ex = 105, ey = 87, L2 = 27;
      s += svgBone(104, 60, ex, ey, 8.2);
      s += svgMuscle(99, 64, 100, 83, 5.2, accent, t);

      const ang = deg2rad(lerp(-40, 76, t));
      const hx = ex + Math.cos(ang) * L2;
      const hy = ey + Math.sin(ang) * L2;

      s += svgLine(132, 24, hx, hy, RIG.skeleton, 1.6, 'opacity="0.7"');
      s += svgBone(ex, ey, hx, hy, 7.6);
      s += svgLine(hx - 4, hy, hx + 6, hy, accent, 4.5);
      s += svgJoint(104, 60, accent) + svgJoint(ex, ey, accent, 2.5) + svgJoint(hx, hy, accent, 2.2);
      break;
    }

    // 6. LAT PULLDOWN (Front view, 2-bone IK)
    case 'lat_pulldown': {
      s += svgLine(68, 18, 172, 18, RIG.equipEdge, 4);
      s += `<circle cx="120" cy="18" r="4.5" fill="${RIG.equipLight}" stroke="${RIG.skeleton}" stroke-width="1.2"/>`;
      s += svgLine(120, 126, 120, 158, RIG.equipEdge, 5);
      s += svgLine(98, 126, 142, 126, RIG.equipLight, 7);
      s += svgLine(90, 114, 150, 114, RIG.equipEdge, 5.5);

      s += svgBone(106, 124, 100, 158, 8);
      s += svgBone(134, 124, 140, 158, 8);
      s += `<rect x="103" y="84" width="34" height="44" rx="11" fill="${RIG.silhouette}" stroke="${RIG.skeleton}" stroke-width="1.4"/>`;
      s += svgHead(120, 68);

      s += svgMuscle(102, 92, 106, 113, 6, accent, t);
      s += svgMuscle(138, 92, 134, 113, 6, accent, t);

      const barY = lerp(40, 80, t);
      s += svgLine(120, 18, 120, barY, RIG.skeleton, 1.6, 'opacity="0.7"');
      s += svgLine(72, barY, 168, barY, accent, 4.2);

      const leftArm = solveIK(103, 88, 80, barY, 25, 25, -1);
      const rightArm = solveIK(137, 88, 160, barY, 25, 25, +1);

      s += svgBone(103, 88, leftArm.ex, leftArm.ey, 8);
      s += svgBone(leftArm.ex, leftArm.ey, leftArm.hx, leftArm.hy, 7.4);
      s += svgBone(137, 88, rightArm.ex, rightArm.ey, 8);
      s += svgBone(rightArm.ex, rightArm.ey, rightArm.hx, rightArm.hy, 7.4);
      s += svgJoint(leftArm.ex, leftArm.ey, accent, 2.2) + svgJoint(rightArm.ex, rightArm.ey, accent, 2.2);
      s += svgJoint(leftArm.hx, leftArm.hy, accent, 2.2) + svgJoint(rightArm.hx, rightArm.hy, accent, 2.2);
      break;
    }

    // 7. SEATED CABLE ROW (Side view, 2-bone IK)
    case 'seated_row': {
      s += svgLine(60, 122, 60, 158, RIG.equipEdge, 4);
      s += svgLine(118, 122, 118, 158, RIG.equipEdge, 4);
      s += svgLine(52, 122, 126, 122, RIG.equipLight, 8);
      s += svgLine(162, 138, 174, 116, RIG.equipEdge, 5);
      s += `<rect x="188" y="34" width="11" height="124" rx="3" fill="${RIG.equipDark}" stroke="${RIG.equipEdge}" stroke-width="1"/>`;
      s += `<circle cx="186" cy="98" r="4.5" fill="${RIG.equipLight}" stroke="${RIG.skeleton}" stroke-width="1.2"/>`;

      s += svgBone(82, 117, 126, 112, 9);
      s += svgBone(126, 112, 164, 124, 8);

      const sx = lerp(90, 82, t), sy = lerp(74, 70, t);
      s += svgBone(82, 117, sx, sy, 11.5);
      s += svgHead(sx + 2, sy - 17);

      s += svgMuscle(sx - 5, sy + 6, 78, 96, 6, accent, t);

      const hx = lerp(134, 98, t), hy = lerp(92, 98, t);
      const arm = solveIK(sx, sy, hx, hy, 27, 26, +1);

      s += svgLine(186, 98, arm.hx, arm.hy, RIG.skeleton, 1.6, 'opacity="0.7"');
      s += svgBone(sx, sy, arm.ex, arm.ey, 8);
      s += svgBone(arm.ex, arm.ey, arm.hx, arm.hy, 7.4);
      s += svgLine(arm.hx, arm.hy - 5, arm.hx, arm.hy + 5, accent, 4.5);
      s += svgJoint(sx, sy, accent) + svgJoint(arm.ex, arm.ey, accent, 2.3) + svgJoint(arm.hx, arm.hy, accent, 2.2);
      break;
    }

    // 8. DB BICEP CURL (Side view, pinned elbow FK)
    case 'bicep_curl': {
      s += svgBone(112, 158, 114, 127, 8.2);
      s += svgBone(114, 127, 112, 96, 9);
      s += svgBone(112, 96, 112, 60, 11.5);
      s += svgHead(114, 42);

      const ex = 113, ey = 87, L2 = 26;
      s += svgBone(112, 60, ex, ey, 8.2);
      s += svgMuscle(118, 66, 118, 82, 5.5, accent, t);

      const ang = deg2rad(lerp(78, -56, t));
      const hx = ex + Math.cos(ang) * L2;
      const hy = ey + Math.sin(ang) * L2;

      s += svgBone(ex, ey, hx, hy, 7.6);
      s += svgDumbbell(hx, hy, lerp(78, -56, t) + 90, accent, 14);
      s += svgJoint(112, 60, accent) + svgJoint(ex, ey, accent, 2.4) + svgJoint(hx, hy, accent, 2.2);
      break;
    }

    // 9. BARBELL BACK SQUAT (Side view, FK from grounded ankle, bar over midfoot)
    case 'barbell_squat': {
      const ax = 118, ay = 155;
      const L_shin = 34, L_thigh = 36, L_torso = 44;

      const shinA = deg2rad(lerp(5, 28, t));
      const thighA = deg2rad(lerp(-4, -84, t));
      const torsoA = deg2rad(lerp(8, 36, t));

      const kx = ax + Math.sin(shinA) * L_shin, ky = ay - Math.cos(shinA) * L_shin;
      const hx = kx + Math.sin(thighA) * L_thigh, hy = ky - Math.cos(thighA) * L_thigh;
      const sx = hx + Math.sin(torsoA) * L_torso, sy = hy - Math.cos(torsoA) * L_torso;
      const headX = sx + Math.sin(torsoA * 0.7) * 16, headY = sy - Math.cos(torsoA * 0.7) * 16;

      s += svgLine(122, 34, 122, 155, accent, 1.3, 'stroke-dasharray="3 3" opacity="0.35"');

      s += svgLine(ax - 5, 158, ax + 11, 158, RIG.skeleton, 4);
      s += svgBone(ax, ay, kx, ky, 8.2);
      s += svgBone(kx, ky, hx, hy, 9.5);
      s += svgMuscle(lerp(hx, kx, 0.18), lerp(hy, ky, 0.18) - 2, lerp(hx, kx, 0.78), lerp(hy, ky, 0.78) - 2, 6, accent, t);
      s += svgBone(hx, hy, sx, sy, 11.5);
      s += svgHead(headX, headY);

      s += svgBone(sx, sy, sx - 12, sy + 18, 7);
      s += svgBone(sx - 12, sy + 18, sx - 2, sy - 2, 6.5);

      s += `<circle cx="${(sx - 2).toFixed(1)}" cy="${(sy - 2).toFixed(1)}" r="11.5" fill="${accent}" opacity="0.92"/>`;
      s += `<circle cx="${(sx - 2).toFixed(1)}" cy="${(sy - 2).toFixed(1)}" r="4" fill="${RIG.bg}"/>`;
      s += svgJoint(kx, ky, accent, 2.3) + svgJoint(hx, hy, accent, 2.5);
      break;
    }

    // 10. ROMANIAN DEADLIFT (Side view, FK from grounded ankle, vertical bar path)
    case 'romanian_deadlift': {
      const ax = 114, ay = 155;
      const L_shin = 34, L_thigh = 36, L_torso = 44;

      const shinA = deg2rad(lerp(4, 12, t));
      const thighA = deg2rad(lerp(-3, -34, t));
      const torsoA = deg2rad(lerp(5, 70, t));

      const kx = ax + Math.sin(shinA) * L_shin, ky = ay - Math.cos(shinA) * L_shin;
      const hx = kx + Math.sin(thighA) * L_thigh, hy = ky - Math.cos(thighA) * L_thigh;
      const sx = hx + Math.sin(torsoA) * L_torso, sy = hy - Math.cos(torsoA) * L_torso;
      const headX = sx + Math.sin(torsoA) * 15, headY = sy - Math.cos(torsoA) * 15;

      s += svgLine(ax - 5, 158, ax + 11, 158, RIG.skeleton, 4);
      s += svgBone(ax, ay, kx, ky, 8.2);
      s += svgBone(kx, ky, hx, hy, 9.5);
      s += svgMuscle(hx - 3, hy + 2, kx - 4, ky - 2, 6, accent, t);
      s += svgBone(hx, hy, sx, sy, 11.5);
      s += svgHead(headX, headY);

      const handX = sx, handY = sy + 46;
      s += svgBone(sx, sy, handX, handY, 7.6);
      s += `<circle cx="${handX.toFixed(1)}" cy="${handY.toFixed(1)}" r="10.5" fill="${accent}" opacity="0.92"/>`;
      s += `<circle cx="${handX.toFixed(1)}" cy="${handY.toFixed(1)}" r="3.6" fill="${RIG.bg}"/>`;
      s += svgJoint(hx, hy, accent, 2.5) + svgJoint(sx, sy, accent, 2.3);
      break;
    }

    // 11. DUMBBELL GOBLET SQUAT (Side view, FK from grounded ankle, DB at sternum)
    case 'db_goblet_squat': {
      const ax = 118, ay = 155;
      const L_shin = 34, L_thigh = 36, L_torso = 44;

      const shinA = deg2rad(lerp(5, 30, t));
      const thighA = deg2rad(lerp(-4, -88, t));
      const torsoA = deg2rad(lerp(8, 30, t));

      const kx = ax + Math.sin(shinA) * L_shin, ky = ay - Math.cos(shinA) * L_shin;
      const hx = kx + Math.sin(thighA) * L_thigh, hy = ky - Math.cos(thighA) * L_thigh;
      const sx = hx + Math.sin(torsoA) * L_torso, sy = hy - Math.cos(torsoA) * L_torso;
      const headX = sx + Math.sin(torsoA * 0.7) * 16, headY = sy - Math.cos(torsoA * 0.7) * 16;

      s += svgLine(ax - 5, 158, ax + 11, 158, RIG.skeleton, 4);
      s += svgBone(ax, ay, kx, ky, 8.2);
      s += svgBone(kx, ky, hx, hy, 9.5);
      s += svgMuscle(lerp(hx, kx, 0.18), lerp(hy, ky, 0.18) - 2, lerp(hx, kx, 0.78), lerp(hy, ky, 0.78) - 2, 6, accent, t);
      s += svgBone(hx, hy, sx, sy, 11.5);
      s += svgHead(headX, headY);

      const dbX = sx + Math.sin(torsoA * 0.7) * 15, dbY = sy + 8;
      s += svgBone(sx, sy, sx - 10, sy + 6, 7);
      s += svgBone(sx - 10, sy + 6, dbX, dbY, 6.5);
      s += svgDumbbell(dbX, dbY, -70, accent, 13);
      s += svgJoint(kx, ky, accent, 2.3) + svgJoint(hx, hy, accent, 2.5) + svgJoint(sx, sy, accent, 2.2);
      break;
    }

    // 12. SINGLE DUMBBELL RDL (Side view, one-leg hinge, DB trails from one hand)
    case 'single_db_rdl': {
      const ax = 114, ay = 155;
      const L_shin = 34, L_thigh = 36, L_torso = 44;

      const shinA = deg2rad(lerp(4, 10, t));
      const thighA = deg2rad(lerp(-3, -38, t));
      const torsoA = deg2rad(lerp(5, 74, t));

      const kx = ax + Math.sin(shinA) * L_shin, ky = ay - Math.cos(shinA) * L_shin;
      const hx = kx + Math.sin(thighA) * L_thigh, hy = ky - Math.cos(thighA) * L_thigh;
      const sx = hx + Math.sin(torsoA) * L_torso, sy = hy - Math.cos(torsoA) * L_torso;
      const headX = sx + Math.sin(torsoA) * 15, headY = sy - Math.cos(torsoA) * 15;

      s += svgLine(ax - 5, 158, ax + 11, 158, RIG.skeleton, 4);
      s += svgBone(ax, ay, kx, ky, 8.2);
      s += svgBone(kx, ky, hx, hy, 9.5);
      s += svgMuscle(hx - 3, hy + 2, kx - 4, ky - 2, 6, accent, t);
      s += svgBone(hx, hy, sx, sy, 11.5);
      s += svgHead(headX, headY);

      const freeKneeX = hx - 10 + torsoA * 0.08, freeKneeY = hy + 20 + torsoA * 0.25;
      const freeFootX = freeKneeX - 12 - torsoA * 0.12, freeFootY = freeKneeY + 18 - torsoA * 0.1;
      s += svgBone(hx, hy, freeKneeX, freeKneeY, 7.4, true);
      s += svgBone(freeKneeX, freeKneeY, freeFootX, freeFootY, 6.6, true);

      const handX = sx, handY = sy + 46;
      s += svgBone(sx, sy, handX, handY, 7.6);
      s += svgDumbbell(handX, handY, 0, accent, 14);
      s += svgJoint(hx, hy, accent, 2.5) + svgJoint(sx, sy, accent, 2.3);
      break;
    }

    // 13. DUMBBELL CALF RAISE (Side view, heels pivot on a step, DB in one hand)
    case 'db_calf_raise': {
      s += `<rect x="106" y="150" width="52" height="8" rx="1.5" fill="${RIG.equipDark}" stroke="${RIG.equipEdge}" stroke-width="1"/>`;

      const toeX = 130, toeY = 148;
      const footA = deg2rad(lerp(2, 30, t));
      const heelX = toeX - Math.cos(footA) * 15;
      const heelY = toeY - Math.sin(footA) * 15;

      s += svgLine(toeX - 6 - 4, toeY + 2, toeX + 8 - 4, toeY + 2, RIG.skeletonFar, 4);
      s += svgLine(heelX - 4, heelY + 2, toeX + 8 - 4, toeY + 2, RIG.skeletonFar, 4);
      s += svgLine(toeX - 6, toeY, toeX + 8, toeY, RIG.skeleton, 4.2);
      s += svgLine(heelX, heelY, toeX + 8, toeY, RIG.skeleton, 4.2);

      const ax = heelX + 1, ay = heelY - 3;
      const L_shin = 34, L_thigh = 36, L_torso = 44;

      const shinA = deg2rad(lerp(3, 11, t));
      const thighA = deg2rad(lerp(-2, -9, t));
      const torsoA = deg2rad(lerp(2, 6, t));

      const kx = ax + Math.sin(shinA) * L_shin, ky = ay - Math.cos(shinA) * L_shin;
      const hx = kx + Math.sin(thighA) * L_thigh, hy = ky - Math.cos(thighA) * L_thigh;
      const sx = hx + Math.sin(torsoA) * L_torso, sy = hy - Math.cos(torsoA) * L_torso;
      const headX = sx + Math.sin(torsoA) * 15, headY = sy - Math.cos(torsoA) * 15;

      s += svgBone(ax, ay, kx, ky, 8.2);
      s += svgMuscle(lerp(ax, kx, 0.25) - 2, lerp(ay, ky, 0.25), lerp(ax, kx, 0.72) - 2, lerp(ay, ky, 0.72), 5.5, accent, t);
      s += svgBone(kx, ky, hx, hy, 9.5);
      s += svgBone(hx, hy, sx, sy, 11.5);
      s += svgHead(headX, headY);

      const handX = sx, handY = sy + 46;
      s += svgBone(sx, sy, handX, handY, 7.6);
      s += svgDumbbell(handX, handY, 0, accent, 14);
      s += svgJoint(kx, ky, accent, 2.3) + svgJoint(hx, hy, accent, 2.4) + svgJoint(sx, sy, accent, 2.2);
      break;
    }

    // 14. STAIR MASTER (Continuous climbing phase 0..2*PI)
    case 'stair_master': {
      const ang = phase;
      const scroll = (ang / (Math.PI * 2)) % 1;

      s += `<path d="M 148 158 L 194 158 L 188 76 L 154 76 Z" fill="${RIG.equipDark}" stroke="${RIG.equipEdge}" stroke-width="1"/>`;
      s += svgLine(146, 74, 178, 54, RIG.equipEdge, 4);
      s += svgLine(176, 54, 192, 62, RIG.equipLight, 6);

      for (let i = 0; i < 4; i++) {
        const p = (i + scroll) / 4;
        const stepX = lerp(136, 72, p), stepY = lerp(104, 154, p);
        s += svgLine(stepX, stepY, stepX + 24, stepY, RIG.equipEdge, 4.5);
      }

      const f1x = 104 + Math.cos(ang) * 16, f1y = 132 + Math.sin(ang) * 14;
      const f2x = 104 + Math.cos(ang + Math.PI) * 16, f2y = 132 + Math.sin(ang + Math.PI) * 14;
      const hipX = 102, hipY = 92;

      const farLeg = solveIK(hipX, hipY, f2x, f2y, 32, 32, -1);
      const nearLeg = solveIK(hipX, hipY, f1x, f1y, 32, 32, -1);

      s += svgBone(hipX, hipY, farLeg.ex, farLeg.ey, 8, true);
      s += svgBone(farLeg.ex, farLeg.ey, farLeg.hx, farLeg.hy, 7.2, true);

      s += svgBone(hipX, hipY, 112, 52, 11);
      s += svgHead(116, 36);
      const arm = solveIK(112, 52, 146, 74, 22, 22, +1);
      s += svgBone(112, 52, arm.ex, arm.ey, 7);
      s += svgBone(arm.ex, arm.ey, arm.hx, arm.hy, 6.5);

      s += svgBone(hipX, hipY, nearLeg.ex, nearLeg.ey, 8.8);
      s += svgMuscle(hipX, hipY, nearLeg.ex, nearLeg.ey, 5.5, accent, 0.45 + 0.5 * Math.sin(ang));
      s += svgBone(nearLeg.ex, nearLeg.ey, nearLeg.hx, nearLeg.hy, 7.8);
      s += svgJoint(hipX, hipY, accent) + svgJoint(nearLeg.ex, nearLeg.ey, accent, 2.3);
      break;
    }

    // 15. TREADMILL RUN (Continuous running gait 0..2*PI)
    case 'treadmill_run': {
      const ang = phase;
      const bounce = -3.5 * Math.abs(Math.sin(ang));

      s += `<rect x="58" y="148" width="124" height="10" rx="4" fill="${RIG.equipDark}" stroke="${RIG.equipEdge}" stroke-width="1"/>`;
      s += svgLine(164, 148, 178, 76, RIG.equipEdge, 5);
      s += svgLine(166, 76, 186, 72, RIG.equipLight, 6);

      const beltShift = ((ang / (Math.PI * 2)) * 24) % 24;
      for (let bx = 66; bx < 176; bx += 24) {
        const x = 64 + ((bx - 64 - beltShift + 112) % 112);
        s += svgLine(x, 153, x + 8, 153, accent, 2, 'opacity="0.55"');
      }

      const hipX = 108, hipY = 95 + bounce;
      const shX = 114, shY = 56 + bounce;

      function drawLeg(a, far) {
        const thighAng = Math.sin(a) * 0.58;
        const kneeBend = Math.max(0.15, (1 - Math.cos(a - 0.6)) * 0.65);
        const kx = hipX + Math.sin(thighAng) * 28;
        const ky = hipY + Math.cos(thighAng) * 28;
        const shinAng = thighAng - kneeBend;
        const fx = kx + Math.sin(shinAng) * 27;
        const fy = Math.min(146, ky + Math.cos(shinAng) * 27);
        let out = svgBone(hipX, hipY, kx, ky, far ? 7.8 : 8.5, far) + svgBone(kx, ky, fx, fy, far ? 7 : 7.6, far);
        if (!far) out += svgMuscle(hipX, hipY, kx, ky, 5.2, accent, 0.6) + svgJoint(kx, ky, accent, 2.2);
        return out;
      }

      s += drawLeg(ang + Math.PI, true);
      const farArmAng = Math.sin(ang) * 0.65;
      const faEx = shX + Math.sin(farArmAng) * 19, faEy = shY + Math.cos(farArmAng) * 19;
      s += svgBone(shX, shY, faEx, faEy, 6.5, true);
      s += svgBone(faEx, faEy, faEx + 13, faEy - 5, 6, true);

      s += svgBone(hipX, hipY, shX, shY, 11);
      s += svgHead(shX + 3, shY - 16);
      s += drawLeg(ang, false);

      const nearArmAng = Math.sin(ang + Math.PI) * 0.65;
      const naEx = shX + Math.sin(nearArmAng) * 19, naEy = shY + Math.cos(nearArmAng) * 19;
      s += svgBone(shX, shY, naEx, naEy, 7);
      s += svgBone(naEx, naEy, naEx + 14, naEy - 5, 6.5);
      s += svgJoint(shX, shY, accent, 2.2) + svgJoint(hipX, hipY, accent, 2.4);
      break;
    }
  }

  if (!svgEl.__rigBody || svgEl.__rigBody.parentNode !== svgEl) {
    svgEl.innerHTML = `<g class="rig-chrome">${RIG_CHROME}</g><g class="rig-body"></g>`;
    svgEl.__rigBody = svgEl.querySelector('.rig-body');
  }
  svgEl.__rigBody.innerHTML = s;
}
