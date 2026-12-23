import { showToast } from './toast.js';
import { addExToActive } from './add-exercise-sheet.js';
import { state, getEx } from '../core/state.js';
import { rigControllers, isCardio } from '../engine/rig-scheduler.js';
import { openSheet, closeSheet } from './sheet.js';
import { setTab } from '../core/navigation.js';
import { playWorkoutCountdown } from './countdown.js';

export function openDetailSheet(exId, showStartBtn = true) {
  const ex = getEx(exId);
  const key = `detail-${ex.id}`;
  // Reset rig controller to playing smoothly when opening the inspection sheet
  rigControllers[key] = {
    exId: ex.id,
    playing: true,
    progress: 0.14,
    manualT: null,
    speed: 1,
    isCardio: isCardio(ex.id)
  };

  const hasActive = Boolean(state.activeSessions[state.activeProfile]);
  const ctaLabel = hasActive ? `Add ${ex.name} to Workout` : `Start Session with ${ex.name}`;

  openSheet(`
    <div class="sheet-handle"></div>
    <div class="stack-md">
      <div class="row-between" style="align-items:flex-start;">
        <div>
          <div class="section-label" style="color:var(--accent);">${ex.muscleGroup} · Kinematic Rig</div>
          <h2 class="font-display" style="font-size:21px;margin:3px 0 0;">${ex.name}</h2>
        </div>
        <button class="btn-pill btn-ghost" style="width:34px;height:34px;padding:0;" onclick="closeSheet()" aria-label="Close">✕</button>
      </div>

      <!-- Biomechanical Viewport -->
      <div style="position:relative;border-radius:20px;overflow:hidden;border:1px solid var(--border-strong);background:#0A0A0E;aspect-ratio:240/176;">
        <svg viewBox="0 0 240 176" width="100%" height="100%" style="display:block;" data-rig-key="${key}" data-ex-id="${ex.id}"></svg>
        <span id="phase-${key}" class="font-mono" style="position:absolute;top:10px;left:10px;font-size:10px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(7,7,9,0.84);border:1px solid var(--border-strong);color:var(--accent);">START</span>
        <span id="arc-pct-${key}" class="font-mono" style="position:absolute;top:10px;right:10px;font-size:10px;font-weight:700;padding:4px 9px;border-radius:999px;background:rgba(7,7,9,0.84);border:1px solid var(--border);color:var(--ink);">0%</span>
      </div>

      <!-- Interactive Curved Arc ROM Scrubber -->
      <div class="arc-scrubber-wrap">
        <svg viewBox="0 0 300 44" width="100%" height="44" style="display:block;overflow:visible;">
          <path d="M 24 12 Q 150 40 276 12" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="3" stroke-linecap="round"/>
          <path id="arc-active-${key}" d="M 24 12 Q 150 40 276 12" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="260" stroke-dashoffset="260"/>
          <circle id="arc-handle-${key}" cx="24" cy="12" r="7.5" fill="var(--accent)" stroke="#070709" stroke-width="2.5"/>
        </svg>
        <input type="range" min="0" max="100" value="0" class="arc-range-input" aria-label="Scrub range of motion" oninput="scrubRig('${key}', this.value)"/>
      </div>

      <!-- Transport Controls -->
      <div style="display:grid;grid-template-columns:1.2fr 1fr 1fr 0.85fr;gap:8px;">
        <button id="rig-play-${key}" class="btn-pill btn-accent font-mono" style="padding:10px 8px;font-size:11.5px;" onclick="toggleRigPlay('${key}')">Pause</button>
        <button class="btn-pill btn-ghost font-mono" style="padding:10px 8px;font-size:11.5px;" onclick="snapRig('${key}', 0)">Start</button>
        <button class="btn-pill btn-ghost font-mono" style="padding:10px 8px;font-size:11.5px;" onclick="snapRig('${key}', 1)">Peak</button>
        <button id="rig-speed-${key}" class="btn-pill btn-ghost font-mono" style="padding:10px 8px;font-size:11.5px;" onclick="toggleRigSpeed('${key}')">1×</button>
      </div>

      <!-- Target Muscles -->
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${ex.muscles.map((m, idx) => `<span class="chip ${idx === 0 ? 'chip-accent' : ''}">${m}</span>`).join('')}
      </div>

      <!-- Form Cues -->
      <div class="card-elevated stack-sm" style="padding:14px;">
        <span class="section-label">Execution Cues</span>
        ${ex.cues.map((cue, idx) => `
          <div style="display:flex;gap:10px;align-items:flex-start;font-size:12.5px;line-height:1.45;color:var(--ink);">
            <span class="font-mono" style="color:var(--accent);font-weight:700;flex-shrink:0;">0${idx + 1}</span>
            <span>${cue}</span>
          </div>
        `).join('')}
      </div>

      ${showStartBtn ? `
        <button class="btn-pill btn-accent" style="width:100%;padding:14px;font-size:13.5px;" onclick="startSingleExerciseSession('${ex.id}')">
          ${ctaLabel}
        </button>
      ` : ''}
    </div>
  `);
}

export function startSingleExerciseSession(exId) {
  const pk = state.activeProfile;
  const creatingSession = !state.activeSessions[pk];
  const proceed = () => {
    if (!state.activeSessions[pk]) {
      const meta = getEx(exId);
      state.activeSessions[pk] = { name: `${meta.muscleGroup} Focus`, startedAt: Date.now(), lastActiveAt: Date.now(), exercises: [] };
    }
    addExToActive(exId);
    closeSheet();
    setTab('train');
    showToast(`Added ${getEx(exId).name}`);
  };
  if (creatingSession) playWorkoutCountdown(`${getEx(exId).muscleGroup} Focus`, proceed);
  else proceed();
}
