/**
 * Algorithmic chemistry engine: electron configurations, ionization rules,
 * noble-gas analysis and oxidation-state checks. Nothing here is hardcoded
 * per element except the documented ground-state Aufbau exceptions.
 */

/** Madelung (n + l, then n) filling order through Z = 118. */
export const AUFBAU_ORDER = [
  '1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d',
  '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p',
];

const L_OF = { s: 0, p: 1, d: 2, f: 3 };
const CAPACITY = { s: 2, p: 6, d: 10, f: 14 };
export const SHELL_LETTERS = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];
export const NOBLE_GASES = [
  { Z: 2, symbol: 'He' },
  { Z: 10, symbol: 'Ne' },
  { Z: 18, symbol: 'Ar' },
  { Z: 36, symbol: 'Kr' },
  { Z: 54, symbol: 'Xe' },
  { Z: 86, symbol: 'Rn' },
  { Z: 118, symbol: 'Og' },
];

/**
 * Neutral-atom ground-state exceptions to the Madelung rule, expressed as
 * electron moves applied on top of the plain Aufbau filling.
 * The d-block cases are the classic Cr/Cu, 4d and 5d anomalies; the f-block
 * entries keep La…Lr consistent with spectroscopic ground states.
 */
export const AUFBAU_EXCEPTIONS = {
  24: [['4s', '3d', 1]], // Cr  [Ar] 3d5 4s1
  29: [['4s', '3d', 1]], // Cu  [Ar] 3d10 4s1
  41: [['5s', '4d', 1]], // Nb  [Kr] 4d4 5s1
  42: [['5s', '4d', 1]], // Mo  [Kr] 4d5 5s1
  44: [['5s', '4d', 1]], // Ru  [Kr] 4d7 5s1
  45: [['5s', '4d', 1]], // Rh  [Kr] 4d8 5s1
  46: [['5s', '4d', 2]], // Pd  [Kr] 4d10
  47: [['5s', '4d', 1]], // Ag  [Kr] 4d10 5s1
  78: [['6s', '5d', 1]], // Pt  [Xe] 4f14 5d9 6s1
  79: [['6s', '5d', 1]], // Au  [Xe] 4f14 5d10 6s1
  57: [['4f', '5d', 1]], // La  [Xe] 5d1 6s2
  58: [['4f', '5d', 1]], // Ce  [Xe] 4f1 5d1 6s2
  64: [['4f', '5d', 1]], // Gd  [Xe] 4f7 5d1 6s2
  89: [['5f', '6d', 1]], // Ac  [Rn] 6d1 7s2
  90: [['5f', '6d', 2]], // Th  [Rn] 6d2 7s2
  91: [['5f', '6d', 1]], // Pa  [Rn] 5f2 6d1 7s2
  92: [['5f', '6d', 1]], // U   [Rn] 5f3 6d1 7s2
  93: [['5f', '6d', 1]], // Np  [Rn] 5f4 6d1 7s2
  96: [['5f', '6d', 1]], // Cm  [Rn] 5f7 6d1 7s2
  103: [['6d', '7p', 1]], // Lr [Rn] 5f14 7s2 7p1
};

export const subshellN = (sub) => Number(sub[0]);
export const subshellL = (sub) => L_OF[sub[1]];
export const capacityOf = (sub) => CAPACITY[sub[1]];

/** Plain Madelung filling of e electrons → Map(subshell → count) in Aufbau order. */
export function aufbauFill(e) {
  const config = new Map();
  let left = e;
  for (const sub of AUFBAU_ORDER) {
    if (left <= 0) break;
    const k = Math.min(capacityOf(sub), left);
    config.set(sub, k);
    left -= k;
  }
  if (left > 0) throw new RangeError('Electron count exceeds the 7p shell (Z > 118).');
  return config;
}

/** Ground-state configuration of the neutral atom, including exceptions. */
export function neutralConfig(Z) {
  const config = aufbauFill(Z);
  for (const [from, to, k] of AUFBAU_EXCEPTIONS[Z] || []) {
    config.set(from, (config.get(from) || 0) - k);
    config.set(to, (config.get(to) || 0) + k);
  }
  return config;
}

/** Subshells of the noble-gas core preceding Z (the frozen inner electrons). */
function coreSubshellsFor(Z) {
  const core = [...NOBLE_GASES].reverse().find((ng) => ng.Z < Z);
  return core ? new Set(AUFBAU_ORDER.slice(0, coreSubshellCount(core.Z))) : new Set();
}

function coreSubshellCount(nobleZ) {
  let sum = 0;
  for (let i = 0; i < AUFBAU_ORDER.length; i++) {
    sum += capacityOf(AUFBAU_ORDER[i]);
    if (sum === nobleZ) return i + 1;
  }
  return 0;
}

/**
 * Configuration of the species with atomic number Z and e electrons.
 *
 * Cations: electrons are removed from the neutral ground state, valence
 * subshells first, ordered by highest principal quantum number n (then
 * highest l). So Fe → Fe²⁺ loses 4s² before any 3d, and Sn²⁺ keeps 5s².
 * Only when the valence shell is exhausted are core electrons removed.
 *
 * Anions: extra electrons enter the next available subshells in Aufbau order.
 *
 * @returns {{config: Map<string, number>, coreRemoved: number}}
 */
export function speciesConfig(Z, e) {
  const config = neutralConfig(Z);
  let coreRemoved = 0;
  if (e < Z) {
    const core = coreSubshellsFor(Z);
    const byOuterFirst = (a, b) => subshellN(b) - subshellN(a) || subshellL(b) - subshellL(a);
    const valenceOrder = [...config.keys()].filter((s) => !core.has(s)).sort(byOuterFirst);
    const coreOrder = [...config.keys()].filter((s) => core.has(s)).sort(byOuterFirst);
    let toRemove = Z - e;
    for (const sub of [...valenceOrder, ...coreOrder]) {
      while (toRemove > 0 && config.get(sub) > 0) {
        config.set(sub, config.get(sub) - 1);
        if (core.has(sub)) coreRemoved++;
        toRemove--;
      }
    }
  } else if (e > Z) {
    let toAdd = e - Z;
    for (const sub of AUFBAU_ORDER) {
      if (toAdd <= 0) break;
      const free = capacityOf(sub) - (config.get(sub) || 0);
      const k = Math.min(free, toAdd);
      if (k > 0) {
        config.set(sub, (config.get(sub) || 0) + k);
        toAdd -= k;
      }
    }
    if (toAdd > 0) throw new RangeError('Electron count exceeds the 7p shell.');
  }
  for (const [sub, k] of [...config]) if (k <= 0) config.delete(sub);
  return { config, coreRemoved };
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const SUPERSCRIPT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻' };
export const toSuperscript = (s) => String(s).split('').map((c) => SUPERSCRIPT[c] ?? c).join('');

/** Subshells in conventional (n, then l) reading order. */
export function orderedEntries(config) {
  return [...config.entries()].sort(
    ([a], [b]) => subshellN(a) - subshellN(b) || subshellL(a) - subshellL(b),
  );
}

export function formatConfig(entries) {
  return entries.map(([sub, k]) => `${sub}${toSuperscript(k)}`).join(' ');
}

function isNobleCoreFilled(config, nobleZ) {
  const subs = AUFBAU_ORDER.slice(0, coreSubshellCount(nobleZ));
  return subs.every((s) => config.get(s) === capacityOf(s));
}

/**
 * Noble-gas shorthand, e.g. "[Ar] 3d⁶". Ions that reach a noble-gas
 * configuration collapse to the bare core ("[Ne]" for N³⁻ or Na⁺); neutral
 * atoms always use the preceding noble gas ("[He] 2s² 2p⁶" for Ne).
 */
export function shorthand(config, { allowExactCore = true } = {}) {
  let total = 0;
  for (const k of config.values()) total += k;
  const core = [...NOBLE_GASES].reverse().find(
    (ng) => (allowExactCore || ng.Z < total) && isNobleCoreFilled(config, ng.Z),
  );
  if (!core) return { core: null, text: formatConfig(orderedEntries(config)) || '—' };
  const coreSubs = new Set(AUFBAU_ORDER.slice(0, coreSubshellCount(core.Z)));
  const rest = orderedEntries(config).filter(([s]) => !coreSubs.has(s));
  return { core: core.symbol, text: `[${core.symbol}]${rest.length ? ' ' + formatConfig(rest) : ''}` };
}

/** Electrons per shell K…Q. */
export function shellCounts(config) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const [sub, k] of config) counts[subshellN(sub) - 1] += k;
  while (counts.length && counts[counts.length - 1] === 0) counts.pop();
  return counts;
}

/** "3−", "2+", "" for neutral. */
export function chargeLabel(q, { unicode = true } = {}) {
  if (q === 0) return '0';
  const mag = Math.abs(q);
  const sign = q > 0 ? '+' : unicode ? '−' : '-';
  return `${mag === 1 ? '' : mag}${sign}`;
}

export function toRoman(n) {
  const table = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

/* ------------------------------------------------------------------ */
/* Analysis                                                            */
/* ------------------------------------------------------------------ */

const sameConfig = (a, b) =>
  a.size === b.size && [...a].every(([s, k]) => b.get(s) === k);

/** Standard monatomic anion stems (charge = the group's octet charge). */
export const ANION_KEYS = {
  1: 'hydride', 5: 'boride', 6: 'carbide', 7: 'nitride', 8: 'oxide', 9: 'fluoride',
  14: 'silicide', 15: 'phosphide', 16: 'sulfide', 17: 'chloride', 32: 'germanide',
  33: 'arsenide', 34: 'selenide', 35: 'bromide', 51: 'antimonide', 52: 'telluride',
  53: 'iodide', 85: 'astatide',
};

/** Octet-completing anion charge for a main-group element, or null. */
function octetAnionCharge(el) {
  if (el.atomicNumber === 1) return -1;
  if (el.group >= 13 && el.group <= 17) return el.group - 18;
  return null;
}

/**
 * Full chemical analysis of a species. Language-neutral: returns keys and
 * numbers which the UI renders through i18n.
 */
export function analyze(el, Z, e, N = null) {
  const q = Z - e;
  const { config, coreRemoved } = speciesConfig(Z, e);
  const entries = orderedEntries(config);
  const shells = shellCounts(config);
  const sh = shorthand(config, { allowExactCore: e !== Z });

  // Species type and naming
  const species = q === 0 ? 'neutral' : q > 0 ? 'cation' : 'anion';
  let naming = null;
  if (e === 0) {
    naming = { kind: Z === 1 ? 'proton' : 'bareNucleus' };
  } else if (species === 'cation') {
    const positives = el.commonOxidationStates.filter((s) => s > 0);
    if (Z === 1 && q === 1) naming = { kind: 'proton' };
    else if (positives.length > 1 || (positives.length === 1 && positives[0] !== q)) naming = { kind: 'cationRoman', roman: toRoman(q) };
    else naming = { kind: 'cationSimple' };
  } else if (species === 'anion') {
    const octetQ = octetAnionCharge(el);
    if (ANION_KEYS[Z] && q === octetQ) naming = { kind: 'anionIde', key: ANION_KEYS[Z] };
    else naming = { kind: 'anionGeneric' };
  } else {
    naming = { kind: 'atom' };
  }

  // Noble-gas / stability analysis
  const notes = [];
  let isoNoble = null;
  if (e > 0) {
    const ng = NOBLE_GASES.find((g) => g.Z === e);
    if (ng && sameConfig(config, aufbauFill(e))) {
      isoNoble = { symbol: ng.symbol, Z: ng.Z, rule: e === 2 ? 'duplet' : 'octet' };
    }
  }
  if (!isoNoble && e > 0) {
    const outerN = shells.length;
    const outer = entries.filter(([s]) => subshellN(s) === outerN);
    const outerCount = shells[outerN - 1];
    const prevD = config.get(`${outerN - 1}d`);
    // Pseudo-noble gas: outermost shell is a full s² p⁶ d¹⁰ (18 e⁻), e.g. Zn²⁺, Ga³⁺, Ag⁺
    if (outerCount === 18 && outer.every(([s, k]) => k === capacityOf(s)) && outer.some(([s]) => s.endsWith('d'))) {
      notes.push({ key: 'pseudoNoble' });
    }
    // Inert pair: ns² outside a filled (n−1)d¹⁰, e.g. Sn²⁺, Pb²⁺, Tl⁺, Bi³⁺
    if (outer.length === 1 && outer[0][0].endsWith('s') && outer[0][1] === 2 && prevD === 10 && species === 'cation') {
      notes.push({ key: 'inertPair', sub: outer[0][0] });
    }
  }
  // Half-filled / filled d or f subshells beyond the core (Hund stability)
  for (const [sub, k] of entries) {
    const l = sub[1];
    if ((l === 'd' || l === 'f') && k === capacityOf(sub) / 2) notes.push({ key: 'halfFilled', sub, count: k });
  }
  if (coreRemoved > 0) notes.push({ key: 'coreRemoved', count: coreRemoved });

  // Which subshells changed relative to the neutral atom (for the ionization rule text)
  const neutral = neutralConfig(Z);
  const changes = [];
  for (const sub of new Set([...neutral.keys(), ...config.keys()])) {
    const diff = (config.get(sub) || 0) - (neutral.get(sub) || 0);
    if (diff !== 0) changes.push([sub, Math.abs(diff)]);
  }
  // Cations list removals in the order they happen (outermost first)
  changes.sort(([a], [b]) =>
    species === 'cation'
      ? subshellN(b) - subshellN(a) || subshellL(b) - subshellL(a)
      : AUFBAU_ORDER.indexOf(a) - AUFBAU_ORDER.indexOf(b));

  // Oxidation state assessment
  let oxidation;
  if (q === 0) oxidation = { kind: 'elemental' };
  else if (el.commonOxidationStates.includes(q)) oxidation = { kind: 'common' };
  else oxidation = { kind: 'unusual' };
  if (Z >= 104) oxidation.predicted = true;

  // Isotope relative to the reference (most abundant / longest-lived) isotope
  let isotope = null;
  if (N !== null && N !== undefined) {
    const ref = el.mostStableNeutrons;
    isotope = { delta: N - ref, refA: Z + ref, refN: ref };
  }

  return {
    q, species, naming, isoNoble, notes, oxidation, isotope,
    changes: formatConfig(changes),
    changeCount: Math.abs(q),
    sameCountAs: e >= 1 && e <= 118 ? e : null,
    config: {
      entries,
      full: formatConfig(entries) || '—',
      shorthand: sh.text,
      core: sh.core,
      shells,
    },
  };
}
