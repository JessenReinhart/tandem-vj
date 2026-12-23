import { registerRigSvgs, unregisterRigSvgs } from '../engine/rig-scheduler.js';

export function openSheet(html) {
  const panel = document.getElementById('sheet-panel');
  unregisterRigSvgs(panel);
  panel.innerHTML = html;
  document.getElementById('sheet-backdrop').classList.add('open');
  registerRigSvgs(panel);
}
export function closeSheet() {
  document.getElementById('sheet-backdrop').classList.remove('open');
  unregisterRigSvgs(document.getElementById('sheet-panel'));
}
export function onBackdropClick(e) { if (e.target.id === 'sheet-backdrop') closeSheet(); }
