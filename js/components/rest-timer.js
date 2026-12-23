import { getProf, touchSession, restState } from '../core/state.js';
import { fmtMMSS } from '../utils/format.js';
import { showToast } from './toast.js';

export function startRestTimer(sec) {
  restState.total = sec;
  restState.remaining = sec;
  restState.visible = true;
  touchSession();
  if (restState.timer) clearInterval(restState.timer);
  updateRestUI();
  restState.timer = setInterval(() => {
    restState.remaining--;
    if (restState.remaining <= 0) {
      restState.remaining = 0;
      clearInterval(restState.timer);
      if (getProf().sound) playChime();
      showToast('Rest complete — next set!');
    }
    updateRestUI();
  }, 1000);
}
export function setRestPreset(sec) { startRestTimer(sec); }
export function addRestSeconds(sec) {
  restState.total += sec;
  restState.remaining += sec;
  updateRestUI();
}
export function closeRestTimer() {
  restState.visible = false;
  if (restState.timer) clearInterval(restState.timer);
  updateRestUI();
}
export function updateRestUI() {
  const pill = document.getElementById('rest-pill');
  pill.classList.toggle('hidden', !restState.visible);
  document.getElementById('rest-time-display').textContent = fmtMMSS(restState.remaining);
  document.getElementById('rest-time-mini').textContent = restState.remaining;
  const arc = document.getElementById('rest-ring-arc');
  const frac = restState.total ? (1 - restState.remaining / restState.total) : 1;
  arc.setAttribute('stroke-dashoffset', (94.25 * frac).toFixed(1));
}
export function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.35);
  } catch {}
}
