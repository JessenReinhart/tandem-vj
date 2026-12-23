import { state, uiState, saveState, getProf } from './state.js';
import { showToast } from '../components/toast.js';
import { renderTrain } from '../views/train-view.js';
import { renderFormLab } from '../views/form-lab-view.js';
import { renderProgress } from '../views/progress-view.js';
import { renderDuo } from '../views/duo-view.js';

export function toggleDesktopFrame() {
  document.body.classList.toggle('full-width-mode');
  const isFull = document.body.classList.contains('full-width-mode');
  document.getElementById('frame-toggle-label').textContent = isFull ? 'Mobile Frame' : 'Full Width';
}

export function switchProfile(key) {
  state.activeProfile = key;
  saveState();
  applyTheme();
  renderView();
  showToast(`Active: ${getProf(key).name}`);
}

export function applyTheme() {
  document.body.setAttribute('data-profile', state.activeProfile);
  document.getElementById('nav-name-jessen').textContent = state.profiles.jessen.name;
  document.getElementById('nav-name-vita').textContent = state.profiles.vita.name;
  document.getElementById('btn-prof-jessen').classList.toggle('active', state.activeProfile === 'jessen');
  document.getElementById('btn-prof-vita').classList.toggle('active', state.activeProfile === 'vita');
}

export function setTab(tab) {
  uiState.currentTab = tab;
  ['train', 'formlab', 'progress', 'duo'].forEach(t => {
    document.getElementById(`view-${t}`).classList.toggle('hidden-view', t !== tab);
  });
  document.querySelectorAll('.dock-item').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-tab') === tab);
  });
  document.getElementById('main-scroll').scrollTop = 0;
  renderView();
}

export function renderView() {
  if (uiState.currentTab === 'train') renderTrain();
  else if (uiState.currentTab === 'formlab') renderFormLab();
  else if (uiState.currentTab === 'progress') renderProgress();
  else if (uiState.currentTab === 'duo') renderDuo();
}
