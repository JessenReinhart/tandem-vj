import { fmtDate, fmtW } from '../utils/format.js';

export function renderStrengthChart(points, unit, accent) {
  if (!points.length) {
    return `
      <div style="height:126px;display:flex;align-items:center;justify-content:center;border-radius:14px;background:var(--bg-base);border:1px dashed var(--border);color:var(--muted);font-size:12px;">
        Log a session with this lift to see your trend
      </div>
    `;
  }

  const w = 320, h = 126;
  const padL = 34, padR = 16, padT = 16, padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = points.map(p => p.maxW);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(2.5, maxV - minV);
  const yMin = Math.max(0, minV - span * 0.25);
  const yMax = maxV + span * 0.25;

  const coords = points.map((p, i) => {
    const x = points.length === 1
      ? padL + plotW / 2
      : padL + (i / (points.length - 1)) * plotW;
    const y = padT + (1 - (p.maxW - yMin) / Math.max(1, yMax - yMin)) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath = coords.length > 1
    ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : '';

  const midVal = (yMin + yMax) / 2;

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;border-radius:14px;background:var(--bg-base);border:1px solid var(--border);">
      <defs>
        <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <!-- Grid lines -->
      <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${(padT + plotH / 2).toFixed(1)}" x2="${w - padR}" y2="${(padT + plotH / 2).toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="rgba(255,255,255,0.09)"/>

      <!-- Y Axis Labels -->
      <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" fill="#8A8A96" font-family="JetBrains Mono, monospace" font-size="9">${fmtW(yMax)}</text>
      <text x="${padL - 6}" y="${(padT + plotH / 2 + 3).toFixed(1)}" text-anchor="end" fill="#5A5A66" font-family="JetBrains Mono, monospace" font-size="9">${fmtW(midVal)}</text>
      <text x="${padL - 6}" y="${padT + plotH + 3}" text-anchor="end" fill="#8A8A96" font-family="JetBrains Mono, monospace" font-size="9">${fmtW(yMin)}</text>

      ${areaPath ? `<path d="${areaPath}" fill="url(#chartGrad)"/>` : ''}
      ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}

      <!-- Data Nodes & Labels -->
      ${coords.map(c => `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4.2" fill="${accent}" stroke="#070709" stroke-width="2"/>
        <text x="${c.x.toFixed(1)}" y="${(c.y - 8).toFixed(1)}" text-anchor="middle" fill="#F5F5F7" font-family="JetBrains Mono, monospace" font-size="9" font-weight="700">${fmtW(c.maxW)}${unit}</text>
        <text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="#8A8A96" font-family="JetBrains Mono, monospace" font-size="8.5">${fmtDate(c.date)}</text>
      `).join('')}
    </svg>
  `;
}
