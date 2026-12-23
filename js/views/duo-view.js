import { CUSTOM_FB_KEY } from '../config/constants.js';
import { MINIMAL_FIRESTORE_RULES } from '../config/firebase-config.js';
import {
  state, syncMeta, uiState, getProf, setState, saveState, saveSyncMeta,
  normalizeRoomCode, generateRoomCode
} from '../core/state.js';
import {
  getFbStatus, getFbSource, getFbLastError, getPendingOpsCount,
  getCustomStoredFirebaseConfig, initFirebaseSync,
  syncMemberSlot, syncWorkoutLog, deleteWorkoutLogCloud, clearPendingQueue
} from '../core/firebase-sync.js';
import { renderPartnerLiveBanner } from '../components/partner-banner.js';
import { copyTextToClipboard } from '../utils/clipboard.js';
import { showToast } from '../components/toast.js';
import { applyTheme, renderView } from '../core/navigation.js';

export function renderDuo() {
  const el = document.getElementById('view-duo');
  const p = getProf();
  const qCount = getPendingOpsCount();
  const storedCfg = getCustomStoredFirebaseConfig();
  const cfgPreview = storedCfg ? JSON.stringify(storedCfg, null, 2) : '';
  const sourceLabel = getFbSource() === 'canvas' ? 'Canvas Cloud' : (getFbSource() === 'custom' ? 'Custom Self-Hosted' : (getFbSource() === 'inline' ? 'Embedded Config' : 'Local Only'));
  const statusColor = getFbStatus() === 'live' ? '#34D399' : (getFbStatus() === 'offline' ? '#F59E0B' : '#8A8A96');
  const statusText = getFbStatus() === 'live' ? 'Live Cloud Sync' : (getFbStatus() === 'offline' ? `Offline (${qCount} queued)` : 'Local Storage Mode');

  el.innerHTML = `
    <div>
      <div class="section-label">Couple Sync & Preferences</div>
      <h1 class="font-display" style="font-size:24px;margin:4px 0 0;">Duo Hub</h1>
    </div>

    ${renderPartnerLiveBanner()}

    <!-- Couple Cloud Sync & Share Card -->
    <div class="card stack-md">
      <div class="row-between">
        <div>
          <div class="section-label">Shared Couple Room</div>
          <div class="row-center" style="margin-top:4px;gap:7px;">
            <span style="width:8px;height:8px;border-radius:50%;background:${statusColor};box-shadow:0 0 8px ${statusColor};"></span>
            <span style="font-size:13px;font-weight:700;">${statusText}</span>
          </div>
        </div>
        <span class="chip font-mono" style="font-size:10px;">${sourceLabel}</span>
      </div>

      <!-- Active Room Code Pill -->
      <div class="card-elevated row-between" style="padding:12px 14px;">
        <div>
          <div class="section-label" style="font-size:9px;">Room Code ${syncMeta.pin ? '· PIN LOCKED' : '· OPEN'}</div>
          <div class="font-mono" style="font-size:18px;font-weight:700;letter-spacing:0.06em;margin-top:2px;color:var(--accent);">${syncMeta.roomCode}</div>
        </div>
        <div class="row-center" style="gap:6px;">
          <button class="btn-pill btn-ghost font-mono" style="padding:7px 11px;font-size:11px;" onclick="copyRoomCode()">Copy</button>
          <button class="btn-pill btn-ghost font-mono" style="padding:7px 10px;font-size:11px;" onclick="createRandomRoom()">New</button>
        </div>
      </div>

      <!-- One-Tap Share Invite Links -->
      <div class="stack-sm" style="gap:8px;">
        <button class="btn-pill" style="width:100%;padding:13px 16px;font-size:13px;background:var(--vita);color:#070709;box-shadow:0 8px 22px rgba(200,255,0,0.22);" onclick="copyInviteLink('vita')">
          <span>Copy Invite Link for ${state.profiles.vita.name}</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
        </button>
        <button class="btn-pill btn-ghost" style="width:100%;padding:11px 16px;font-size:12px;" onclick="copyInviteLink('jessen')">
          Copy Invite Link for ${state.profiles.jessen.name}
        </button>
      </div>

      <!-- Switch / Join Room -->
      <div style="border-top:1px solid var(--border);padding-top:12px;" class="stack-sm">
        <span class="section-label">Join or Switch Room</span>
        <div style="display:grid;grid-template-columns:1fr 84px;gap:8px;">
          <input id="input-room-code" class="dark-input" type="text" placeholder="TANDEM-2026" value="${syncMeta.roomCode}" maxlength="18"/>
          <input id="input-room-pin" class="dark-input" type="text" inputmode="numeric" placeholder="PIN" value="${syncMeta.pin}" maxlength="4"/>
        </div>
        <button class="btn-pill btn-accent" style="width:100%;padding:11px;font-size:12px;" onclick="joinRoomFromInputs()">Connect Couple Room</button>
      </div>
      ${getFbLastError() ? `<div class="font-mono" style="font-size:10.5px;color:#FCA5A5;line-height:1.4;">Sync note: ${getFbLastError()}</div>` : ''}
    </div>

    <!-- Self-Host Firebase Config Accordion -->
    <div class="card stack-sm">
      <div class="row-between" style="cursor:pointer;" onclick="uiState.configAccordionOpen=!uiState.configAccordionOpen;renderDuo();">
        <div>
          <div class="section-label">Vercel / GitHub Pages PWA</div>
          <div style="font-size:14px;font-weight:700;margin-top:2px;">Self-Host Firebase Config</div>
        </div>
        <span class="font-mono" style="font-size:12px;color:var(--accent);">${uiState.configAccordionOpen ? 'HIDE ▲' : 'SETUP ▼'}</span>
      </div>

      ${uiState.configAccordionOpen ? `
        <div class="stack-sm" style="padding-top:8px;border-top:1px solid var(--border);">
          <div style="font-size:12px;color:var(--muted);line-height:1.45;">
            Paste your Firebase Web Config JSON (enable <b>Anonymous Auth</b> &amp; <b>Firestore</b> in Firebase Console) to sync when self-hosting.
          </div>
          <textarea id="input-fb-config" class="dark-textarea" placeholder='{"apiKey":"...","authDomain":"...","projectId":"...","appId":"..."}'>${cfgPreview}</textarea>
          <div class="grid-2">
            <button class="btn-pill btn-accent" style="padding:10px;font-size:12px;" onclick="saveAndTestCustomFirebase()">Save &amp; Test</button>
            <button class="btn-pill btn-ghost" style="padding:10px;font-size:12px;" onclick="resetCustomFirebase()">Reset Default</button>
          </div>
          <div class="row-between" style="margin-top:6px;">
            <span class="section-label">Minimal Firestore Rules</span>
            <button class="btn-pill btn-ghost font-mono" style="padding:4px 9px;font-size:10px;" onclick="copyFirestoreRules()">Copy Rules</button>
          </div>
          <pre class="rules-pre">${MINIMAL_FIRESTORE_RULES}</pre>
        </div>
      ` : ''}
    </div>

    <!-- Active Profile Preferences -->
    <div class="card stack-md">
      <div class="row-between">
        <span style="font-size:14px;font-weight:700;">${p.name}'s Weight Unit</span>
        <div class="profile-pill">
          <button class="profile-btn ${p.unit === 'kg' ? 'active' : ''}" onclick="setUnit('kg')">KG</button>
          <button class="profile-btn ${p.unit === 'lbs' ? 'active' : ''}" onclick="setUnit('lbs')">LBS</button>
        </div>
      </div>
      <div class="row-between">
        <span style="font-size:14px;font-weight:700;">Default Rest Timer</span>
        <div class="profile-pill">
          ${[60, 90, 120].map(s => `<button class="profile-btn font-mono ${p.defaultRest === s ? 'active' : ''}" onclick="setDefRest(${s})">${s}s</button>`).join('')}
        </div>
      </div>
      <div class="row-between">
        <span style="font-size:14px;font-weight:700;">Rest End Chime</span>
        <button class="btn-pill ${p.sound ? 'btn-accent' : 'btn-ghost'}" style="padding:7px 14px;font-size:12px;" onclick="toggleSound()">${p.sound ? 'ON' : 'OFF'}</button>
      </div>
    </div>

    <!-- Data Backup -->
    <div class="card stack-sm">
      <span class="section-label">Data Backup</span>
      <div class="grid-2">
        <button class="btn-pill btn-ghost" style="padding:12px;font-size:12px;" onclick="exportJSON()">Export JSON</button>
        <label class="btn-pill btn-ghost" style="padding:12px;font-size:12px;cursor:pointer;">
          Import JSON
          <input type="file" accept="application/json" style="display:none;" onchange="importJSON(event)"/>
        </label>
      </div>
      <button class="btn-pill btn-ghost" style="width:100%;padding:11px;font-size:12px;color:#FF6B6B;margin-top:4px;" onclick="clearDemoData()">Clear Sample Data</button>
    </div>
  `;
}

export function copyRoomCode() {
  copyTextToClipboard(syncMeta.roomCode, `Copied code ${syncMeta.roomCode}`);
}

export function createRandomRoom() {
  syncMeta.roomCode = generateRoomCode();
  saveSyncMeta();
  clearPendingQueue();
  initFirebaseSync(false);
  renderDuo();
  showToast(`Created room ${syncMeta.roomCode}`);
}

export function joinRoomFromInputs() {
  const codeEl = document.getElementById('input-room-code');
  const pinEl = document.getElementById('input-room-pin');
  syncMeta.roomCode = normalizeRoomCode(codeEl ? codeEl.value : 'TANDEM-2026');
  syncMeta.pin = String(pinEl ? pinEl.value : '').replace(/\D/g, '').slice(0, 4);
  saveSyncMeta();
  clearPendingQueue();
  initFirebaseSync(false);
  renderDuo();
  showToast(`Connected to ${syncMeta.roomCode}`);
}

export function copyInviteLink(targetProfile) {
  const base = (window.location.origin && window.location.origin !== 'null')
    ? `${window.location.origin}${window.location.pathname}`
    : 'https://your-tandem-app.vercel.app/';
  const params = new URLSearchParams();
  params.set('room', syncMeta.roomCode);
  if (syncMeta.pin) params.set('pin', syncMeta.pin);
  params.set('user', targetProfile);
  const url = `${base}?${params.toString()}`;
  const label = getProf(targetProfile).name;
  copyTextToClipboard(url, `Invite link copied for ${label}!`);
}

export async function saveAndTestCustomFirebase() {
  const raw = document.getElementById('input-fb-config')?.value?.trim();
  if (!raw) { showToast('Paste Firebase config JSON first'); return; }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.apiKey || !parsed.projectId) {
      showToast('Config needs apiKey & projectId');
      return;
    }
    localStorage.setItem(CUSTOM_FB_KEY, JSON.stringify(parsed));
    showToast('Testing Firebase connection...');
    await initFirebaseSync(true);
    renderDuo();
    if (getFbStatus() === 'live') showToast('Connected to your Firebase!');
  } catch {
    showToast('Invalid JSON format');
  }
}

export async function resetCustomFirebase() {
  localStorage.removeItem(CUSTOM_FB_KEY);
  await initFirebaseSync(true);
  renderDuo();
  showToast('Reset to default config');
}

export function copyFirestoreRules() {
  copyTextToClipboard(MINIMAL_FIRESTORE_RULES, 'Firestore rules copied!');
}

export function setUnit(u) {
  getProf().unit = u;
  saveState();
  syncMemberSlot(state.activeProfile, true);
  renderDuo();
  showToast(`Unit set to ${u.toUpperCase()}`);
}
export function setDefRest(s) {
  getProf().defaultRest = s;
  saveState();
  syncMemberSlot(state.activeProfile, true);
  renderDuo();
}
export function toggleSound() {
  getProf().sound = !getProf().sound;
  saveState();
  syncMemberSlot(state.activeProfile, true);
  renderDuo();
}
export function clearDemoData() {
  const demoIds = state.history.filter(h => h.isDemo).map(h => h.id);
  state.history = state.history.filter(h => !h.isDemo);
  saveState();
  demoIds.forEach(id => deleteWorkoutLogCloud(id));
  renderDuo();
  showToast('Sample data cleared');
}
export function exportJSON() {
  const b = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const u = URL.createObjectURL(b);
  const a = document.createElement('a'); a.href = u; a.download = `tandem-backup.json`; a.click();
  URL.revokeObjectURL(u);
  showToast('Backup exported');
}
export function importJSON(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const parsed = JSON.parse(r.result);
      if (parsed && parsed.profiles && Array.isArray(parsed.history)) {
        setState({ ...state, ...parsed, activeUpdatedAt: parsed.activeUpdatedAt || { jessen: Date.now(), vita: Date.now() } });
        saveState();
        ['jessen', 'vita'].forEach(pk => syncMemberSlot(pk, true));
        state.history.forEach(l => syncWorkoutLog(l));
        applyTheme();
        renderView();
        showToast('Backup restored & synced');
      }
    } catch { showToast('Invalid JSON file'); }
  };
  r.readAsText(f);
}
