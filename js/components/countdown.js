import { getProf } from '../core/state.js';

let countdownRunning = false;

export function playCountdownTick(isGo) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const now = ctx.currentTime;
    if (isGo) {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        const osc = ctx.createOscillator(), g = ctx.createGain();
        const t = now + idx * 0.035;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.13, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.6);
      });
    } else {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.1, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.22);
    }
    setTimeout(() => { try { ctx.close(); } catch {} }, 1000);
  } catch {}
}

export function playWorkoutCountdown(workoutName, onDone) {
  const overlay = document.getElementById('countdown-overlay');
  if (!overlay || countdownRunning) return;
  const numberEl = document.getElementById('cd-number');
  const ringEl = document.getElementById('cd-ring-progress');
  const labelEl = document.getElementById('cd-label');
  const nameEl = document.getElementById('cd-name');
  const soundOn = getProf().sound;

  countdownRunning = true;
  nameEl.textContent = workoutName || '';
  overlay.classList.add('active');
  overlay.setAttribute('aria-hidden', 'false');

  const steps = ['3', '2', '1', 'GO!'];
  const stepMs = 850;
  let i = 0;

  function runStep() {
    const value = steps[i];
    const isGo = i === steps.length - 1;

    numberEl.textContent = value;
    numberEl.classList.toggle('go', isGo);
    numberEl.classList.remove('pop');
    void numberEl.offsetWidth;
    numberEl.classList.add('pop');

    labelEl.textContent = isGo ? 'Workout Started' : 'Get Ready';

    ringEl.classList.remove('sweep');
    void ringEl.getBoundingClientRect();
    ringEl.classList.add('sweep');

    if (soundOn) playCountdownTick(isGo);

    i++;
    if (i < steps.length) {
      setTimeout(runStep, stepMs);
    } else {
      setTimeout(() => {
        overlay.classList.remove('active');
        overlay.setAttribute('aria-hidden', 'true');
        countdownRunning = false;
        if (typeof onDone === 'function') onDone();
      }, stepMs);
    }
  }
  runStep();
}
