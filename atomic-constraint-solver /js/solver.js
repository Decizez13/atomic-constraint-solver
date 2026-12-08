/**
 * Constraint solver for the five particle variables of a monatomic species.
 *
 *   Z  protons (atomic number)     N  neutrons
 *   E  electrons                   A  mass number
 *   Q  net charge (oxidation state of the monatomic species)
 *
 * Two linear constraints bind them:
 *   (mass)    A = Z + N
 *   (charge)  Q = Z - E
 *
 * Any subset of the variables may be supplied. Unknowns are deduced by
 * repeated propagation; contradictions, physically invalid values and
 * underdetermined systems are reported as structured, language-neutral
 * diagnostics that the UI localizes via i18n.js.
 */

export const VARS = ['Z', 'N', 'E', 'A', 'Q'];

/** The two constraints, each written as result = f(a, b) with its inverses. */
export const EQUATIONS = {
  mass: { vars: ['A', 'Z', 'N'] },   // A = Z + N
  charge: { vars: ['Q', 'Z', 'E'] }, // Q = Z - E
};

export const LIMITS = { Z_MIN: 1, Z_MAX: 118, E_MAX: 118 };

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

const MINUS_CHARS = /[−‒–—﹣－]/g;

function normalizeNumberText(text) {
  return String(text ?? '').trim().replace(MINUS_CHARS, '-').replace(/\s+/g, '').replace(',', '.');
}

/**
 * Parse a particle count (Z, N, e⁻, A).
 * @returns {{empty:true}|{value:number}|{error:'notNumber'|'notInteger', raw:string}}
 */
export function parseCount(text) {
  const s = normalizeNumberText(text);
  if (s === '') return { empty: true };
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return { error: 'notNumber', raw: s };
  const n = Number(s);
  if (!Number.isInteger(n)) return { error: 'notInteger', raw: s };
  return { value: n };
}

/**
 * Parse a net charge. Accepts "-3", "+2", "2+", "3-", "0", "+", "-" (±1)
 * and the Unicode minus sign.
 */
export function parseCharge(text) {
  const s = normalizeNumberText(text);
  if (s === '') return { empty: true };
  if (s === '+') return { value: 1 };
  if (s === '-') return { value: -1 };
  const lead = s.match(/^([+-]?)(\d+(?:\.\d+)?)$/);
  const trail = s.match(/^(\d+(?:\.\d+)?)([+-])$/);
  let sign = 1;
  let mag;
  if (lead) {
    sign = lead[1] === '-' ? -1 : 1;
    mag = Number(lead[2]);
  } else if (trail) {
    sign = trail[2] === '-' ? -1 : 1;
    mag = Number(trail[1]);
  } else {
    return { error: 'notCharge', raw: s };
  }
  if (!Number.isInteger(mag)) return { error: 'notInteger', raw: s };
  return { value: sign * mag || 0 };
}

/** Case- and diacritic-insensitive key, tolerant of Turkish dotted/dotless i. */
export function foldName(text) {
  return String(text ?? '')
    .trim()
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

/** Find an element by symbol, English name or Turkish name. */
export function findElement(text, elements) {
  const raw = String(text ?? '').trim();
  if (!raw) return null;
  const key = foldName(raw);
  return (
    elements.find((el) => el.symbol.toLowerCase() === raw.toLowerCase()) ||
    elements.find((el) => foldName(el.name_en) === key || foldName(el.name_tr) === key) ||
    null
  );
}

/* ------------------------------------------------------------------ */
/* Propagation                                                         */
/* ------------------------------------------------------------------ */

/**
 * Deduce unknowns from the knowns. Never overwrites a known value, so any
 * inconsistency surfaces later in `checkConsistency`.
 * @param {Object<string, number>} given
 * @returns {{values: Object<string, number>, origin: Object<string, object>}}
 */
export function propagate(given) {
  const values = { ...given };
  const origin = {};
  for (const k of Object.keys(given)) origin[k] = { kind: 'given' };

  const has = (k) => values[k] !== undefined;
  const set = (k, v, equation, from) => {
    values[k] = v;
    origin[k] = { kind: 'derived', equation, from };
    return true;
  };

  let changed = true;
  while (changed) {
    changed = false;
    // mass: A = Z + N
    if (!has('A') && has('Z') && has('N')) changed = set('A', values.Z + values.N, 'mass', ['Z', 'N']);
    if (!has('N') && has('A') && has('Z')) changed = set('N', values.A - values.Z, 'mass', ['A', 'Z']) || changed;
    if (!has('Z') && has('A') && has('N')) changed = set('Z', values.A - values.N, 'mass', ['A', 'N']) || changed;
    // charge: Q = Z - E
    if (!has('Q') && has('Z') && has('E')) changed = set('Q', values.Z - values.E, 'charge', ['Z', 'E']) || changed;
    if (!has('E') && has('Z') && has('Q')) changed = set('E', values.Z - values.Q, 'charge', ['Z', 'Q']) || changed;
    if (!has('Z') && has('Q') && has('E')) changed = set('Z', values.Q + values.E, 'charge', ['Q', 'E']) || changed;
  }
  return { values, origin };
}

/** Symbolic version of propagate: which variables become known from a set. */
export function closure(knownSet) {
  const known = new Set(knownSet);
  let changed = true;
  while (changed) {
    changed = false;
    for (const eq of Object.values(EQUATIONS)) {
      const missing = eq.vars.filter((v) => !known.has(v));
      if (missing.length === 1) {
        known.add(missing[0]);
        changed = true;
      }
    }
  }
  return known;
}

function checkConsistency(values, origin) {
  const conflicts = [];
  const has = (k) => values[k] !== undefined;
  if (has('A') && has('Z') && has('N') && values.A !== values.Z + values.N) {
    conflicts.push({
      equation: 'mass',
      target: 'A',
      expected: values.Z + values.N,
      actual: values.A,
      terms: pickTerms(['Z', 'N', 'A'], values, origin),
    });
  }
  if (has('Q') && has('Z') && has('E') && values.Q !== values.Z - values.E) {
    conflicts.push({
      equation: 'charge',
      target: 'Q',
      expected: values.Z - values.E,
      actual: values.Q,
      terms: pickTerms(['Z', 'E', 'Q'], values, origin),
    });
  }
  return conflicts;
}

function pickTerms(keys, values, origin) {
  const out = {};
  for (const k of keys) out[k] = { value: values[k], origin: origin[k] };
  return out;
}

/** Inputs that ultimately produced a variable (walks the derivation chain). */
export function rootInputs(key, origin, seen = new Set()) {
  const o = origin[key];
  if (!o) return [];
  if (o.kind === 'given') return [key];
  const roots = [];
  for (const f of o.from) {
    if (seen.has(f)) continue;
    seen.add(f);
    for (const r of rootInputs(f, origin, seen)) if (!roots.includes(r)) roots.push(r);
  }
  return roots;
}

/**
 * Minimal additional inputs that would fully determine the system.
 * @returns {{size:number, options:string[][]}}
 */
export function suggestMissing(knownKeys) {
  const unknown = VARS.filter((v) => !knownKeys.includes(v));
  for (let size = 1; size <= unknown.length; size++) {
    const options = combinations(unknown, size).filter(
      (combo) => closure([...knownKeys, ...combo]).size === VARS.length,
    );
    if (options.length) return { size, options };
  }
  return { size: 0, options: [] };
}

function combinations(arr, k) {
  if (k === 0) return [[]];
  const out = [];
  arr.forEach((v, i) => {
    for (const rest of combinations(arr.slice(i + 1), k - 1)) out.push([v, ...rest]);
  });
  return out;
}

/* ------------------------------------------------------------------ */
/* Main entry point                                                    */
/* ------------------------------------------------------------------ */

/**
 * Solve the system from raw text inputs.
 * @param {{element?:string, Z?:string, N?:string, E?:string, A?:string, Q?:string}} raw
 * @param {Array<object>} elements dataset
 * @returns {object} structured result (see README "Solver result")
 */
export function solve(raw, elements) {
  const errors = [];
  const given = {};
  const sources = {}; // variable -> 'input' | 'element'

  // 1. Parse numeric fields
  for (const key of ['Z', 'N', 'E', 'A']) {
    const p = parseCount(raw[key]);
    if (p.error) errors.push({ code: p.error, field: key, raw: p.raw });
    else if (!p.empty) {
      given[key] = p.value;
      sources[key] = 'input';
    }
  }
  const pq = parseCharge(raw.Q);
  if (pq.error) errors.push({ code: pq.error === 'notInteger' ? 'notInteger' : 'notCharge', field: 'Q', raw: pq.raw });
  else if (!pq.empty) {
    given.Q = pq.value;
    sources.Q = 'input';
  }

  // 2. Element shortcut
  let elementFromInput = null;
  const elText = String(raw.element ?? '').trim();
  if (elText) {
    elementFromInput = findElement(elText, elements);
    if (!elementFromInput) {
      errors.push({ code: 'unknownElement', field: 'element', raw: elText });
    } else if (given.Z !== undefined && given.Z !== elementFromInput.atomicNumber) {
      return result('conflict', {
        conflicts: [{ equation: 'identity', expected: elementFromInput.atomicNumber, actual: given.Z, elementZ: elementFromInput.atomicNumber }],
        given, sources,
      });
    } else if (given.Z === undefined) {
      given.Z = elementFromInput.atomicNumber;
      sources.Z = 'element';
    }
  }

  // 3. Range checks on given values
  errors.push(...rangeErrors(given, null));
  if (errors.length) return result('invalid', { errors, given, sources });

  if (Object.keys(given).length === 0) return result('empty', { given, sources });

  // 4. Propagate & check
  const { values, origin } = propagate(given);
  const conflicts = checkConsistency(values, origin);
  if (conflicts.length) return result('conflict', { conflicts, values, origin, given, sources });

  // 5. Physical validity of derived values
  const derivedErrors = rangeErrors(values, origin);
  if (derivedErrors.length) return result('invalid', { errors: derivedErrors, values, origin, given, sources });

  // 6. Determinacy
  const known = VARS.filter((v) => values[v] !== undefined);
  if (known.length < VARS.length) {
    return result('partial', { values, origin, given, sources, missing: suggestMissing(known) });
  }
  return result('solved', { values, origin, given, sources });
}

function rangeErrors(values, origin) {
  const errs = [];
  const derivedOnly = origin !== null;
  const check = (key, ok, code, extra = {}) => {
    if (values[key] === undefined) return;
    if (derivedOnly && origin[key]?.kind !== 'derived') return;
    if (!ok(values[key])) {
      errs.push({
        code,
        field: key,
        value: values[key],
        derived: derivedOnly,
        from: derivedOnly ? origin[key].from : undefined,
        equation: derivedOnly ? origin[key].equation : undefined,
        ...extra,
      });
    }
  };
  check('Z', (v) => v >= LIMITS.Z_MIN && v <= LIMITS.Z_MAX, 'zRange');
  check('N', (v) => v >= 0, 'nNegative');
  check('E', (v) => v >= 0, 'eNegative');
  check('A', (v) => v >= 1, 'aRange');
  // Electron configurations are defined through Z = 118 (7p filled).
  check('E', (v) => v <= LIMITS.E_MAX, 'eTooMany');
  return errs;
}

function result(status, data) {
  return {
    status,
    values: {},
    origin: {},
    errors: [],
    conflicts: [],
    missing: null,
    ...data,
  };
}
