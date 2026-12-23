import { state, getEx, getProf } from '../core/state.js';
import { fmtW } from '../utils/format.js';
import { openSheet } from './sheet.js';

export function getPartnerLiveActivity() {
  const otherKey = state.activeProfile === 'jessen' ? 'vita' : 'jessen';
  const sess = state.activeSessions[otherKey];
  const updated = Number(state.activeUpdatedAt?.[otherKey]) || 0;
  if (!sess) return null;
  const ageMs = Date.now() - Math.max(updated, sess.startedAt || 0);
  if (ageMs > 45 * 60 * 1000) return null;

  const doneSets = sess.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  const totalSets = sess.exercises.reduce((a, e) => a + e.sets.length, 0);
  const prof = getProf(otherKey);
  const minsAgo = Math.max(0, Math.floor(ageMs / 60000));
  return {
    key: otherKey,
    name: prof.name,
    accent: prof.accent,
    workoutName: sess.name,
    doneSets,
    totalSets,
    minsAgo,
    session: sess
  };
}

export function renderPartnerLiveBanner() {
  const live = getPartnerLiveActivity();
  if (!live) return '';
  return `
    <div class="partner-banner" style="border-color:${live.accent}44;" onclick="openPartnerPeekSheet()">
      <div class="row-center" style="gap:10px;min-width:0;">
        <span class="partner-pulse-dot" style="background:${live.accent};box-shadow:0 0 12px ${live.accent};"></span>
        <div style="min-width:0;">
          <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
            ${live.name} is training right now
          </div>
          <div class="font-mono" style="font-size:10.5px;color:var(--muted);margin-top:2px;">
            ${live.workoutName} · ${live.doneSets}/${live.totalSets} sets · ${live.minsAgo === 0 ? 'just now' : live.minsAgo + 'm ago'}
          </div>
        </div>
      </div>
      <span class="chip font-mono" style="color:${live.accent};background:${live.accent}18;border-color:transparent;flex-shrink:0;">LIVE</span>
    </div>
  `;
}

export function openPartnerPeekSheet() {
  const live = getPartnerLiveActivity();
  if (!live) return;
  const p = getProf(live.key);
  openSheet(`
    <div class="sheet-handle"></div>
    <div class="stack-md">
      <div class="row-between">
        <div>
          <div class="section-label" style="color:${live.accent};">Live Partner Feed</div>
          <h3 class="font-display" style="font-size:20px;margin:2px 0 0;">${live.name} · ${live.workoutName}</h3>
        </div>
        <button class="btn-pill btn-ghost" style="width:32px;height:32px;padding:0;" onclick="closeSheet()">✕</button>
      </div>
      <div class="stack-sm">
        ${live.session.exercises.map(ex => {
          const m = getEx(ex.exerciseId);
          const doneCount = ex.sets.filter(s => s.done).length;
          const summary = ex.sets.map(s => s.done ? (m.type === 'cardio' ? `${s.weight}m` : `${fmtW(s.weight)}${p.unit}×${s.reps}`) : '·').join('  ');
          return `
            <div class="card-elevated" style="padding:11px 13px;">
              <div class="row-between">
                <span style="font-size:13px;font-weight:700;">${m.name}</span>
                <span class="font-mono" style="font-size:11px;color:${live.accent};">${doneCount}/${ex.sets.length}</span>
              </div>
              <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:4px;">${summary}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `);
}
