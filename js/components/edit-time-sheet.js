import { fmtDate, fmtDur } from '../utils/format.js';
import { state, getProf, saveState } from '../core/state.js';
import { syncWorkoutLog } from '../core/firebase-sync.js';
import { openSheet, closeSheet } from './sheet.js';
import { showToast } from './toast.js';
import { renderProgress } from '../views/progress-view.js';

export function openEditTimeSheet(logId) {
  const log = state.history.find(h => h.id === logId);
  if (!log) return;
  const prof = getProf(log.profile);
  const mins = Math.max(1, Math.round((log.durationSec || 0) / 60));
  const h0 = Math.floor(mins / 60), m0 = mins % 60;
  const unlikely = mins > 180;
  openSheet(`
    <div class="sheet-handle"></div>
    <div class="stack-md">
      <div class="row-between">
        <div style="min-width:0;">
          <div class="section-label" style="color:var(--accent);">Fix Saved Time</div>
          <h3 class="font-display" style="font-size:19px;margin:2px 0 0;">${log.name}</h3>
          <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:3px;">
            ${prof.name} · ${fmtDate(log.date)} · saved ${fmtDur(log.durationSec)}
          </div>
        </div>
        <button class="btn-pill btn-ghost" style="width:32px;height:32px;padding:0;" onclick="closeSheet()">✕</button>
      </div>
      ${unlikely ? `
        <div class="card-elevated" style="padding:11px 13px;border-color:rgba(245,158,11,0.4);">
          <div style="font-size:12.5px;font-weight:700;color:#F59E0B;">⏱ This duration looks unlikely</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:3px;line-height:1.45;">
            Over 3 hours usually means the session was left running by mistake. Set the time you actually trained below.
          </div>
        </div>
      ` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
        <div>
          <div class="section-label" style="font-size:9px;">Hours</div>
          <input id="edit-time-h" class="dark-input" type="number" inputmode="numeric" min="0" max="23" step="1" value="${h0}" style="margin-top:5px;"/>
        </div>
        <div>
          <div class="section-label" style="font-size:9px;">Minutes</div>
          <input id="edit-time-m" class="dark-input" type="number" inputmode="numeric" min="0" max="59" step="1" value="${m0}" style="margin-top:5px;"/>
        </div>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        ${[[0, 30], [0, 45], [1, 0], [1, 30], [2, 0]].map(p => `
          <button class="btn-pill btn-ghost" style="padding:6px 12px;font-size:11px;" onclick="setEditTimePreset(${p[0]},${p[1]})">${p[0] ? p[0] + 'h' : ''}${p[0] && p[1] ? ' ' : ''}${p[1] ? p[1] + 'm' : ''}</button>
        `).join('')}
      </div>
      <button class="btn-pill btn-accent" style="width:100%;padding:13px;font-size:13.5px;" onclick="saveEditedTime('${log.id}')">Save Time</button>
    </div>
  `);
}

export function setEditTimePreset(h, m) {
  const hEl = document.getElementById('edit-time-h');
  const mEl = document.getElementById('edit-time-m');
  if (hEl) hEl.value = h;
  if (mEl) mEl.value = m;
}

export function saveEditedTime(logId) {
  const log = state.history.find(x => x.id === logId);
  if (!log) return;
  const h = Math.max(0, Math.min(23, Math.floor(Number(document.getElementById('edit-time-h')?.value) || 0)));
  const m = Math.max(0, Math.min(59, Math.floor(Number(document.getElementById('edit-time-m')?.value) || 0)));
  const totalMin = h * 60 + m;
  if (totalMin < 1) { showToast('Enter a duration of at least 1 minute'); return; }
  log.durationSec = totalMin * 60;
  saveState();
  syncWorkoutLog(log);
  renderProgress();
  closeSheet();
  showToast(`Time fixed to ${fmtDur(log.durationSec)}`);
}
