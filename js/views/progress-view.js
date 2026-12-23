import { EXERCISES } from '../data/exercises.js';
import { state, uiState, getEx, getProf, getExHistory, getPR, calcVolume, saveState } from '../core/state.js';
import { fmtW, fmtDate } from '../utils/format.js';
import { deleteWorkoutLogCloud } from '../core/firebase-sync.js';
import { renderStrengthChart } from '../components/strength-chart.js';
import { showToast } from '../components/toast.js';

export function setProgressFilter(filter) {
  uiState.progressFilter = filter;
  renderProgress();
}

export function setChartExercise(exId) {
  uiState.chartExId = exId;
  renderProgress();
}

export function toggleHistoryCard(id) {
  uiState.expandedHistoryIds[id] = !uiState.expandedHistoryIds[id];
  renderProgress();
}

export function deleteHistorySession(id) {
  state.history = state.history.filter(h => h.id !== id);
  delete uiState.expandedHistoryIds[id];
  saveState();
  deleteWorkoutLogCloud(id);
  renderProgress();
  showToast('Workout deleted');
}

export function renderProgress() {
  const el = document.getElementById('view-progress');
  const targetProfKey = uiState.progressFilter === 'both'
    ? state.activeProfile
    : (uiState.progressFilter === 'active' ? state.activeProfile : uiState.progressFilter);
  const prof = getProf(targetProfKey);

  const filteredHistory = state.history
    .filter(h => {
      if (uiState.progressFilter === 'both') return true;
      return h.profile === targetProfKey;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalSessions = filteredHistory.length;
  const totalVol = filteredHistory.reduce((acc, s) => acc + calcVolume(s), 0);
  const totalSets = filteredHistory.reduce((acc, s) => acc + s.exercises.reduce((b, e) => b + e.sets.filter(x => x.done).length, 0), 0);

  const strengthExercises = EXERCISES.filter(e => e.type === 'strength');
  const chartPoints = getExHistory(targetProfKey, uiState.chartExId).slice(-8);
  const bestPR = getPR(targetProfKey, uiState.chartExId);
  const latestEst1RM = chartPoints.length ? chartPoints[chartPoints.length - 1].est1RM : 0;

  const topPRs = strengthExercises
    .map(ex => ({ ex, pr: getPR(targetProfKey, ex.id) }))
    .filter(item => item.pr > 0)
    .sort((a, b) => b.pr - a.pr)
    .slice(0, 4);

  el.innerHTML = `
    <div>
      <div class="section-label">Strength & History</div>
      <h1 class="font-display" style="font-size:24px;margin:4px 0 0;">Progress</h1>
    </div>

    <!-- Profile Filter Bar -->
    <div style="display:flex;gap:8px;">
      <button class="filter-pill ${uiState.progressFilter === 'jessen' || (uiState.progressFilter === 'active' && state.activeProfile === 'jessen') ? 'active' : ''}" onclick="setProgressFilter('jessen')">${state.profiles.jessen.name}</button>
      <button class="filter-pill ${uiState.progressFilter === 'vita' || (uiState.progressFilter === 'active' && state.activeProfile === 'vita') ? 'active' : ''}" onclick="setProgressFilter('vita')">${state.profiles.vita.name}</button>
      <button class="filter-pill ${uiState.progressFilter === 'both' ? 'active' : ''}" onclick="setProgressFilter('both')">Both</button>
    </div>

    <!-- KPI Summary Strip -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
      <div class="card" style="padding:12px;">
        <div class="section-label" style="font-size:9px;">Sessions</div>
        <div class="font-mono" style="font-size:20px;font-weight:700;margin-top:4px;">${totalSessions}</div>
      </div>
      <div class="card" style="padding:12px;">
        <div class="section-label" style="font-size:9px;">Volume</div>
        <div class="font-mono" style="font-size:17px;font-weight:700;margin-top:4px;">${totalVol >= 1000 ? (totalVol / 1000).toFixed(1) + 'k' : totalVol} <span style="font-size:10px;color:var(--muted);">${prof.unit}</span></div>
      </div>
      <div class="card" style="padding:12px;">
        <div class="section-label" style="font-size:9px;">Sets Done</div>
        <div class="font-mono" style="font-size:20px;font-weight:700;margin-top:4px;">${totalSets}</div>
      </div>
    </div>

    <!-- Strength Trend Line Chart -->
    <div class="card stack-sm">
      <div class="row-between">
        <div>
          <div class="section-label">${prof.name}'s Strength Trend</div>
          <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:2px;">
            PR: <b style="color:var(--ink);">${bestPR ? fmtW(bestPR) + ' ' + prof.unit : '—'}</b> · Est 1RM: <b style="color:${prof.accent};">${latestEst1RM ? latestEst1RM + ' ' + prof.unit : '—'}</b>
          </div>
        </div>
      </div>
      <select class="dark-input" aria-label="Select exercise for chart" onchange="setChartExercise(this.value)">
        ${strengthExercises.map(ex => `<option value="${ex.id}" ${ex.id === uiState.chartExId ? 'selected' : ''}>${ex.name} (${ex.muscleGroup})</option>`).join('')}
      </select>
      ${renderStrengthChart(chartPoints, prof.unit, prof.accent)}
    </div>

    <!-- Personal Records Grid -->
    ${topPRs.length ? `
      <div class="stack-sm">
        <span class="section-label">${prof.name}'s Personal Records</span>
        <div class="grid-2">
          ${topPRs.map(item => `
            <div class="card-elevated" style="padding:12px;cursor:pointer;" onclick="setChartExercise('${item.ex.id}')">
              <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.ex.name}</div>
              <div class="font-mono" style="font-size:18px;font-weight:700;color:${prof.accent};margin-top:4px;">
                ${fmtW(item.pr)} <span style="font-size:10.5px;color:var(--muted);font-weight:500;">${prof.unit}</span>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Workout History Feed -->
    <div class="stack-sm">
      <div class="row-between">
        <span class="section-label">Recent Workouts</span>
        <span class="section-label">${filteredHistory.length} Logged</span>
      </div>
      ${filteredHistory.length === 0 ? `
        <div class="card" style="text-align:center;padding:24px;color:var(--muted);font-size:13px;">
          No workouts logged yet. Start a split in the Train tab!
        </div>
      ` : filteredHistory.map(h => {
        const hp = getProf(h.profile);
        const vol = calcVolume(h);
        const mins = Math.max(1, Math.round((h.durationSec || 0) / 60));
        const open = Boolean(uiState.expandedHistoryIds[h.id]);
        return `
          <div class="card stack-sm" style="padding:14px;">
            <div class="row-between" style="cursor:pointer;" onclick="toggleHistoryCard('${h.id}')">
              <div>
                <div class="row-center" style="gap:7px;">
                  <span style="width:8px;height:8px;border-radius:50%;background:${hp.accent};"></span>
                  <span style="font-size:14.5px;font-weight:700;">${h.name}</span>
                  ${h.isDemo ? `<span class="chip font-mono" style="padding:1px 6px;font-size:9px;">SAMPLE</span>` : ''}
                  ${mins > 180 ? `<span class="chip font-mono" style="padding:1px 6px;font-size:9px;color:#F59E0B;border-color:rgba(245,158,11,0.4);">⏱ CHECK TIME</span>` : ''}
                </div>
                <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:3px;">
                  ${hp.name} · ${fmtDate(h.date)} · ${mins}m${vol > 0 ? ` · ${vol.toLocaleString()} ${hp.unit}` : ''}
                </div>
              </div>
              <span class="font-mono" style="font-size:11px;color:var(--muted);">${open ? '▲' : '▼'}</span>
            </div>

            ${open ? `
              <div class="stack-sm" style="padding-top:10px;border-top:1px solid var(--border);">
                ${h.exercises.map(ex => {
                  const m = getEx(ex.exerciseId);
                  const setText = ex.sets.map(s => m.type === 'cardio'
                    ? `${fmtW(s.weight)}m · L${s.reps}`
                    : `${fmtW(s.weight)}${hp.unit}×${s.reps}`
                  ).join('  ·  ');
                  return `
                    <div class="card-elevated" style="padding:9px 11px;">
                      <div style="font-size:12.5px;font-weight:700;">${m.name}</div>
                      <div class="font-mono" style="font-size:11px;color:var(--muted);margin-top:3px;">${setText}</div>
                    </div>
                  `;
                }).join('')}
                <div class="row-between" style="padding-top:4px;">
                  <span class="font-mono" style="font-size:10px;color:var(--muted);">${h.exercises.length} exercises</span>
                  <div class="row-center" style="gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                  <button class="btn-pill btn-ghost" style="padding:5px 11px;font-size:11px;color:var(--accent);border-color:var(--accent-dim);" onclick="openEditTimeSheet('${h.id}')">Edit Time</button>
                  <button class="btn-pill btn-accent" style="padding:5px 12px;font-size:11px;" onclick="shareHistoryCard('${h.id}')">Share Card</button>
                  <button class="btn-pill btn-ghost" style="padding:5px 11px;font-size:11px;color:#FF6B6B;" onclick="deleteHistorySession('${h.id}')">Delete</button>
                </div>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('')}
    </div>
  `;
}
