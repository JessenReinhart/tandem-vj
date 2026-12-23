import { SPLITS } from '../data/exercises.js';
import {
  state, uiState, getEx, getProf, getExHistory, getPR, getWeeklyStats,
  touchSession, saveState
} from '../core/state.js';
import { fmtW, fmtMMSS } from '../utils/format.js';
import { syncMemberSlot, syncWorkoutLog } from '../core/firebase-sync.js';
import { startRestTimer, closeRestTimer } from '../components/rest-timer.js';
import { playWorkoutCountdown } from '../components/countdown.js';
import { openShareCard } from '../components/share-card.js';
import { openAddExerciseSheet } from '../components/add-exercise-sheet.js';
import { renderPartnerLiveBanner } from '../components/partner-banner.js';
import { showToast } from '../components/toast.js';

export function startSplit(splitId) {
  const split = SPLITS.find(s => s.id === splitId);
  if (!split) return;
  playWorkoutCountdown(split.name, () => {
    const pk = state.activeProfile;
    const exercises = split.exercises.map(exId => {
      const meta = getEx(exId);
      const hist = getExHistory(pk, exId);
      const last = hist.length ? hist[hist.length - 1].best : null;
      const w = last ? last.weight : (meta.type === 'cardio' ? 15 : 10);
      const r = last ? last.reps : (meta.type === 'cardio' ? 7 : 10);
      return {
        exerciseId: exId,
        sets: meta.type === 'cardio'
          ? [{ weight: w, reps: r, done: false }]
          : [{ weight: w, reps: r, done: false }, { weight: w, reps: r, done: false }, { weight: w, reps: r, done: false }]
      };
    });
    state.activeSessions[pk] = { name: split.name, startedAt: Date.now(), lastActiveAt: Date.now(), exercises };
    saveState();
    syncMemberSlot(pk, true);
    renderTrain();
    showToast(`Started ${split.name}`);
  });
}

export function startCustomSession() {
  playWorkoutCountdown('Custom Session', () => {
    const pk = state.activeProfile;
    state.activeSessions[pk] = { name: 'Custom Session', startedAt: Date.now(), lastActiveAt: Date.now(), exercises: [] };
    saveState();
    syncMemberSlot(pk, true);
    renderTrain();
    openAddExerciseSheet();
  });
}

export function renderTrain() {
  const el = document.getElementById('view-train');
  const pk = state.activeProfile;
  const prof = getProf(pk);
  const session = state.activeSessions[pk];

  if (!session) {
    if (uiState.workoutTicker) { clearInterval(uiState.workoutTicker); uiState.workoutTicker = null; }
    const wk = getWeeklyStats(pk);
    const jWk = getWeeklyStats('jessen');
    const vWk = getWeeklyStats('vita');

    el.innerHTML = `
      ${renderPartnerLiveBanner()}

      <!-- Editorial Hero Card -->
      <div class="hero-card stack-md">
        <div class="hero-glow"></div>
        <div class="row-between">
          <span class="chip chip-accent font-mono">STREAK · ${Math.max(1, wk.count)} WK</span>
          <span class="chip font-mono">${wk.vol.toLocaleString()} ${prof.unit} VOL</span>
        </div>
        <div>
          <div class="section-label">Ready to lift</div>
          <h1 class="font-display" style="font-size:28px;line-height:1.08;margin:4px 0 0;letter-spacing:-0.02em;">
            Train strong,<br/>${prof.name}.
          </h1>
        </div>
        <button class="btn-pill btn-accent" style="width:100%;padding:14px 20px;font-size:14px;" onclick="startSplit('push')">
          <span>Start Quick Workout</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </div>

      <!-- Horizontal Training Splits -->
      <div class="stack-sm">
        <div class="row-between">
          <span class="section-label">Training Splits</span>
          <span class="section-label" style="color:var(--accent);">Swipe →</span>
        </div>
        <div class="h-scroll">
          ${SPLITS.map(sp => `
            <div class="split-card" onclick="startSplit('${sp.id}')">
              <div class="row-between">
                <span class="chip font-mono">${sp.exercises.length} EX</span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2.3" stroke-linecap="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </div>
              <div>
                <div class="font-display" style="font-size:17px;font-weight:800;margin-bottom:4px;">${sp.name}</div>
                <div style="font-size:11px;color:var(--muted);line-height:1.35;">${sp.focus}</div>
              </div>
            </div>
          `).join('')}
          <div class="split-card" style="border-style:dashed;justify-content:center;align-items:center;text-align:center;gap:8px;" onclick="startCustomSession()">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--accent-dim);color:var(--accent);display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;">+</div>
            <div style="font-size:13px;font-weight:700;">Custom Split</div>
          </div>
        </div>
      </div>

      <!-- Tandem Duo Pulse -->
      <div class="card stack-sm">
        <div class="row-between">
          <span class="section-label">Tandem Duo Pulse</span>
          <span class="section-label">7-Day Sync</span>
        </div>
        <div class="grid-2">
          <div class="card-elevated" style="padding:12px;">
            <div class="row-center" style="margin-bottom:6px;">
              <span style="width:8px;height:8px;border-radius:50%;background:var(--jessen);"></span>
              <span style="font-size:12px;font-weight:700;">${state.profiles.jessen.name}</span>
            </div>
            <div class="font-mono" style="font-size:18px;font-weight:700;">${jWk.sets} <span style="font-size:10px;color:var(--muted);font-weight:500;">sets</span></div>
            <div style="font-size:11px;color:var(--muted);margin-top:2px;">${jWk.count} sessions</div>
          </div>
          <div class="card-elevated" style="padding:12px;">
            <div class="row-center" style="margin-bottom:6px;">
              <span style="width:8px;height:8px;border-radius:50%;background:var(--vita);"></span>
              <span style="font-size:12px;font-weight:700;">${state.profiles.vita.name}</span>
            </div>
            <div class="font-mono" style="font-size:18px;font-weight:700;">${vWk.sets} <span style="font-size:10px;color:var(--muted);font-weight:500;">sets</span></div>
            <div style="font-size:11px;color:var(--muted);margin-top:2px;">${vWk.count} sessions</div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  // ACTIVE WORKOUT MODE
  const totalSets = session.exercises.reduce((a, e) => a + e.sets.length, 0);
  const doneSets = session.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  const pct = totalSets ? Math.round((doneSets / totalSets) * 100) : 0;
  const elapsedSec = Math.floor((Date.now() - session.startedAt) / 1000);

  el.innerHTML = `
    ${renderPartnerLiveBanner()}

    <!-- Live Session Header -->
    <div class="card stack-sm" style="position:sticky;top:0;z-index:20;background:rgba(17,17,20,0.92);backdrop-filter:blur(16px);">
      <div class="row-between">
        <div>
          <div class="row-center">
            <span style="width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:0 0 10px var(--accent);"></span>
            <span class="font-display" style="font-size:17px;font-weight:800;">${session.name}</span>
          </div>
          <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:3px;">
            <span id="live-timer">${fmtMMSS(elapsedSec)}</span> · ${doneSets}/${totalSets} sets
          </div>
        </div>
        <div class="row-center">
          <button class="btn-pill btn-ghost" style="padding:8px 12px;font-size:11px;" onclick="discardSession()">Cancel</button>
          <button class="btn-pill btn-accent" style="padding:8px 15px;font-size:12px;" onclick="finishSession()">Finish</button>
        </div>
      </div>
      <div style="height:4px;background:rgba(255,255,255,0.08);border-radius:999px;overflow:hidden;">
        <div style="height:100%;width:${pct}%;background:var(--accent);transition:width 0.3s ease;"></div>
      </div>
    </div>

    <!-- Exercise Cards -->
    <div class="stack-md">
      ${session.exercises.map((exItem, exIdx) => {
        const meta = getEx(exItem.exerciseId);
        const isC = meta.type === 'cardio';
        const hist = getExHistory(pk, meta.id);
        const last = hist.length ? hist[hist.length - 1].best : null;
        const prevPR = getPR(pk, meta.id);
        const hasNewPR = !isC && exItem.sets.some(s => s.done && Number(s.weight) > prevPR && prevPR > 0);

        return `
          <div class="card stack-sm">
            <div class="row-between" style="align-items:flex-start;">
              <div>
                <div class="row-center" style="flex-wrap:wrap;gap:6px;">
                  <span style="font-size:15px;font-weight:700;">${meta.name}</span>
                  ${hasNewPR ? `<span class="chip chip-accent font-mono" style="padding:2px 7px;font-size:10px;">NEW PR</span>` : ''}
                </div>
                <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:3px;">
                  ${last ? (isC ? `Last: ${fmtW(last.weight)}m · Lvl ${last.reps}` : `Last: ${fmtW(last.weight)}${prof.unit} × ${last.reps}`) : meta.muscleGroup}
                </div>
              </div>
              <div class="row-center">
                <button class="btn-pill btn-ghost" style="padding:6px 11px;font-size:11px;color:var(--accent);border-color:var(--accent-dim);" onclick="openDetailSheet('${meta.id}', false)">
                  Form Rig
                </button>
                <button class="btn-pill btn-ghost" style="width:28px;height:28px;padding:0;font-size:12px;color:var(--muted);" onclick="removeEx(${exIdx})">✕</button>
              </div>
            </div>

            <!-- Column Headers -->
            <div class="set-row section-label" style="padding:2px 6px;font-size:9.5px;">
              <span style="text-align:center;">#</span>
              <span style="text-align:center;">${isC ? 'MIN' : prof.unit.toUpperCase()}</span>
              <span style="text-align:center;">${isC ? 'LVL' : 'REPS'}</span>
              <span style="text-align:center;">OK</span>
            </div>

            <!-- Sets -->
            <div class="stack-sm" style="gap:6px;">
              ${exItem.sets.map((s, sIdx) => `
                <div class="set-row ${s.done ? 'completed' : ''}">
                  <span class="font-mono" style="text-align:center;font-size:12px;color:var(--muted);">${sIdx + 1}</span>
                  <div class="stepper">
                    <button class="step-btn" onclick="stepSet(${exIdx},${sIdx},'weight',${isC ? -1 : -2.5})">−</button>
                    <input class="step-input" type="number" step="0.5" value="${s.weight}" onchange="editSet(${exIdx},${sIdx},'weight',this.value)"/>
                    <button class="step-btn" onclick="stepSet(${exIdx},${sIdx},'weight',${isC ? 1 : 2.5})">+</button>
                  </div>
                  <div class="stepper">
                    <button class="step-btn" onclick="stepSet(${exIdx},${sIdx},'reps',-1)">−</button>
                    <input class="step-input" type="number" step="1" value="${s.reps}" onchange="editSet(${exIdx},${sIdx},'reps',this.value)"/>
                    <button class="step-btn" onclick="stepSet(${exIdx},${sIdx},'reps',1)">+</button>
                  </div>
                  <button class="check-circle ${s.done ? 'done' : ''}" onclick="toggleSet(${exIdx},${sIdx})" aria-label="Complete set">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </button>
                </div>
              `).join('')}
            </div>

            <div class="row-between" style="padding-top:4px;">
              <button class="btn-pill btn-ghost" style="padding:6px 12px;font-size:11px;color:var(--accent);" onclick="addSet(${exIdx})">+ Add Set</button>
              ${exItem.sets.length > 1 ? `<button class="btn-pill btn-ghost" style="padding:6px 10px;font-size:11px;color:var(--muted);" onclick="delSet(${exIdx})">Remove Set</button>` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <button class="btn-pill btn-ghost" style="width:100%;padding:13px;font-size:13px;border-style:dashed;" onclick="openAddExerciseSheet()">
      + Add Exercise
    </button>
  `;

  if (!uiState.workoutTicker) {
    uiState.workoutTicker = setInterval(() => {
      const s = state.activeSessions[state.activeProfile];
      const tEl = document.getElementById('live-timer');
      if (s && tEl) tEl.textContent = fmtMMSS(Math.floor((Date.now() - s.startedAt) / 1000));
    }, 1000);
  }
}

export function stepSet(eI, sI, field, delta) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  touchSession(pk);
  const cur = Number(s.exercises[eI].sets[sI][field]) || 0;
  s.exercises[eI].sets[sI][field] = Math.max(0, Math.round((cur + delta) * 10) / 10);
  saveState();
  syncMemberSlot(pk, false);
  renderTrain();
}
export function editSet(eI, sI, field, val) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  touchSession(pk);
  s.exercises[eI].sets[sI][field] = Math.max(0, Number(val) || 0);
  saveState();
  syncMemberSlot(pk, false);
}
export function toggleSet(eI, sI) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  const st = s.exercises[eI].sets[sI];
  st.done = !st.done;
  touchSession(pk);
  saveState();
  syncMemberSlot(pk, true);
  renderTrain();
  if (st.done) startRestTimer(getProf().defaultRest || 90);
}
export function addSet(eI) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  const sets = s.exercises[eI].sets;
  const prev = sets[sets.length - 1] || { weight: 10, reps: 10 };
  sets.push({ weight: prev.weight, reps: prev.reps, done: false });
  touchSession(pk);
  saveState();
  syncMemberSlot(pk, false);
  renderTrain();
}
export function delSet(eI) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (s.exercises[eI].sets.length > 1) {
    s.exercises[eI].sets.pop();
    touchSession(pk);
    saveState();
    syncMemberSlot(pk, false);
    renderTrain();
  }
}
export function removeEx(eI) {
  const pk = state.activeProfile;
  state.activeSessions[pk].exercises.splice(eI, 1);
  touchSession(pk);
  saveState();
  syncMemberSlot(pk, true);
  renderTrain();
}
export function discardSession() {
  const pk = state.activeProfile;
  state.activeSessions[pk] = null;
  saveState();
  syncMemberSlot(pk, true);
  closeRestTimer();
  renderTrain();
  showToast('Workout cancelled');
}
export function finishSession() {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  const doneEx = s.exercises.map(e => ({ exerciseId: e.exerciseId, sets: e.sets.filter(x => x.done) })).filter(e => e.sets.length > 0);
  if (!doneEx.length) { showToast('Complete at least 1 set first'); return; }
  const lastActive = Math.max(s.lastActiveAt || 0, s.startedAt || 0);
  const tailIdleMs = Date.now() - lastActive;
  const trimmedIdle = tailIdleMs > 15 * 60 * 1000;
  const endMs = trimmedIdle ? lastActive + 2 * 60 * 1000 : Date.now();
  const durationSec = Math.max(60, Math.floor((endMs - s.startedAt) / 1000));
  const newLog = {
    id: 'w-' + Date.now() + '-' + pk[0],
    isDemo: false,
    profile: pk,
    name: s.name,
    date: new Date().toISOString(),
    durationSec,
    exercises: doneEx
  };
  state.history.unshift(newLog);
  state.activeSessions[pk] = null;
  saveState();
  syncWorkoutLog(newLog);
  syncMemberSlot(pk, true);
  closeRestTimer();
  renderTrain();
  showToast(trimmedIdle ? `Saved ${s.name} — idle time trimmed` : `Saved ${s.name}!`);
  setTimeout(() => { openShareCard(newLog.id); }, 700);
}
