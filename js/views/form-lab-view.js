import { FORM_BATCH_SIZE } from '../config/constants.js';
import { EXERCISES } from '../data/exercises.js';
import { uiState } from '../core/state.js';
import { escapeHtml } from '../utils/format.js';
import { registerRigSvgs, unregisterRigSvgs } from '../engine/rig-scheduler.js';

export function setFormFilter(group) {
  uiState.formFilter = group;
  renderFormLab();
}

export function onFormSearchInput(val) {
  uiState.formSearch = val;
  const clearBtn = document.getElementById('formlab-search-clear');
  if (clearBtn) clearBtn.style.display = val ? 'flex' : 'none';
  renderFormLabList();
}

export function clearFormSearch() {
  uiState.formSearch = '';
  const input = document.getElementById('formlab-search');
  if (input) { input.value = ''; input.focus(); }
  const clearBtn = document.getElementById('formlab-search-clear');
  if (clearBtn) clearBtn.style.display = 'none';
  renderFormLabList();
}

function getFilteredExercises() {
  const q = uiState.formSearch.trim().toLowerCase();
  return EXERCISES.filter(e => {
    if (uiState.formFilter !== 'All' && e.muscleGroup !== uiState.formFilter) return false;
    if (!q) return true;
    return `${e.name} ${e.muscleGroup} ${e.muscles.join(' ')}`.toLowerCase().includes(q);
  });
}

let formLabSig = null;
let formLabFiltered = [];
let formLabRendered = 0;
let formLabLoaderObserver = null;

export function renderFormLab() {
  const el = document.getElementById('view-formlab');
  const groups = ['All', 'Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Cardio'];
  unregisterRigSvgs(el);
  formLabSig = null;

  el.innerHTML = `
    <div>
      <div class="section-label">Biomechanical Rig Library</div>
      <h1 class="font-display" style="font-size:24px;margin:4px 0 0;">Form Lab</h1>
    </div>

    <!-- Exercise Search -->
    <div class="search-field">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input id="formlab-search" class="search-input" type="search" inputmode="search" autocomplete="off" aria-label="Search exercises" placeholder="Search exercises, muscles…" value="${escapeHtml(uiState.formSearch)}" oninput="onFormSearchInput(this.value)"/>
      <button id="formlab-search-clear" class="search-clear" style="display:${uiState.formSearch ? 'flex' : 'none'};" onclick="clearFormSearch()" aria-label="Clear search">✕</button>
    </div>

    <!-- Muscle Group Filter Pills -->
    <div class="h-scroll" style="gap:8px;padding-bottom:2px;">
      ${groups.map(g => `
        <button class="filter-pill ${uiState.formFilter === g ? 'active' : ''}" onclick="setFormFilter('${g}')">${g}</button>
      `).join('')}
    </div>

    <div id="formlab-results"></div>
  `;

  renderFormLabList();
}

function formLabCardHtml(ex) {
  const key = `lab-${ex.id}`;
  return `
    <div class="card lab-card" style="padding:12px;cursor:pointer;" onclick="openDetailSheet('${ex.id}', true)">
      <div style="display:grid;grid-template-columns:126px 1fr;gap:12px;align-items:center;">
        <div style="position:relative;border-radius:14px;overflow:hidden;border:1px solid var(--border);background:#0A0A0E;aspect-ratio:240/176;">
          <svg viewBox="0 0 240 176" width="100%" height="100%" style="display:block;" data-rig-key="${key}" data-ex-id="${ex.id}"></svg>
          <span id="phase-${key}" class="font-mono" style="position:absolute;top:6px;left:6px;font-size:8.5px;font-weight:700;padding:2px 6px;border-radius:999px;background:rgba(7,7,9,0.78);border:1px solid var(--border);color:var(--accent);">START</span>
        </div>
        <div class="stack-sm" style="gap:6px;min-width:0;">
          <div>
            <div class="section-label" style="font-size:9.5px;color:var(--accent);">${ex.muscleGroup}</div>
            <div style="font-size:15px;font-weight:700;margin-top:2px;line-height:1.2;">${ex.name}</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:4px;">
            ${ex.muscles.slice(0, 2).map(m => `<span class="chip" style="padding:2px 7px;font-size:10px;">${m}</span>`).join('')}
          </div>
          <div class="font-mono" style="font-size:10.5px;color:var(--muted);">Inspect ROM →</div>
        </div>
      </div>
    </div>
  `;
}

function renderFormLabList() {
  const wrap = document.getElementById('formlab-results');
  if (!wrap) return;
  const filtered = getFilteredExercises();

  const sig = filtered.length ? filtered.map(e => e.id).join(',') : `empty:${uiState.formSearch.trim()}`;
  if (sig === formLabSig) return;
  formLabSig = sig;

  unregisterRigSvgs(wrap);
  formLabFiltered = filtered;
  formLabRendered = 0;

  if (!filtered.length) {
    wrap.innerHTML = `
      <div class="card" style="text-align:center;padding:26px;color:var(--muted);font-size:13px;">
        No exercises match “${escapeHtml(uiState.formSearch.trim())}”.
      </div>
    `;
    return;
  }

  wrap.innerHTML = `<div class="stack-sm" id="formlab-grid"></div><div id="formlab-sentinel" class="lab-sentinel"></div>`;
  appendFormLabBatch();
}

function appendFormLabBatch() {
  const grid = document.getElementById('formlab-grid');
  if (!grid) return;
  const next = formLabFiltered.slice(formLabRendered, formLabRendered + FORM_BATCH_SIZE);
  if (next.length) {
    const temp = document.createElement('div');
    temp.innerHTML = next.map(formLabCardHtml).join('');
    const frag = document.createDocumentFragment();
    while (temp.firstChild) frag.appendChild(temp.firstChild);
    grid.appendChild(frag);
    registerRigSvgs(grid);
    formLabRendered += next.length;
  }
  const sentinel = document.getElementById('formlab-sentinel');
  if (sentinel) {
    sentinel.innerHTML = formLabRendered < formLabFiltered.length
      ? `<div class="lab-loader"><span></span><span></span><span></span></div>`
      : '';
  }
  observeFormLabSentinel();
}

function observeFormLabSentinel() {
  const sentinel = document.getElementById('formlab-sentinel');
  if (!sentinel) return;
  if (!formLabLoaderObserver) {
    formLabLoaderObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && formLabRendered < formLabFiltered.length) appendFormLabBatch();
      });
    }, { rootMargin: '500px 0px 500px 0px' });
  }
  formLabLoaderObserver.disconnect();
  if (formLabRendered < formLabFiltered.length) formLabLoaderObserver.observe(sentinel);
}
