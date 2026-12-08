/**
 * UI controller: DOM wiring, touch steppers, presets, theme / language /
 * fullscreen controls and rendering of the results dashboard (including the
 * SVG Bohr diagram). All text goes through i18n.t(), so switching language
 * simply re-renders the last result without recomputing or losing input.
 */
import { solve, rootInputs, VARS } from './solver.js';
import { analyze, chargeLabel, toSuperscript, SHELL_LETTERS } from './chemistry.js';
import { t, setLang, getLang, detectLang, applyStatic, elementName } from './i18n.js';

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const state = {
  elements: [],
  byZ: new Map(),
  result: null,   // last solver result
  chem: null,     // last chemistry analysis (or null)
  preset: null,   // active preset id
};

const PRESETS = {
  nitride: { N: '7', E: '10', Q: '-3' },
  iron3: { Z: '26', A: '56', Q: '+3' },
  c14: { element: 'C', A: '14', Q: '0' },
  contradiction: { Z: '8', N: '8', A: '18' },
};

/** Display symbol of each solver variable. */
const SYM = { Z: 'Z', N: 'N', E: 'e⁻', A: 'A', Q: 'q' };

/** Step limits so the steppers never create impossible values on their own. */
const STEP_LIMITS = {
  Z: [1, 118],
  N: [0, 300],
  E: [0, 118],
  A: [1, 420],
  Q: [-117, 118],
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const inputs = {
  element: null, Z: null, N: null, E: null, A: null, Q: null,
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const fmtQ = (q) => (q > 0 ? `+${q}` : q < 0 ? `−${Math.abs(q)}` : '0');
const fmtVal = (key, v) => (v === undefined || v === null ? '?' : key === 'Q' ? fmtQ(v) : String(v));
const fmtNum = (v) => (v < 0 ? `−${Math.abs(v)}` : String(v));

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function readRaw() {
  const raw = {};
  for (const k of Object.keys(inputs)) raw[k] = inputs[k].value;
  return raw;
}

function storage(fn) {
  try { return fn(); } catch { return null; }
}

/* ------------------------------------------------------------------ */
/* Analysis                                                            */
/* ------------------------------------------------------------------ */

function runAnalysis() {
  const result = solve(readRaw(), state.elements);
  state.result = result;
  state.chem = null;
  const { Z, E, N } = result.values;
  const usable = result.status === 'solved' || result.status === 'partial';
  if (usable && Z !== undefined && E !== undefined) {
    const el = state.byZ.get(Z);
    if (el) {
      try {
        state.chem = analyze(el, Z, E, N);
      } catch (err) {
        console.error(err);
      }
    }
  }
  render();
}

let debounceTimer = null;
function scheduleAnalysis() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    runAnalysis();
  }, 220);
}

/* ------------------------------------------------------------------ */
/* Steppers                                                            */
/* ------------------------------------------------------------------ */

function fieldHasValue(key) {
  if (key === 'Z' && inputs.element.value.trim() && !inputs.Z.value.trim()) return true;
  return inputs[key].value.trim() !== '';
}

function currentNumber(key) {
  const res = state.result;
  const raw = inputs[key].value.trim();
  if (raw !== '') {
    // Prefer the solver's parsed value for the field (handles "2+", "−3", …).
    if (res && res.status !== 'invalid' && res.values[key] !== undefined && res.origin[key]?.kind === 'given') {
      return res.values[key];
    }
    const n = Number(raw.replace(/[−]/g, '-'));
    return Number.isInteger(n) ? n : null;
  }
  if (res && (res.status === 'solved' || res.status === 'partial') && res.values[key] !== undefined) {
    return res.values[key];
  }
  return null;
}

/** Freeze a derived value into its input so the next change keeps it fixed. */
function freeze(key) {
  const res = state.result;
  if (!res || (res.status !== 'solved' && res.status !== 'partial')) return false;
  const v = res.values[key];
  if (v === undefined) return false;
  if (!fieldHasValue(key)) inputs[key].value = key === 'Q' ? fmtQ(v).replace('−', '-') : String(v);
  return true;
}

/**
 * Step a variable by ±1. Particles (Z, N, e⁻) are treated as primary:
 * stepping one keeps the other particle counts fixed and lets A and q follow.
 * Stepping A or q keeps Z fixed and lets N or e⁻ follow. This avoids
 * accidental contradictions while teaching live; typed values are never
 * auto-resolved, so contradictions can still be demonstrated deliberately.
 */
function stepField(key, delta) {
  if (debounceTimer) {
    // Typed changes are still pending: solve them first so steps build on them.
    clearTimeout(debounceTimer);
    debounceTimer = null;
    runAnalysis();
  }
  const [min, max] = STEP_LIMITS[key];
  const cur = currentNumber(key);
  let next;
  if (cur === null) next = key === 'Q' ? delta : min;
  else next = cur + delta;
  next = Math.max(min, Math.min(max, next));

  // Keep dependent quantities consistent before writing the new value.
  const relations = {
    Z: [['N', 'A'], ['E', 'Q']],
    N: [['Z', 'A']],
    E: [['Z', 'Q']],
    A: [['Z', 'N']],
    Q: [['Z', 'E']],
  }[key];
  for (const [keep, release] of relations) {
    if (freeze(keep)) inputs[release].value = '';
  }

  inputs[key].value = key === 'Q' ? (next > 0 ? `+${next}` : String(next)) : String(next);

  // Keep the element field in sync with the proton count.
  if (key === 'Z' && inputs.element.value.trim()) {
    const el = state.byZ.get(next);
    if (el) inputs.element.value = el.symbol;
  }
  if (key !== 'Z' && inputs.element.value.trim() && inputs.Z.value.trim()) {
    // Element and Z both present: let Z be the single source of truth.
    const el = state.byZ.get(Number(inputs.Z.value));
    if (el) inputs.element.value = el.symbol;
  }
  setActivePreset(null);
  runAnalysis();
}

function bindStepper(button) {
  const key = button.closest('.stepper-row').dataset.var;
  const delta = Number(button.dataset.step);
  let delayTimer = null;
  let repeatTimer = null;
  const stop = () => {
    clearTimeout(delayTimer);
    clearInterval(repeatTimer);
    delayTimer = repeatTimer = null;
  };
  button.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    stepField(key, delta);
    stop();
    delayTimer = setTimeout(() => {
      repeatTimer = setInterval(() => stepField(key, delta), 110);
    }, 450);
  });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => button.addEventListener(type, stop));
  // Keyboard activation (Enter / Space) produces a click with detail === 0.
  button.addEventListener('click', (ev) => {
    if (ev.detail === 0) stepField(key, delta);
  });
  button.addEventListener('contextmenu', (ev) => ev.preventDefault());
}

/* ------------------------------------------------------------------ */
/* Presets                                                             */
/* ------------------------------------------------------------------ */

function clearInputs() {
  for (const k of Object.keys(inputs)) inputs[k].value = '';
}

function applyPreset(id) {
  const preset = PRESETS[id];
  if (!preset) return;
  clearInputs();
  for (const [k, v] of Object.entries(preset)) inputs[k].value = v;
  setActivePreset(id);
  runAnalysis();
  revealResults();
}

/** On stacked (narrow) layouts, bring the results into view after an explicit action. */
function revealResults() {
  if (window.matchMedia('(max-width: 1099px)').matches) {
    $('#status').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function setActivePreset(id) {
  state.preset = id;
  $$('.preset').forEach((b) => b.classList.toggle('is-active', b.dataset.preset === id));
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

function render() {
  const res = state.result;
  if (!res) return;
  renderStatus(res);
  renderValues(res);
  renderNuclide(res);
  renderBohr(res);
  renderConfig();
  renderInsights(res);
  renderElement(res);
  markInputs(res);
}

function varLabel(key, res) {
  if (key === 'Z' && res?.sources?.Z === 'element') return `${t('field.element')} (${escapeHTML(inputs.element.value.trim())})`;
  return SYM[key];
}

function derivationFormula(key, origin, values) {
  const o = origin[key];
  if (!o || o.kind !== 'derived') return '';
  const v = (k) => fmtNum(values[k]);
  const forms = {
    'mass:A': `A = Z + N = ${v('Z')} + ${v('N')}`,
    'mass:N': `N = A − Z = ${v('A')} − ${v('Z')}`,
    'mass:Z': `Z = A − N = ${v('A')} − ${v('N')}`,
    'charge:Q': `q = Z − e⁻ = ${v('Z')} − ${v('E')}`,
    'charge:E': `e⁻ = Z − q = ${v('Z')} − (${fmtQ(values.Q)})`,
    'charge:Z': `Z = q + e⁻ = ${fmtQ(values.Q)} + ${v('E')}`,
  };
  return `${forms[`${o.equation}:${key}`]} = ${fmtVal(key, values[key])}`;
}

function renderStatus(res) {
  const box = $('#status');
  const icons = { solved: '✔', partial: '⚠', conflict: '✖', invalid: '✖', empty: 'ℹ' };
  let title = '';
  const lines = [];

  switch (res.status) {
    case 'empty':
      title = t('status.empty');
      break;
    case 'solved':
      title = t('status.solved');
      break;
    case 'partial': {
      title = t('status.partial');
      const m = res.missing;
      if (m && m.size === 1) {
        lines.push(t('missing.single', { list: m.options.map(([k]) => `<b>${t(`var.${k}`)}</b>`).join(t('missing.or')) }));
      } else if (m && m.size > 1) {
        const combos = m.options.slice(0, 3).map((c) => c.map((k) => `<b>${t(`var.${k}`)}</b>`).join(t('missing.and')));
        lines.push(t('missing.multi', { n: m.size, list: combos.join(t('missing.or')) }));
      }
      break;
    }
    case 'conflict': {
      title = t('status.conflict');
      for (const c of res.conflicts) {
        if (c.equation === 'identity') {
          const el = state.byZ.get(c.elementZ);
          lines.push(t('conflict.identity', { symbol: `<b>${escapeHTML(el ? el.symbol : '?')}</b>`, expected: c.expected, actual: c.actual }));
          lines.push(t('conflict.inputs', { list: `<span class="mono">${escapeHTML(t('field.element'))}, Z</span>` }));
          continue;
        }
        const terms = c.terms;
        const params = {
          Z: fmtNum(terms.Z.value),
          N: terms.N ? fmtNum(terms.N.value) : '',
          E: terms.E ? fmtNum(terms.E.value) : '',
          expected: c.equation === 'charge' ? fmtQ(c.expected) : c.expected,
          actual: c.equation === 'charge' ? fmtQ(c.actual) : c.actual,
        };
        lines.push(`<span class="mono">${t(`conflict.${c.equation}`, params)}</span>`);
        const roots = [];
        for (const k of Object.keys(terms)) for (const r of rootInputs(k, res.origin)) if (!roots.includes(r)) roots.push(r);
        lines.push(t('conflict.inputs', { list: `<b class="mono">${roots.map((k) => varLabel(k, res)).join(', ')}</b>` }));
        for (const k of Object.keys(terms)) {
          if (terms[k].origin?.kind === 'derived') {
            lines.push(t('conflict.derived', { v: SYM[k], formula: `<span class="mono">${derivationFormula(k, res.origin, res.values).split(' = ').slice(1).join(' = ')}</span>` }));
          }
        }
      }
      lines.push(t('conflict.fix'));
      break;
    }
    case 'invalid': {
      title = t('status.invalid');
      for (const e of res.errors) {
        const field = e.field === 'element' ? t('field.element') : SYM[e.field];
        const value = e.value !== undefined ? fmtVal(e.field, e.value) : '';
        lines.push(t(`err.${e.code}`, { field: `<b>${escapeHTML(field)}</b>`, raw: escapeHTML(e.raw ?? ''), value }));
        if (e.derived) {
          lines.push(t('err.derived', { formula: `<span class="mono">${derivationFormula(e.field, res.origin, res.values)}</span>` }));
          if (e.code === 'nNegative') lines.push(t('err.hint.nNegative'));
          if (e.code === 'eNegative') lines.push(t('err.hint.eNegative'));
        }
      }
      break;
    }
    default:
      break;
  }

  box.className = `status status-${res.status}`;
  box.innerHTML = `
    <span class="status-icon" aria-hidden="true">${icons[res.status]}</span>
    <div class="status-body">
      <p class="status-title">${title}</p>
      ${lines.length ? `<div class="status-detail">${lines.map((l) => `<p>${l}</p>`).join('')}</div>` : ''}
    </div>`;
}

function renderValues(res) {
  const conflictVars = new Set();
  for (const c of res.conflicts) if (c.terms) Object.keys(c.terms).forEach((k) => conflictVars.add(k));
  const rows = VARS.map((k) => {
    const v = res.values[k];
    const o = res.origin[k];
    let badge = 'unknown';
    if (o?.kind === 'given') badge = k === 'Z' && res.sources?.Z === 'element' ? 'element' : 'given';
    else if (o?.kind === 'derived') badge = 'derived';
    return `
      <div class="val-row${conflictVars.has(k) ? ' is-conflict' : ''}" data-var="${k}">
        <span class="val-sym">${SYM[k]}</span>
        <span class="val-label">${t(`val.${k}`)}</span>
        <span class="badge badge-${badge}">${t(`badge.${badge}`)}</span>
        <span class="val-num">${fmtVal(k, v)}</span>
      </div>`;
  }).join('');

  const v = res.values;
  const checks = [];
  if (v.A !== undefined && v.Z !== undefined && v.N !== undefined) {
    const ok = v.A === v.Z + v.N;
    checks.push(`A = Z + N → ${v.A} ${ok ? '=' : '≠'} ${v.Z} + ${v.N} ${ok ? '✓' : '✗'}`);
  }
  if (v.Q !== undefined && v.Z !== undefined && v.E !== undefined) {
    const ok = v.Q === v.Z - v.E;
    checks.push(`q = Z − e⁻ → ${fmtQ(v.Q)} ${ok ? '=' : '≠'} ${v.Z} − ${v.E} ${ok ? '✓' : '✗'}`);
  }
  $('#values').innerHTML = rows + (checks.length ? `<div class="val-eq mono">${checks.join('<br>')}</div>` : '');
}

function speciesDisplayName(el, chem) {
  const name = elementName(el);
  const n = chem.naming;
  switch (n.kind) {
    case 'atom': return t('name.atom', { name });
    case 'cationSimple': return t('name.cationSimple', { name });
    case 'cationRoman': return t('name.cationRoman', { name, roman: n.roman });
    case 'anionIde': return t('name.anionIde', { ide: t(`anion.${n.key}`) });
    case 'anionGeneric': return t('name.anionGeneric', { name, charge: chargeLabel(chem.q) });
    case 'proton': return t('name.proton');
    case 'bareNucleus': return t('name.bareNucleus', { name });
    default: return name;
  }
}

function renderNuclide(res) {
  const box = $('#nuclide');
  if (res.status === 'empty' || res.status === 'invalid') {
    box.innerHTML = `<p class="placeholder">${t('nuclide.na')}</p>`;
    return;
  }
  const { Z, A, Q } = res.values;
  const el = Z !== undefined ? state.byZ.get(Z) : null;
  const usable = res.status !== 'conflict';
  const sym = el ? el.symbol : '?';
  const qText = usable && Q !== undefined ? toSuperscript(chargeLabel(Q, { unicode: false })) : '?';
  const qDisplay = usable && Q !== undefined ? (Q === 0 ? '0' : chargeLabel(Q)) : '?';

  let caption = '';
  if (usable && el && state.chem) {
    const iso = A !== undefined ? t('name.isotope', { name: elementName(el), A }) : elementName(el);
    caption = `
      <p class="nuclide-name">${escapeHTML(speciesDisplayName(el, state.chem))}</p>
      <p class="nuclide-sub"><span class="species-tag species-${state.chem.species}">${t(`species.${state.chem.species}`)}</span> · ${escapeHTML(iso)}</p>`;
  } else if (el) {
    caption = `<p class="nuclide-name">${escapeHTML(elementName(el))}</p>`;
  }

  const label = `${A ?? '?'} ${sym} ${qText}`;
  box.innerHTML = `
    <div class="nuclide" role="img" aria-label="${escapeHTML(label)}">
      <span class="nu-a${usable && A !== undefined ? '' : ' is-unknown'}">${usable && A !== undefined ? A : '?'}</span>
      <span class="nu-z${Z !== undefined ? '' : ' is-unknown'}">${Z !== undefined ? Z : '?'}</span>
      <span class="nu-sym${el ? '' : ' is-unknown'}">${sym}</span>
      <span class="nu-q${qDisplay === '0' ? ' is-zero' : ''}${qDisplay === '?' ? ' is-unknown' : ''}">${qDisplay}</span>
    </div>
    ${caption}`;
}

function renderBohr(res) {
  const box = $('#bohr');
  const { Z, N } = res.values;
  const usable = res.status === 'solved' || res.status === 'partial';
  if (!usable || Z === undefined) {
    box.innerHTML = `<p class="placeholder">${t('bohr.na')}</p>`;
    return;
  }
  const shells = state.chem ? state.chem.config.shells : [];
  const C = 200;
  const nucleusR = 52;
  const count = shells.length;
  const outerR = 188;
  const firstR = count > 1 ? nucleusR + (count > 5 ? 16 : 30) : 118;
  const step = count > 1 ? Math.min(58, (outerR - firstR) / (count - 1)) : 0;

  let rings = '';
  let labels = '';
  shells.forEach((n, i) => {
    const r = firstR + i * step;
    const outer = i === count - 1;
    const dotR = Math.max(2.6, Math.min(7.5, (Math.PI * r) / Math.max(n, 1) * 0.42));
    let dots = '';
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n - Math.PI / 2 + (i * 0.37);
      dots += `<circle class="bohr-electron" cx="${(C + r * Math.cos(a)).toFixed(2)}" cy="${(C + r * Math.sin(a)).toFixed(2)}" r="${dotR.toFixed(2)}"/>`;
    }
    rings += `<circle class="bohr-ring${outer ? ' outer' : ''}" cx="${C}" cy="${C}" r="${r.toFixed(2)}"/>`;
    rings += `<g class="bohr-orbit${i % 2 ? ' rev' : ''}" style="animation-duration:${40 + i * 12}s">${dots}</g>`;
    labels += `<g><rect x="${C + r * 0.70710678 - 14}" y="${C - r * 0.70710678 - 10}" width="28" height="20" rx="5" fill="var(--surface)" />
      <text class="bohr-label" x="${(C + r * 0.70710678).toFixed(1)}" y="${(C - r * 0.70710678 + 5).toFixed(1)}" text-anchor="middle">${SHELL_LETTERS[i]}</text></g>`;
  });

  const nText = N !== undefined ? `${N} n⁰` : '? n⁰';
  const el = state.byZ.get(Z);
  const aria = t('bohr.aria', { label: el ? el.symbol : `Z=${Z}` });
  box.innerHTML = `
    <svg viewBox="0 0 400 400" role="img" aria-label="${escapeHTML(aria)}" preserveAspectRatio="xMidYMid meet">
      ${rings}
      <circle class="bohr-nucleus" cx="${C}" cy="${C}" r="${nucleusR}"/>
      <text class="bohr-p" x="${C}" y="${C - 4}" text-anchor="middle">${Z} p⁺</text>
      <text class="bohr-n" x="${C}" y="${C + 22}" text-anchor="middle">${nText}</text>
      ${labels}
    </svg>`;
}

function renderConfig() {
  const box = $('#config');
  const chem = state.chem;
  if (!chem) {
    box.innerHTML = `<p class="placeholder">${t('config.na')}</p>`;
    return;
  }
  const shells = chem.config.shells
    .map((n, i) => `<span class="shell"><small>${SHELL_LETTERS[i]}</small><b>${n}</b></span>`)
    .join('');
  box.innerHTML = `
    <div class="config-line">
      <span class="config-key">${t('config.short')}</span><span class="config-val short">${chem.config.shorthand}</span>
      <span class="config-key">${t('config.full')}</span><span class="config-val">${chem.config.full}</span>
      <span class="config-key">${t('config.shells')}</span><span class="shells">${shells || '—'}</span>
    </div>`;
}

function renderInsights(res) {
  const box = $('#insights');
  const chem = state.chem;
  const el = res.values.Z !== undefined ? state.byZ.get(res.values.Z) : null;
  if (!chem || !el) {
    box.innerHTML = `<p class="placeholder">${t('config.na')}</p>`;
    return;
  }
  const items = [];
  const add = (cls, icon, html) => items.push(`<li><span class="ins-icon ${cls}" aria-hidden="true">${icon}</span><span>${html}</span></li>`);
  const name = escapeHTML(elementName(el));

  add('info', '◆', `<b>${t(`species.${chem.species}`)}</b> — ${escapeHTML(speciesDisplayName(el, chem))}`);
  if (chem.species === 'cation' && chem.changes) {
    add('info', '↑', t('ins.cationRule', { k: chem.changeCount, changes: `<span class="mono">${chem.changes}</span>` }));
  } else if (chem.species === 'anion' && chem.changes) {
    add('info', '↓', t('ins.anionRule', { k: chem.changeCount, changes: `<span class="mono">${chem.changes}</span>` }));
  }
  if (chem.isoNoble) {
    const ng = state.byZ.get(chem.isoNoble.Z);
    add('good', '★', t('ins.isoNoble', { noble: escapeHTML(elementName(ng)), symbol: ng.symbol, rule: t(`rule.${chem.isoNoble.rule}`) }));
  } else if (chem.sameCountAs) {
    const twin = state.byZ.get(chem.sameCountAs);
    add('info', '○', t('ins.notNoble', { name: escapeHTML(elementName(twin)), symbol: twin.symbol }));
  }
  for (const note of chem.notes) {
    const sub = note.sub ? `<span class="mono">${note.sub}</span>` : '';
    const cls = note.key === 'coreRemoved' ? 'warn' : 'good';
    add(cls, note.key === 'coreRemoved' ? '⚠' : '✓', t(`ins.${note.key}`, { sub, count: note.count }));
  }
  const list = el.commonOxidationStates.map(fmtQ).join(', ');
  if (chem.oxidation.kind === 'elemental') add('good', '✓', t('ox.elemental'));
  else if (chem.oxidation.kind === 'common') add('good', '✓', t('ox.common', { q: `<b class="mono">${fmtQ(chem.q)}</b>`, name, list }));
  else add('warn', '⚠', t('ox.unusual', { q: `<b class="mono">${fmtQ(chem.q)}</b>`, name, list }));
  if (chem.oxidation.predicted) add('warn', '⚛', t('ox.predicted'));
  if (chem.isotope) {
    const iso = t('name.isotope', { name: elementName(el), A: res.values.A });
    const ref = t('name.isotope', { name: elementName(el), A: chem.isotope.refA });
    const d = chem.isotope.delta;
    if (d === 0) add('good', '✓', t('iso.reference', { iso: `<b>${escapeHTML(iso)}</b>` }));
    else add('info', '⚖', t(d > 0 ? 'iso.heavier' : 'iso.lighter', { iso: `<b>${escapeHTML(iso)}</b>`, ref: escapeHTML(ref), k: Math.abs(d) }));
  }
  box.innerHTML = `<ul class="insights">${items.join('')}</ul>`;
}

function renderElement(res) {
  const box = $('#element-info');
  const Z = res.values.Z;
  const el = Z !== undefined && res.status !== 'invalid' ? state.byZ.get(Z) : null;
  if (!el) {
    box.innerHTML = `<p class="placeholder">—</p>`;
    return;
  }
  const q = state.chem ? state.chem.q : null;
  const ox = el.commonOxidationStates
    .map((s) => `<span class="ox-chip${s === q ? ' is-current' : ''}">${fmtQ(s)}</span>`)
    .join('');
  box.innerHTML = `
    <div class="el-head">
      <span class="el-name">${escapeHTML(elementName(el))} <span class="mono">(${el.symbol})</span></span>
      <span class="el-cat">${t(`cat.${el.categoryKey}`)}</span>
    </div>
    <dl class="el-table">
      <dt>Z</dt><dd>${el.atomicNumber}</dd>
      <dt>${t('info.period')}</dt><dd>${el.period}</dd>
      <dt>${t('info.group')}</dt><dd>${el.group ?? t('info.fseries')}</dd>
      <dt>${t('info.block')}</dt><dd>${el.block}</dd>
      <dt>${t('info.mass')}</dt><dd>${el.atomicMass}</dd>
      <dt>${t('info.ref')}</dt><dd>${escapeHTML(t('name.isotope', { name: el.symbol, A: el.atomicNumber + el.mostStableNeutrons }))} · N = ${el.mostStableNeutrons}</dd>
      <dt>${t('info.ox')}</dt><dd>${ox}</dd>
    </dl>`;
}

function markInputs(res) {
  for (const k of Object.keys(inputs)) inputs[k].classList.remove('is-invalid', 'is-conflict');
  if (res.status === 'invalid') {
    for (const e of res.errors) {
      if (e.derived) {
        for (const r of rootInputs(e.field, res.origin)) markField(r, res, 'is-invalid');
      } else markField(e.field, res, 'is-invalid');
    }
  }
  if (res.status === 'conflict') {
    for (const c of res.conflicts) {
      if (c.equation === 'identity') {
        inputs.element.classList.add('is-conflict');
        inputs.Z.classList.add('is-conflict');
        continue;
      }
      for (const k of Object.keys(c.terms)) for (const r of rootInputs(k, res.origin)) markField(r, res, 'is-conflict');
    }
  }
}

function markField(key, res, cls) {
  if (key === 'element') inputs.element.classList.add(cls);
  else if (key === 'Z' && res.sources?.Z === 'element') inputs.element.classList.add(cls);
  else if (inputs[key]) inputs[key].classList.add(cls);
}

/* ------------------------------------------------------------------ */
/* Language, theme, fullscreen                                         */
/* ------------------------------------------------------------------ */

function applyLanguage(lang) {
  setLang(lang);
  applyStatic();
  $$('.lang-switch .seg').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  $$('.stepper-row').forEach((row) => {
    const field = `${SYM[row.dataset.var]} (${t(`val.${row.dataset.var}`)})`;
    $('[data-step="-1"]', row).setAttribute('aria-label', t('stepper.dec', { field }));
    $('[data-step="1"]', row).setAttribute('aria-label', t('stepper.inc', { field }));
  });
  fillDatalist();
  updateThemeButton();
  updateFullscreenButton();
  render();
}

function fillDatalist() {
  const list = $('#element-list');
  if (!list) return;
  list.innerHTML = state.elements
    .map((el) => `<option value="${el.symbol}">${escapeHTML(elementName(el))} · Z = ${el.atomicNumber}</option>`)
    .join('');
}

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  storage(() => localStorage.setItem('aics.theme', theme));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = theme === 'light' ? '#ffffff' : '#0b1220';
  updateThemeButton();
}

function updateThemeButton() {
  const btn = $('#theme-toggle');
  const dark = currentTheme() === 'dark';
  $('.ctrl-icon', btn).textContent = dark ? '☀' : '☾';
  const label = $('.ctrl-label', btn);
  label.dataset.i18n = dark ? 'theme.toLight' : 'theme.toDark';
  label.textContent = t(label.dataset.i18n);
  btn.setAttribute('aria-pressed', String(!dark));
}

const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const fsSupported = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

async function toggleFullscreen() {
  try {
    if (fsElement()) {
      await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen());
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen());
    }
  } catch (err) {
    console.warn('Fullscreen request failed:', err);
  }
}

function updateFullscreenButton() {
  const btn = $('#fs-toggle');
  if (!fsSupported()) {
    btn.hidden = true;
    return;
  }
  const on = !!fsElement();
  $('.ctrl-icon', btn).textContent = on ? '⤡' : '⛶';
  const label = $('.ctrl-label', btn);
  label.dataset.i18n = on ? 'fs.exit' : 'fs.enter';
  label.textContent = t(label.dataset.i18n);
  btn.setAttribute('aria-pressed', String(on));
}

/* ------------------------------------------------------------------ */
/* Bootstrapping                                                       */
/* ------------------------------------------------------------------ */

function bindEvents() {
  const form = $('#solver-form');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    clearTimeout(debounceTimer);
    debounceTimer = null;
    runAnalysis();
    revealResults();
  });

  for (const [k, input] of Object.entries(inputs)) {
    input.addEventListener('input', () => {
      setActivePreset(null);
      scheduleAnalysis();
    });
    if (k !== 'element') {
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          stepField(k, ev.key === 'ArrowUp' ? 1 : -1);
        }
      });
    }
  }
  inputs.element.addEventListener('change', runAnalysis);

  $$('.step').forEach(bindStepper);

  $('#clear-btn').addEventListener('click', () => {
    clearInputs();
    setActivePreset(null);
    runAnalysis();
  });

  $$('.preset').forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));

  $$('.lang-switch .seg').forEach((b) => b.addEventListener('click', () => applyLanguage(b.dataset.lang)));

  $('#theme-toggle').addEventListener('click', () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark'));

  $('#fs-toggle').addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', updateFullscreenButton);
  document.addEventListener('webkitfullscreenchange', updateFullscreenButton);

  const legendBtn = $('#legend-toggle');
  legendBtn.addEventListener('click', () => {
    const legend = $('#legend');
    legend.hidden = !legend.hidden;
    legendBtn.setAttribute('aria-expanded', String(!legend.hidden));
  });
}

async function init() {
  for (const k of Object.keys(inputs)) inputs[k] = $(`#in-${k}`);
  setLang(detectLang());
  applyStatic();
  bindEvents();

  try {
    const response = await fetch('data/elements.json');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.elements = await response.json();
  } catch (err) {
    console.error(err);
    const box = $('#status');
    box.className = 'status status-invalid';
    box.innerHTML = `<span class="status-icon" aria-hidden="true">✖</span><div class="status-body"><p class="status-title">${t('load.error')}</p></div>`;
    return;
  }
  state.byZ = new Map(state.elements.map((el) => [el.atomicNumber, el]));
  applyLanguage(getLang());
  runAnalysis();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
