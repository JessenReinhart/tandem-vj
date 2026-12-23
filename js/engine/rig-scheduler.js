import { easeInOutSine } from '../utils/math.js';
import { renderRigSVG } from './rig-renderer.js';
import { state } from '../core/state.js';

export const rigControllers = {}; // key -> { exId, playing, progress, manualT, speed, isCardio }

export function isCardio(exId) { return exId === 'stair_master' || exId === 'treadmill_run'; }

export function repTempo(u) {
  if (u < 0.10) return { t: 0, label: 'START' };
  if (u < 0.45) return { t: easeInOutSine((u - 0.10) / 0.35), label: 'CONCENTRIC' };
  if (u < 0.58) return { t: 1, label: 'PEAK HOLD' };
  if (u < 0.92) return { t: 1 - easeInOutSine((u - 0.58) / 0.34), label: 'ECCENTRIC' };
  return { t: 0, label: 'START' };
}

export function ensureRig(key, exId) {
  if (!rigControllers[key]) {
    rigControllers[key] = {
      exId,
      playing: true,
      progress: 0.14,
      manualT: null,
      speed: 1,
      isCardio: isCardio(exId)
    };
  }
  return rigControllers[key];
}

// Update curved SVG arc scrubber handle position along quadratic bezier M 24 14 Q 150 42 276 14
export function updateArcScrubberVisual(key, pct) {
  const handle = document.getElementById(`arc-handle-${key}`);
  const activePath = document.getElementById(`arc-active-${key}`);
  const pctText = document.getElementById(`arc-pct-${key}`);
  if (!handle) return;
  const u = Math.max(0, Math.min(1, pct));
  const p0 = { x: 24, y: 12 }, p1 = { x: 150, y: 40 }, p2 = { x: 276, y: 12 };
  const x = (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * p1.x + u * u * p2.x;
  const y = (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * p1.y + u * u * p2.y;
  handle.setAttribute('cx', x.toFixed(1));
  handle.setAttribute('cy', y.toFixed(1));
  if (activePath) {
    activePath.setAttribute('stroke-dashoffset', (260 * (1 - u)).toFixed(1));
  }
  if (pctText) pctText.textContent = `${Math.round(u * 100)}%`;
}

// Visibility culling for Form Lab animated rigs.
const visibleRigs = new Set();
let rigObserver = null;

let rigScrollPaused = false;
let rigScrollIdleTimer = null;
function markScrollActivity() {
  rigScrollPaused = true;
  if (rigScrollIdleTimer) clearTimeout(rigScrollIdleTimer);
  rigScrollIdleTimer = setTimeout(() => { rigScrollPaused = false; }, 130);
}
export function initScrollPerf() {
  const scroller = document.getElementById('main-scroll');
  if (scroller) scroller.addEventListener('scroll', markScrollActivity, { passive: true });
  window.addEventListener('scroll', markScrollActivity, { passive: true });
}

function getRigObserver() {
  if (rigObserver) return rigObserver;
  rigObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visibleRigs.add(entry.target);
      else visibleRigs.delete(entry.target);
    });
  }, { rootMargin: '80px 0px 80px 0px' });
  return rigObserver;
}

function rigStartsVisible(svg) {
  if (svg.closest('#sheet-panel')) return true;
  const r = svg.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > -150 && r.top < (window.innerHeight || 0) + 150;
}

export function registerRigSvgs(scope) {
  (scope || document).querySelectorAll('svg[data-rig-key]').forEach(svg => {
    if (svg.dataset.rigObserved === '1') return;
    svg.dataset.rigObserved = '1';
    getRigObserver().observe(svg);
    if (rigStartsVisible(svg)) visibleRigs.add(svg);
  });
}

export function unregisterRigSvgs(scope) {
  if (!rigObserver) return;
  (scope || document).querySelectorAll('svg[data-rig-key]').forEach(svg => {
    if (svg.dataset.rigObserved !== '1') return;
    rigObserver.unobserve(svg);
    visibleRigs.delete(svg);
    delete svg.dataset.rigObserved;
  });
}

let lastTs = 0;
export function masterTick(ts) {
  requestAnimationFrame(masterTick);

  if (rigScrollPaused) return;

  const rigCount = visibleRigs.size;
  let fps = 60;
  if (rigCount > 8) fps = 20;
  else if (rigCount > 4) fps = 24;
  else if (rigCount > 1) fps = 30;
  const budget = fps >= 60 ? 0 : 1000 / fps;
  if (budget && lastTs && ts - lastTs < budget) return;

  const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
  lastTs = ts;
  const accent = state.profiles[state.activeProfile].accent;

  visibleRigs.forEach(svg => {
    if (!svg.isConnected) {
      visibleRigs.delete(svg);
      return;
    }
    const key = svg.getAttribute('data-rig-key');
    const exId = svg.getAttribute('data-ex-id');
    const ctrl = ensureRig(key, exId);

    let phase = 0;
    let label = 'START';
    let romFrac = 0;

    if (ctrl.isCardio) {
      if (ctrl.playing) {
        const cycle = exId === 'treadmill_run' ? 0.85 : 1.45;
        ctrl.progress = (ctrl.progress + (dt * ctrl.speed) / cycle) % 1;
      }
      phase = ctrl.progress * Math.PI * 2;
      label = exId === 'treadmill_run' ? 'RUNNING' : 'CLIMBING';
      romFrac = ctrl.progress;
    } else {
      if (ctrl.playing) {
        ctrl.manualT = null;
        ctrl.progress = (ctrl.progress + (dt * ctrl.speed) / 3.4) % 1;
        const res = repTempo(ctrl.progress);
        phase = res.t;
        label = res.label;
        romFrac = res.t;
      } else {
        phase = ctrl.manualT !== null ? ctrl.manualT : repTempo(ctrl.progress).t;
        label = phase <= 0.03 ? 'START' : (phase >= 0.97 ? 'PEAK HOLD' : 'MANUAL ROM');
        romFrac = phase;
      }
    }

    renderRigSVG(svg, exId, phase, accent);

    const badge = document.getElementById(`phase-${key}`);
    if (badge && badge.textContent !== label) badge.textContent = label;
    updateArcScrubberVisual(key, romFrac);
  });
}

export function toggleRigPlay(key) {
  const ctrl = rigControllers[key];
  if (!ctrl) return;
  ctrl.playing = !ctrl.playing;
  if (ctrl.playing) ctrl.manualT = null;
  const btn = document.getElementById(`rig-play-${key}`);
  if (btn) btn.textContent = ctrl.playing ? 'Pause' : 'Play';
}

export function snapRig(key, val) {
  const ctrl = rigControllers[key];
  if (!ctrl) return;
  ctrl.playing = false;
  if (ctrl.isCardio) ctrl.progress = val === 0 ? 0 : 0.5;
  else ctrl.manualT = val;
  const btn = document.getElementById(`rig-play-${key}`);
  if (btn) btn.textContent = 'Play';
}

export function toggleRigSpeed(key) {
  const ctrl = rigControllers[key];
  if (!ctrl) return;
  ctrl.speed = ctrl.speed === 1 ? 0.5 : 1;
  const btn = document.getElementById(`rig-speed-${key}`);
  if (btn) btn.textContent = `${ctrl.speed}×`;
}

export function scrubRig(key, pctVal) {
  const ctrl = rigControllers[key];
  if (!ctrl) return;
  const frac = Math.max(0, Math.min(1, Number(pctVal) / 100));
  ctrl.playing = false;
  if (ctrl.isCardio) ctrl.progress = frac;
  else ctrl.manualT = frac;
  const btn = document.getElementById(`rig-play-${key}`);
  if (btn) btn.textContent = 'Play';
  updateArcScrubberVisual(key, frac);
}
