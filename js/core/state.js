import {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  SYNC_META_KEY
} from '../config/constants.js';
import { EXERCISES } from '../data/exercises.js';
import { seedState } from '../data/seed.js';
import { simpleHash } from '../utils/math.js';

export function loadSyncMeta() {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        roomCode: normalizeRoomCode(parsed.roomCode || 'TANDEM-2026'),
        pin: String(parsed.pin || '').replace(/\D/g, '').slice(0, 4)
      };
    }
  } catch {}
  return { roomCode: 'TANDEM-2026', pin: '' };
}

export function saveSyncMeta() {
  try { localStorage.setItem(SYNC_META_KEY, JSON.stringify(syncMeta)); } catch {}
}

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 18);
  return cleaned || 'TANDEM-2026';
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `TANDEM-${out}`;
}

export function getRoomCollectionName() {
  const base = normalizeRoomCode(syncMeta.roomCode).replace(/-/g, '_');
  if (syncMeta.pin) {
    return `tandem_r_${base}_${simpleHash(`${base}:${syncMeta.pin}`)}`;
  }
  return `tandem_r_${base}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      const s = seedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      return s;
    }
    const parsed = JSON.parse(raw);
    if (!parsed.activeUpdatedAt) parsed.activeUpdatedAt = { jessen: 0, vita: 0 };
    return parsed;
  } catch { return seedState(); }
}

export function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export let syncMeta = loadSyncMeta();
export let state = loadState();

export function setState(nextState) {
  state = nextState;
}

export function setSyncMeta(nextMeta) {
  syncMeta = nextMeta;
}

export const uiState = {
  currentTab: 'train',
  formFilter: 'All',
  formSearch: '',
  progressFilter: 'active',
  chartExId: 'incline_db_press',
  expandedHistoryIds: {},
  configAccordionOpen: false,
  workoutTicker: null
};

export const restState = {
  visible: false,
  total: 90,
  remaining: 90,
  timer: null
};

export function getEx(id) {
  return EXERCISES.find(e => e.id === id) || EXERCISES[0];
}

export function getProf(key = state.activeProfile) {
  return state.profiles[key];
}

export function touchSession(pk = state.activeProfile) {
  if (!state.activeUpdatedAt) state.activeUpdatedAt = { jessen: 0, vita: 0 };
  state.activeUpdatedAt[pk] = Date.now();
}

export function getExHistory(profKey, exId) {
  return state.history
    .filter(h => h.profile === profKey)
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .map(h => {
      const ex = h.exercises.find(e => e.exerciseId === exId);
      if (!ex) return null;
      const done = ex.sets.filter(s => s.done);
      if (!done.length) return null;
      const maxW = Math.max(...done.map(s => Number(s.weight) || 0));
      const best = done.reduce((b, s) => ((s.weight * (1 + s.reps / 30)) > (b.weight * (1 + b.reps / 30)) ? s : b), done[0]);
      const est1RM = Math.round(best.weight * (1 + best.reps / 30));
      return { date: h.date, maxW, best, est1RM };
    })
    .filter(Boolean);
}

export function getPR(profKey, exId) {
  const h = getExHistory(profKey, exId);
  return h.length ? Math.max(...h.map(x => x.maxW)) : 0;
}

export function calcVolume(session) {
  let vol = 0;
  session.exercises.forEach(ex => {
    const meta = getEx(ex.exerciseId);
    if (meta.type === 'cardio') return;
    ex.sets.forEach(s => { if (s.done) vol += (Number(s.weight) || 0) * (Number(s.reps) || 0); });
  });
  return Math.round(vol);
}

export function getWeeklyStats(profKey) {
  const weekAgo = Date.now() - 7 * 86400000;
  const list = state.history.filter(h => h.profile === profKey && new Date(h.date).getTime() >= weekAgo);
  const vol = list.reduce((a, s) => a + calcVolume(s), 0);
  const sets = list.reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.filter(x => x.done).length, 0), 0);
  return { count: list.length, vol, sets };
}
