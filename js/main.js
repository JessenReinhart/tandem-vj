import { applyInviteFromURL, initFirebaseSync, updateSyncBadge, getFbSource, setFbStatus } from './core/firebase-sync.js';
import { toggleDesktopFrame, switchProfile, applyTheme, setTab } from './core/navigation.js';
import { uiState } from './core/state.js';
import { initScrollPerf, masterTick, toggleRigPlay, snapRig, toggleRigSpeed, scrubRig } from './engine/rig-scheduler.js';
import { showToast } from './components/toast.js';
import { closeSheet, onBackdropClick } from './components/sheet.js';
import { setRestPreset, addRestSeconds, closeRestTimer } from './components/rest-timer.js';
import { closeShareCard, downloadShareCard, shareCardNow, shareHistoryCard } from './components/share-card.js';
import { openPartnerPeekSheet } from './components/partner-banner.js';
import { checkIdleWorkout } from './components/idle-watchdog.js';
import { openDetailSheet, startSingleExerciseSession } from './components/exercise-detail-sheet.js';
import { openAddExerciseSheet, addExToActive } from './components/add-exercise-sheet.js';
import { openEditTimeSheet, setEditTimePreset, saveEditedTime } from './components/edit-time-sheet.js';
import {
  startSplit, startCustomSession, stepSet, editSet, toggleSet,
  addSet, delSet, removeEx, discardSession, finishSession
} from './views/train-view.js';
import { setFormFilter, onFormSearchInput, clearFormSearch } from './views/form-lab-view.js';
import { setProgressFilter, setChartExercise, toggleHistoryCard, deleteHistorySession } from './views/progress-view.js';
import {
  renderDuo, copyRoomCode, createRandomRoom, joinRoomFromInputs,
  copyInviteLink, saveAndTestCustomFirebase, resetCustomFirebase,
  copyFirestoreRules, setUnit, setDefRest, toggleSound,
  clearDemoData, exportJSON, importJSON
} from './views/duo-view.js';

// Expose action bridge for inline HTML event handlers
Object.assign(window, {
  toggleDesktopFrame,
  switchProfile,
  setTab,
  onBackdropClick,
  closeSheet,
  setRestPreset,
  addRestSeconds,
  closeRestTimer,
  closeShareCard,
  downloadShareCard,
  shareCardNow,
  shareHistoryCard,
  openPartnerPeekSheet,
  openDetailSheet,
  startSingleExerciseSession,
  openAddExerciseSheet,
  addExToActive,
  openEditTimeSheet,
  setEditTimePreset,
  saveEditedTime,
  startSplit,
  startCustomSession,
  stepSet,
  editSet,
  toggleSet,
  addSet,
  delSet,
  removeEx,
  discardSession,
  finishSession,
  toggleRigPlay,
  snapRig,
  toggleRigSpeed,
  scrubRig,
  setFormFilter,
  onFormSearchInput,
  clearFormSearch,
  setProgressFilter,
  setChartExercise,
  toggleHistoryCard,
  deleteHistorySession,
  renderDuo,
  copyRoomCode,
  createRandomRoom,
  joinRoomFromInputs,
  copyInviteLink,
  saveAndTestCustomFirebase,
  resetCustomFirebase,
  copyFirestoreRules,
  setUnit,
  setDefRest,
  toggleSound,
  clearDemoData,
  exportJSON,
  importJSON,
  // Bridge for Firebase SDK loader module
  __initFirebaseSync: initFirebaseSync,
  // Bridge for Duo accordion toggle
  uiState
});

// Online / Offline Connectivity Listeners
window.addEventListener('online', () => {
  if (getFbSource() !== 'none') {
    showToast('Back online — syncing...');
    initFirebaseSync(false);
  }
  updateSyncBadge();
});

window.addEventListener('offline', () => {
  if (getFbSource() !== 'none') setFbStatus('offline');
  updateSyncBadge();
  showToast('Offline — saving locally');
});

// App Boot
function boot() {
  applyInviteFromURL();
  applyTheme();
  updateSyncBadge();
  setTab('train');
  initScrollPerf();
  requestAnimationFrame(masterTick);
  if (window.__FB_SDK) initFirebaseSync(false);
  setInterval(checkIdleWorkout, 30000);
  setTimeout(checkIdleWorkout, 3000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkIdleWorkout();
  });
}

if (document.readyState === 'complete') {
  boot();
} else {
  window.addEventListener('load', boot);
}

// PWA: register the service worker for installability + offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
