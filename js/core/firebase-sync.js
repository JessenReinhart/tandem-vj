import { QUEUE_KEY, CUSTOM_FB_KEY } from '../config/constants.js';
import { CUSTOM_FIREBASE_CONFIG } from '../config/firebase-config.js';
import { seedDemoHistory } from '../data/seed.js';
import {
  state,
  syncMeta,
  uiState,
  getProf,
  saveState,
  saveSyncMeta,
  normalizeRoomCode,
  getRoomCollectionName
} from './state.js';
import { showToast } from '../components/toast.js';
import { renderView, applyTheme } from './navigation.js';
import { renderDuo } from '../views/duo-view.js';

let fbApp = null;
let fbDb = null;
let fbAuth = null;
let fbAuthUser = null;
let fbUnsub = null;
let fbInstanceSeq = 0;
let fbStatus = 'local'; // 'live' | 'offline' | 'local'
let fbSource = 'none';  // 'canvas' | 'custom' | 'inline' | 'none'
let fbLastError = '';
let memberDebounceTimers = {};
let pendingOps = loadPendingQueue();

function loadPendingQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function savePendingQueue() {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(pendingOps)); } catch {}
}

export function clearPendingQueue() {
  pendingOps = {};
  savePendingQueue();
  updateSyncBadge();
}

export function getCustomStoredFirebaseConfig() {
  try {
    const raw = localStorage.getItem(CUSTOM_FB_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function resolveFirebaseConfig() {
  const storedCustom = getCustomStoredFirebaseConfig();
  if (storedCustom && storedCustom.apiKey && storedCustom.projectId) {
    return { config: storedCustom, source: 'custom', useCanvasToken: false };
  }
  if (CUSTOM_FIREBASE_CONFIG && CUSTOM_FIREBASE_CONFIG.apiKey && CUSTOM_FIREBASE_CONFIG.projectId) {
    return { config: CUSTOM_FIREBASE_CONFIG, source: 'inline', useCanvasToken: false };
  }
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    try {
      const parsed = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
      if (parsed && parsed.apiKey && parsed.projectId) {
        return { config: parsed, source: 'canvas', useCanvasToken: true };
      }
    } catch {}
  }
  return { config: null, source: 'none', useCanvasToken: false };
}

export function getAppId() {
  return (typeof __app_id !== 'undefined' && __app_id) ? String(__app_id) : 'tandem-couple-app';
}

export function updateSyncBadge() {
  const pill = document.getElementById('sync-status-pill');
  const txt = document.getElementById('sync-status-text');
  if (!pill || !txt) return;
  pill.classList.remove('live', 'offline');
  const qCount = Object.keys(pendingOps).length;

  if (fbSource === 'none') {
    fbStatus = 'local';
    txt.textContent = 'Local';
  } else if (!navigator.onLine || fbStatus === 'offline') {
    pill.classList.add('offline');
    txt.textContent = qCount > 0 ? `Offline (${qCount})` : 'Offline';
  } else if (fbStatus === 'live') {
    pill.classList.add('live');
    txt.textContent = 'Live';
  } else {
    txt.textContent = 'Syncing';
  }
}

export async function initFirebaseSync(forceReconnect = false) {
  const sdk = window.__FB_SDK;
  const resolved = resolveFirebaseConfig();
  fbSource = resolved.source;

  if (!resolved.config || !sdk) {
    fbStatus = 'local';
    updateSyncBadge();
    return;
  }

  if (!navigator.onLine) {
    fbStatus = 'offline';
    updateSyncBadge();
    return;
  }

  try {
    if (fbUnsub) { fbUnsub(); fbUnsub = null; }
    if (forceReconnect && fbApp) {
      try { await sdk.deleteApp(fbApp); } catch {}
      fbApp = null; fbDb = null; fbAuth = null; fbAuthUser = null;
    }

    if (!fbApp) {
      fbApp = sdk.initializeApp(resolved.config, `tandem-app-${++fbInstanceSeq}`);
      fbAuth = sdk.getAuth(fbApp);
      fbDb = sdk.getFirestore(fbApp);
    }

    // Authenticate FIRST before any Firestore operations
    if (!fbAuthUser) {
      if (resolved.useCanvasToken && typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        const cred = await sdk.signInWithCustomToken(fbAuth, __initial_auth_token);
        fbAuthUser = cred.user;
      } else {
        const cred = await sdk.signInAnonymously(fbAuth);
        fbAuthUser = cred.user;
      }
    }

    if (!fbAuthUser) return;
    fbLastError = '';
    subscribeToRoom();
    await flushPendingQueue();
  } catch (err) {
    fbLastError = describeSyncError(err);
    fbStatus = navigator.onLine ? 'local' : 'offline';
    updateSyncBadge();
    if (uiState.currentTab === 'duo') renderDuo();
  }
}
window.__initFirebaseSync = () => initFirebaseSync(false);

export function describeSyncError(err) {
  const msg = String(err?.message || err?.code || err || 'Connection failed');
  if (/insufficient permissions|permission-denied/i.test(msg)) {
    return 'Firestore rules denied access. Open Firebase Console → Firestore Database → Rules, paste the rules from the "Copy Rules" button below, and click Publish. The config itself is working.';
  }
  if (/auth\/admin-restricted-operation|operation-not-allowed/i.test(msg)) {
    return 'Anonymous sign-in is disabled. Open Firebase Console → Authentication → Sign-in method → Anonymous → Enable, then hit Reconnect.';
  }
  return msg;
}

function subscribeToRoom() {
  const sdk = window.__FB_SDK;
  if (!sdk || !fbDb || !fbAuthUser) return;
  if (fbUnsub) { fbUnsub(); fbUnsub = null; }

  const colRef = sdk.collection(fbDb, 'artifacts', getAppId(), 'public', 'data', getRoomCollectionName());

  fbUnsub = sdk.onSnapshot(
    colRef,
    (snapshot) => {
      fbStatus = navigator.onLine ? 'live' : 'offline';
      fbLastError = '';
      updateSyncBadge();

      const docs = [];
      snapshot.forEach(d => docs.push({ _docId: d.id, ...d.data() }));

      if (docs.length === 0) {
        seedBrandNewRoomToCloud();
        if (uiState.currentTab === 'duo') renderDuo();
        return;
      }

      let changed = false;
      const remoteLogs = [];

      docs.forEach(item => {
        if (item.docType === 'member' && (item.profile === 'jessen' || item.profile === 'vita')) {
          const pk = item.profile;
          const pendingKey = `set:member_${pk}`;
          if (!pendingOps[pendingKey]) {
            if (item.prefs) {
              state.profiles[pk] = { ...state.profiles[pk], ...item.prefs };
            }
            const remoteTs = Number(item.activeUpdatedAt) || 0;
            const localTs = Number(state.activeUpdatedAt?.[pk]) || 0;
            if (remoteTs >= localTs || pk !== state.activeProfile) {
              state.activeSessions[pk] = item.activeSession || null;
              state.activeUpdatedAt[pk] = remoteTs;
            }
            changed = true;
          }
        } else if (item.docType === 'log' && item.id) {
          remoteLogs.push(item);
        }
      });

      const mergedMap = new Map();
      remoteLogs.forEach(l => {
        if (!pendingOps[`del:log_${l.id}`]) mergedMap.set(l.id, l);
      });
      Object.values(pendingOps).forEach(op => {
        if (op.type === 'set' && op.docId.startsWith('log_') && op.payload) {
          mergedMap.set(op.payload.id, op.payload);
        }
      });

      const mergedHistory = Array.from(mergedMap.values())
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      state.history = mergedHistory;
      changed = true;

      if (changed) {
        saveState();
        applyTheme();
        renderView();
      }
    },
    (error) => {
      fbLastError = describeSyncError(error);
      fbStatus = navigator.onLine ? 'local' : 'offline';
      updateSyncBadge();
      if (uiState.currentTab === 'duo') renderDuo();
    }
  );
}

async function seedBrandNewRoomToCloud() {
  if (!fbAuthUser || !fbDb) return;
  const roomCol = getRoomCollectionName();
  enqueueOp('set', 'room_meta', { docType: 'meta', seeded: true, roomCode: syncMeta.roomCode, createdAt: Date.now() }, roomCol);
  ['jessen', 'vita'].forEach(pk => {
    enqueueOp('set', `member_${pk}`, buildMemberDoc(pk), roomCol);
  });
  const initialLogs = state.history.length ? state.history : seedDemoHistory();
  state.history = initialLogs;
  saveState();
  initialLogs.forEach(log => {
    enqueueOp('set', `log_${log.id}`, { ...log, docType: 'log', updatedAt: Date.now() }, roomCol);
  });
  await flushPendingQueue();
}

function buildMemberDoc(pk) {
  return {
    docType: 'member',
    profile: pk,
    prefs: state.profiles[pk],
    activeSession: state.activeSessions[pk] || null,
    activeUpdatedAt: state.activeUpdatedAt[pk] || Date.now(),
    updatedAt: Date.now()
  };
}

function enqueueOp(type, docId, payload, roomCol = getRoomCollectionName()) {
  const key = `${type}:${docId}`;
  delete pendingOps[`${type === 'set' ? 'del' : 'set'}:${docId}`];
  pendingOps[key] = { type, docId, payload, roomCol, queuedAt: Date.now() };
  savePendingQueue();
  updateSyncBadge();
}

export function syncMemberSlot(pk, immediate = false) {
  state.activeUpdatedAt[pk] = Date.now();
  saveState();
  if (fbSource === 'none') return;

  const push = () => {
    enqueueOp('set', `member_${pk}`, buildMemberDoc(pk));
    flushPendingQueue();
  };

  if (memberDebounceTimers[pk]) clearTimeout(memberDebounceTimers[pk]);
  if (immediate) push();
  else memberDebounceTimers[pk] = setTimeout(push, 350);
}

export function syncWorkoutLog(log) {
  if (fbSource === 'none') return;
  enqueueOp('set', `log_${log.id}`, { ...log, docType: 'log', updatedAt: Date.now() });
  flushPendingQueue();
}

export function deleteWorkoutLogCloud(logId) {
  if (fbSource === 'none') return;
  enqueueOp('del', `log_${logId}`, null);
  flushPendingQueue();
}

export async function flushPendingQueue() {
  const sdk = window.__FB_SDK;
  if (!sdk || !fbDb || !fbAuthUser || !navigator.onLine) {
    if (fbSource !== 'none' && !navigator.onLine) {
      fbStatus = 'offline';
      updateSyncBadge();
    }
    return;
  }

  const entries = Object.entries(pendingOps);
  if (!entries.length) return;

  for (const [key, op] of entries) {
    try {
      const ref = sdk.doc(fbDb, 'artifacts', getAppId(), 'public', 'data', op.roomCol || getRoomCollectionName(), op.docId);
      if (op.type === 'set') {
        await sdk.setDoc(ref, op.payload, { merge: true });
      } else if (op.type === 'del') {
        await sdk.deleteDoc(ref);
      }
      delete pendingOps[key];
      savePendingQueue();
    } catch (err) {
      fbLastError = describeSyncError(err);
      fbStatus = 'offline';
      updateSyncBadge();
      return;
    }
  }

  fbStatus = 'live';
  updateSyncBadge();
}

export function applyInviteFromURL() {
  try {
    const params = new URLSearchParams(window.location.search);
    const room = params.get('room');
    const user = params.get('user');
    const pin = params.get('pin');
    let joined = false;

    if (room) {
      syncMeta.roomCode = normalizeRoomCode(room);
      if (pin !== null) syncMeta.pin = String(pin).replace(/\D/g, '').slice(0, 4);
      saveSyncMeta();
      joined = true;
    }
    if (user === 'vita' || user === 'jessen') {
      state.activeProfile = user;
      saveState();
      joined = true;
    }
    if (joined) {
      const profName = getProf(state.activeProfile).name;
      setTimeout(() => showToast(`Synced to ${syncMeta.roomCode} as ${profName}`), 350);
      try {
        window.history.replaceState({}, '', window.location.pathname);
      } catch {}
    }
  } catch {}
}

export function getFbStatus() { return fbStatus; }
export function setFbStatus(v) { fbStatus = v; }
export function getFbSource() { return fbSource; }
export function getFbLastError() { return fbLastError; }
export function getFbAuthUser() { return fbAuthUser; }
export function getPendingOpsCount() { return Object.keys(pendingOps).length; }
