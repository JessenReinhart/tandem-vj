import { EXERCISES } from '../data/exercises.js';
import { state, getEx, getExHistory, touchSession, saveState } from '../core/state.js';
import { syncMemberSlot } from '../core/firebase-sync.js';
import { openSheet, closeSheet } from './sheet.js';
import { renderTrain } from '../views/train-view.js';

export function openAddExerciseSheet() {
  openSheet(`
    <div class="sheet-handle"></div>
    <div class="stack-md">
      <div class="row-between">
        <h3 class="font-display" style="font-size:19px;margin:0;">Add Exercise</h3>
        <button class="btn-pill btn-ghost" style="width:32px;height:32px;padding:0;" onclick="closeSheet()">✕</button>
      </div>
      <div class="stack-sm" style="max-height:58vh;overflow-y:auto;">
        ${EXERCISES.map(ex => `
          <div class="card-elevated row-between" style="padding:12px 14px;cursor:pointer;" onclick="addExToActive('${ex.id}');closeSheet();">
            <div>
              <div style="font-size:14px;font-weight:700;">${ex.name}</div>
              <div style="font-size:11px;color:var(--muted);">${ex.muscleGroup} · ${ex.muscles.join(', ')}</div>
            </div>
            <span class="font-mono" style="color:var(--accent);font-size:12px;font-weight:700;">+ ADD</span>
          </div>
        `).join('')}
      </div>
    </div>
  `);
}

export function addExToActive(exId) {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  const meta = getEx(exId);
  const hist = getExHistory(pk, exId);
  const last = hist.length ? hist[hist.length - 1].best : null;
  const w = last ? last.weight : (meta.type === 'cardio' ? 15 : 10);
  const r = last ? last.reps : (meta.type === 'cardio' ? 7 : 10);
  s.exercises.push({
    exerciseId: exId,
    sets: meta.type === 'cardio'
      ? [{ weight: w, reps: r, done: false }]
      : [{ weight: w, reps: r, done: false }, { weight: w, reps: r, done: false }, { weight: w, reps: r, done: false }]
  });
  touchSession(pk);
  saveState();
  syncMemberSlot(pk, true);
  renderTrain();
}
