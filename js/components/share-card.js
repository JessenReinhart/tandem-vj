import { state, uiState, getEx, getProf, calcVolume } from '../core/state.js';
import { setTab } from '../core/navigation.js';
import { fmtDur, hexToRgba } from '../utils/format.js';
import { showToast } from './toast.js';

let shareState = { open: false, logId: null, blob: null };

function buildShareStats(log) {
  const prof = getProf(log.profile);
  const setsDone = log.exercises.reduce((b, e) => b + e.sets.filter(x => x.done).length, 0);
  const volume = calcVolume(log);
  const weekAgo = Date.now() - 7 * 86400000;
  const weekCount = state.history.filter(h => h.profile === log.profile && new Date(h.date).getTime() >= weekAgo).length;
  let topSet = null;
  log.exercises.forEach(e => {
    const meta = getEx(e.exerciseId);
    if (meta.type === 'cardio') return;
    e.sets.forEach(s => {
      if (!s.done) return;
      const load = (Number(s.weight) || 0) * (Number(s.reps) || 0);
      if (!topSet || load > topSet.load) topSet = { name: meta.name, weight: s.weight, reps: s.reps, load };
    });
  });
  return {
    prof,
    minutes: Math.max(1, Math.round((log.durationSec || 0) / 60)),
    setsDone,
    volume,
    weekCount,
    exerciseCount: log.exercises.length,
    topSet,
    dateLabel: new Date(log.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  };
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  words.forEach(w => {
    const next = line ? line + ' ' + w : w;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function drawSpacedText(ctx, text, x, y, spacing, align) {
  const chars = String(text).split('');
  const widths = chars.map(c => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : (align === 'right' ? x - total : x);
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + spacing;
  });
  return total;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

async function ensureShareFonts() {
  try {
    await Promise.all([
      document.fonts.load('800 120px Syne'),
      document.fonts.load('700 64px "Space Grotesk"'),
      document.fonts.load('600 40px "JetBrains Mono"'),
      document.fonts.load('700 40px "JetBrains Mono"')
    ]);
    await document.fonts.ready;
  } catch {}
}

function drawShareCard(canvas, log) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const st = buildShareStats(log);
  const accent = st.prof.accent;
  const unit = st.prof.unit;
  const name = String(log.name || 'Workout').toUpperCase();

  // Base
  const bg = ctx.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, '#101015');
  bg.addColorStop(0.55, '#0A0A0E');
  bg.addColorStop(1, '#050507');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Accent glows
  let g1 = ctx.createRadialGradient(W * 0.92, H * 0.14, 0, W * 0.92, H * 0.14, 620);
  g1.addColorStop(0, hexToRgba(accent, 0.26));
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);
  let g2 = ctx.createRadialGradient(W * 0.04, H * 0.9, 0, W * 0.04, H * 0.9, 640);
  g2.addColorStop(0, hexToRgba(accent, 0.18));
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Blueprint grid
  ctx.strokeStyle = 'rgba(255,255,255,0.032)';
  ctx.lineWidth = 2;
  for (let x = 90; x < W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 90; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Diagonal accent streaks (top-left)
  ctx.save();
  ctx.translate(-60, 40);
  ctx.rotate(-0.32);
  [0, 46, 96].forEach((off, i) => {
    ctx.fillStyle = hexToRgba(accent, i === 1 ? 0.55 : 0.16);
    ctx.fillRect(0, off, i === 1 ? 340 : 200, i === 1 ? 12 : 6);
  });
  ctx.restore();

  // Ghost session number
  ctx.save();
  ctx.font = '800 620px Syne, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.strokeStyle = hexToRgba(accent, 0.14);
  ctx.lineWidth = 3;
  ctx.strokeText(String(st.weekCount).padStart(2, '0'), W + 60, H - 300);
  ctx.restore();

  const padX = 84;

  // Top brand row
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.arc(padX + 10, 152, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F5F5F7';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  drawSpacedText(ctx, 'TANDEM', padX + 48, 153, 10, 'left');
  ctx.fillStyle = 'rgba(245,245,247,0.55)';
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  drawSpacedText(ctx, st.prof.name.toUpperCase(), W - padX, 153, 6, 'right');

  // Hairline
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(padX, 212, W - padX * 2, 2);
  ctx.textBaseline = 'alphabetic';

  // Eyebrow
  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = '700 30px "JetBrains Mono", monospace';
  drawSpacedText(ctx, 'WORKOUT COMPLETE', padX, 330, 12, 'left');

  // Title
  ctx.fillStyle = '#F5F5F7';
  ctx.font = '800 104px Syne, sans-serif';
  const titleLines = wrapCanvasText(ctx, name, W - padX * 2);
  let ty = 470;
  titleLines.forEach(l => {
    ctx.fillText(l, padX - 4, ty);
    ty += 116;
  });

  // Hero duration
  const heroY = ty + 130;
  let numW = 0;
  ctx.save();
  ctx.shadowColor = hexToRgba(accent, 0.65);
  ctx.shadowBlur = 90;
  ctx.fillStyle = accent;
  ctx.font = '800 300px Syne, sans-serif';
  numW = ctx.measureText(String(st.minutes)).width;
  ctx.fillText(String(st.minutes), padX - 6, heroY);
  ctx.restore();
  ctx.fillStyle = 'rgba(245,245,247,0.9)';
  ctx.font = '800 64px Syne, sans-serif';
  ctx.fillText('MIN', padX - 6 + numW + 26, heroY - 46);
  ctx.fillStyle = 'rgba(245,245,247,0.45)';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  drawSpacedText(ctx, 'TOTAL TIME ON THE FLOOR', padX, heroY + 66, 8, 'left');

  // Stat grid 2×2
  const gridY = heroY + 150;
  const cellW = (W - padX * 2 - 28) / 2;
  const cellH = 200;
  const stats = [
    { label: 'SETS DONE', value: String(st.setsDone) },
    { label: 'EXERCISES', value: String(st.exerciseCount) },
    { label: 'VOLUME', value: st.volume >= 1000 ? (st.volume / 1000).toFixed(1) + 'K' : String(st.volume), sub: unit },
    { label: 'THIS WEEK', value: String(st.weekCount) }
  ];
  stats.forEach((s, i) => {
    const cx = padX + (i % 2) * (cellW + 28);
    const cy = gridY + Math.floor(i / 2) * (cellH + 28);
    roundRectPath(ctx, cx, cy, cellW, cellH, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(245,245,247,0.5)';
    ctx.font = '600 24px "JetBrains Mono", monospace';
    drawSpacedText(ctx, s.label, cx + 34, cy + 56, 6, 'left');
    ctx.fillStyle = i === 2 && st.volume > 0 ? accent : '#F5F5F7';
    ctx.font = '700 76px Syne, sans-serif';
    ctx.fillText(s.value, cx + 30, cy + 148);
    if (s.sub) {
      const vw = ctx.measureText(s.value).width;
      ctx.fillStyle = 'rgba(245,245,247,0.45)';
      ctx.font = '700 30px "Space Grotesk", sans-serif';
      ctx.fillText(s.sub, cx + 34 + vw + 14, cy + 150);
    }
  });

  // Top set line
  const tsY = gridY + cellH * 2 + 28 + 96;
  if (st.topSet) {
    ctx.fillStyle = 'rgba(245,245,247,0.5)';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    drawSpacedText(ctx, 'TOP SET', padX, tsY, 6, 'left');
    ctx.fillStyle = accent;
    ctx.font = '700 44px "Space Grotesk", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${st.topSet.name} — ${st.topSet.weight}${unit} × ${st.topSet.reps}`, W - padX, tsY);
    ctx.textAlign = 'left';
  } else {
    ctx.fillStyle = 'rgba(245,245,247,0.5)';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    drawSpacedText(ctx, 'CARDIO SESSION', padX, tsY, 6, 'left');
    ctx.fillStyle = accent;
    ctx.font = '700 44px "Space Grotesk", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${st.minutes} minutes of engine work`, W - padX, tsY);
    ctx.textAlign = 'left';
  }

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(padX, H - 236, W - padX * 2, 2);
  ctx.fillStyle = 'rgba(245,245,247,0.55)';
  ctx.font = '600 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(st.dateLabel.toUpperCase(), padX, H - 158);
  ctx.fillStyle = accent;
  drawSpacedText(ctx, 'TRAIN TOGETHER', W - padX, H - 158, 6, 'right');
  ctx.fillStyle = accent;
  ctx.fillRect(padX, H - 108, W - padX * 2, 10);
  ctx.fillStyle = hexToRgba(accent, 0.35);
  ctx.fillRect(padX, H - 108, (W - padX * 2) * 0.38, 10);
}

export async function openShareCard(logId) {
  const log = state.history.find(h => h.id === logId);
  const canvas = document.getElementById('share-canvas');
  if (!log || !canvas) return;
  shareState = { open: true, logId, blob: null };
  const overlay = document.getElementById('share-overlay');
  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');
  await ensureShareFonts();
  if (!shareState.open || shareState.logId !== logId) return;
  drawShareCard(canvas, log);
  canvas.toBlob(b => { if (b && shareState.logId === logId) shareState.blob = b; }, 'image/png');
}

export function closeShareCard() {
  shareState = { open: false, logId: null, blob: null };
  const overlay = document.getElementById('share-overlay');
  if (!overlay) return;
  overlay.classList.remove('active');
  overlay.setAttribute('aria-hidden', 'true');
}

function shareCardFileName(log) {
  const d = new Date(log.date);
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `tandem-${log.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${stamp}.png`;
}

function buildShareCaption(log) {
  const st = buildShareStats(log);
  const bits = [`${st.minutes} min`, `${st.setsDone} sets`];
  if (st.volume > 0) bits.push(`${st.volume.toLocaleString()} ${st.prof.unit} volume`);
  return `${log.name} done ✓ ${bits.join(' · ')} — trained with Tandem`;
}

async function getShareBlob() {
  if (shareState.blob) return shareState.blob;
  const canvas = document.getElementById('share-canvas');
  if (!canvas) return null;
  return new Promise(res => canvas.toBlob(b => res(b), 'image/png'));
}

export async function downloadShareCard() {
  const log = state.history.find(h => h.id === shareState.logId);
  const blob = await getShareBlob();
  if (!log || !blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = shareCardFileName(log);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  showToast('Story card saved');
}

export async function shareCardNow() {
  const log = state.history.find(h => h.id === shareState.logId);
  const blob = await getShareBlob();
  if (!log || !blob) return;
  const file = new File([blob], shareCardFileName(log), { type: 'image/png' });
  const caption = buildShareCaption(log);
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: caption, title: 'Tandem Workout' });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await downloadShareCard();
  showToast('Sharing not supported here — card saved instead');
}

export function shareHistoryCard(logId) {
  if (uiState.currentTab !== 'progress') setTab('progress');
  openShareCard(logId);
}
