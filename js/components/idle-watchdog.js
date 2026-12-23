import { IDLE_REMIND_MS } from '../config/constants.js';
import { state, getProf, saveState } from '../core/state.js';
import { fmtDur } from '../utils/format.js';
import { syncMemberSlot } from '../core/firebase-sync.js';
import { openSheet, closeSheet } from './sheet.js';
import { showToast } from './toast.js';

export function checkIdleWorkout() {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  if (document.getElementById('sheet-backdrop').classList.contains('open')) return;
  const now = Date.now();
  const lastActive = Math.max(s.lastActiveAt || 0, s.startedAt || 0);
  const idleMs = now - lastActive;
  if (idleMs < IDLE_REMIND_MS) return;
  if (s.lastIdleRemindAt && now - s.lastIdleRemindAt < IDLE_REMIND_MS) return;
  s.lastIdleRemindAt = now;
  saveState();
  syncMemberSlot(pk, false);
  openIdleReminderSheet();
}

export function openIdleReminderSheet() {
  const pk = state.activeProfile;
  const s = state.activeSessions[pk];
  if (!s) return;
  const prof = getProf(pk);
  const elapsedSec = Math.floor((Date.now() - s.startedAt) / 1000);
  const idleSec = Math.floor((Date.now() - Math.max(s.lastActiveAt || 0, s.startedAt || 0)) / 1000);
  const doneSets = s.exercises.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  const totalSets = s.exercises.reduce((a, e) => a + e.sets.length, 0);
  showToast('Still there? Your workout looks idle');
  openSheet(`
    <div class="sheet-handle"></div>
    <div class="stack-md">
      <div class="row-between">
        <div>
          <div class="section-label" style="color:var(--accent);">Idle Workout Check</div>
          <h3 class="font-display" style="font-size:20px;margin:2px 0 0;">Forgot to finish?</h3>
        </div>
        <button class="btn-pill btn-ghost" style="width:32px;height:32px;padding:0;" onclick="closeSheet()">✕</button>
      </div>
      <div class="card-elevated stack-sm" style="padding:14px;">
        <div class="row-between">
          <span style="font-size:13.5px;font-weight:700;">${s.name}</span>
          <span class="font-mono" style="font-size:12px;color:var(--accent);font-weight:700;">${fmtDur(elapsedSec)} total</span>
        </div>
        <div class="font-mono" style="font-size:11px;color:var(--muted);">
          Idle for ${fmtDur(idleSec)} · ${doneSets}/${totalSets} sets done
        </div>
        <div style="font-size:12px;color:var(--muted);line-height:1.45;">
          No sets have been logged in a while. If you wrapped up already, finish now — idle time is trimmed off the saved duration automatically.
        </div>
      </div>
      <button class="btn-pill btn-accent" style="width:100%;padding:13px;font-size:13.5px;" onclick="closeSheet();finishSession();">
        Finish & Save
      </button>
      <button class="btn-pill btn-ghost" style="width:100%;padding:12px;font-size:13px;" onclick="closeSheet()">
        Keep Training
      </button>
      <button class="btn-pill btn-ghost" style="width:100%;padding:10px;font-size:12px;color:#FF6B6B;border-color:transparent;" onclick="closeSheet();discardSession();">
        Discard Workout
      </button>
    </div>
  `);
}
