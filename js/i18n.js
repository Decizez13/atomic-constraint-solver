/**
 * Bilingual dictionary (English / Turkish) and a tiny translation runtime.
 * Templates use {placeholders}; missing keys fall back to English, then to the key.
 */

const STORAGE_KEY = 'aics.lang';
export const LANGS = ['en', 'tr'];

export const DICT = {
  en: {
    'app.title': 'Atomic & Ion Constraint Solver',
    'app.tagline': 'Enter any known values — the solver deduces the rest.',
    'lang.switch': 'Switch language',
    'theme.toLight': 'Daylight Board',
    'theme.toDark': 'Dark Lab',
    'theme.switch': 'Switch theme',
    'fs.enter': 'Fullscreen',
    'fs.exit': 'Exit Fullscreen',

    'panel.inputs': 'Known Values',
    'inputs.hint': 'Leave unknown fields blank. Use − / + to step values live.',
    'field.element': 'Element (symbol or name)',
    'field.element.ph': 'e.g. Fe, Iron, Demir',
    'field.Z': 'Protons · Atomic number',
    'field.N': 'Neutrons',
    'field.E': 'Electrons',
    'field.A': 'Mass number',
    'field.Q': 'Net charge',
    'field.Q.ph': '−3, +2, 2+',
    'field.ph': '?',
    'stepper.dec': 'Decrease {field}',
    'stepper.inc': 'Increase {field}',
    'btn.analyze': 'Analyze',
    'btn.clear': 'Clear',
    'btn.legend': 'Legend',
    'presets.title': 'Classroom Presets',
    'preset.nitride': 'Nitride Anion',
    'preset.iron3': 'Iron(III) Cation',
    'preset.c14': 'Carbon-14 Isotope',
    'preset.contradiction': 'Contradiction Demo',

    'legend.title': 'How to read the results',
    'legend.given': 'value you entered',
    'legend.element': 'filled in from the element name/symbol',
    'legend.derived': 'deduced by the solver',
    'legend.unknown': 'not yet determined',
    'legend.eq': 'Constraints: A = Z + N and q = Z − e⁻',

    'badge.given': 'given',
    'badge.element': 'element',
    'badge.derived': 'derived',
    'badge.unknown': 'unknown',

    'status.empty': 'Enter at least one value, or tap a classroom preset.',
    'status.solved': 'Fully determined — all five quantities solved.',
    'status.partial': 'Underdetermined — more information needed.',
    'status.conflict': 'Contradiction detected',
    'status.invalid': 'Physically invalid input',

    'missing.single': 'Add any one of: {list}.',
    'missing.multi': 'Add {n} more values, for example: {list}.',
    'missing.or': ' or ',
    'missing.and': ' and ',
    'var.Z': 'Z (protons or element)',
    'var.N': 'N (neutrons)',
    'var.E': 'e⁻ (electrons)',
    'var.A': 'A (mass number)',
    'var.Q': 'q (charge)',

    'conflict.mass': 'Mass balance violated: A = Z + N gives {Z} + {N} = {expected}, but A = {actual}.',
    'conflict.charge': 'Charge balance violated: q = Z − e⁻ gives {Z} − {E} = {expected}, but q = {actual}.',
    'conflict.identity': 'Element {symbol} has Z = {expected}, but Z = {actual} was entered.',
    'conflict.inputs': 'Conflicting inputs: {list}.',
    'conflict.derived': '{v} = {formula} was derived from your other inputs.',
    'conflict.fix': 'Clear or correct one of these inputs to resolve the contradiction.',

    'err.notNumber': '{field}: “{raw}” is not a number.',
    'err.notInteger': '{field}: particle counts and charges must be whole numbers (got {raw}).',
    'err.notCharge': '{field}: cannot read “{raw}”. Use forms like −3, +2 or 2+.',
    'err.unknownElement': 'No element matches “{raw}” (symbol, English or Turkish name).',
    'err.zRange': 'Z = {value} is outside the periodic table (1–118).',
    'err.nNegative': 'N = {value}: a nucleus cannot have a negative number of neutrons.',
    'err.eNegative': 'e⁻ = {value}: electron count cannot be negative.',
    'err.aRange': 'A = {value}: mass number must be at least 1.',
    'err.eTooMany': 'e⁻ = {value}: more than 118 electrons would exceed the 7p subshell.',
    'err.derived': 'Derived via {formula}.',
    'err.hint.nNegative': 'The mass number A can never be smaller than Z.',
    'err.hint.eNegative': 'A positive charge q can never exceed the number of protons Z.',

    'sec.values': 'Particle Balance',
    'sec.nuclide': 'Nuclide Notation',
    'sec.bohr': 'Bohr Shell Model',
    'sec.config': 'Electron Configuration',
    'sec.insights': 'Chemical Insights',
    'sec.element': 'Element Data',

    'val.Z': 'Protons',
    'val.N': 'Neutrons',
    'val.E': 'Electrons',
    'val.A': 'Mass number',
    'val.Q': 'Charge',

    'config.full': 'Full',
    'config.short': 'Noble-gas core',
    'config.shells': 'Electrons per shell',
    'config.na': 'Needs Z and e⁻ to build the configuration.',
    'bohr.nucleus': 'nucleus',
    'bohr.aria': 'Bohr shell diagram of {label}',
    'bohr.na': 'The diagram appears once Z is known.',
    'nuclide.na': 'Waiting for data…',

    'info.category': 'Category',
    'info.period': 'Period',
    'info.group': 'Group',
    'info.block': 'Block',
    'info.mass': 'Atomic mass',
    'info.ref': 'Reference isotope',
    'info.ox': 'Common oxidation states',
    'info.fseries': '— (f-series)',

    'species.neutral': 'Neutral atom',
    'species.cation': 'Cation',
    'species.anion': 'Anion',

    'name.atom': '{name} atom',
    'name.cationSimple': '{name} ion',
    'name.cationRoman': '{name}({roman}) cation',
    'name.anionIde': '{ide} anion',
    'name.anionGeneric': '{name} anion ({charge})',
    'name.proton': 'Hydrogen ion (bare proton)',
    'name.bareNucleus': 'Fully ionized {name} nucleus',
    'name.isotope': '{name}-{A}',

    'anion.hydride': 'Hydride', 'anion.boride': 'Boride', 'anion.carbide': 'Carbide',
    'anion.nitride': 'Nitride', 'anion.oxide': 'Oxide', 'anion.fluoride': 'Fluoride',
    'anion.silicide': 'Silicide', 'anion.phosphide': 'Phosphide', 'anion.sulfide': 'Sulfide',
    'anion.chloride': 'Chloride', 'anion.germanide': 'Germanide', 'anion.arsenide': 'Arsenide',
    'anion.selenide': 'Selenide', 'anion.bromide': 'Bromide', 'anion.antimonide': 'Antimonide',
    'anion.telluride': 'Telluride', 'anion.iodide': 'Iodide', 'anion.astatide': 'Astatide',

    'ins.isoNoble': 'Isoelectronic with {noble} ({symbol}) — {rule} rule satisfied: closed-shell noble-gas configuration, high stability.',
    'ins.notNoble': 'Not a noble-gas configuration. Same electron count as a neutral {name} ({symbol}) atom.',
    'rule.duplet': 'duplet',
    'rule.octet': 'octet',
    'ins.pseudoNoble': 'Pseudo-noble-gas configuration: filled 18-electron outer shell (s² p⁶ d¹⁰).',
    'ins.inertPair': 'Inert-pair configuration: the {sub}² pair is retained outside a filled d¹⁰ subshell.',
    'ins.halfFilled': '{sub} subshell is exactly half-filled ({count} e⁻) — extra exchange stability.',
    'ins.coreRemoved': '{count} core electron(s) removed — requires extreme ionization energy (plasma / gas phase only).',
    'ins.cationRule': 'Cation rule: {k} electron(s) removed from the highest-n shell first: {changes}.',
    'ins.anionRule': 'Anion rule: {k} electron(s) added in Aufbau order: {changes}.',
    'ox.elemental': 'Oxidation state 0 — elemental (uncombined) state.',
    'ox.common': 'Oxidation state {q} is a common, stable state of {name} (common: {list}).',
    'ox.unusual': 'Oxidation state {q} is unusual for {name} (common: {list}) — rare, transient or synthetic conditions only.',
    'ox.predicted': 'Superheavy synthetic element: its chemistry is largely theoretical.',
    'iso.reference': '{iso} is the reference isotope (most abundant or longest-lived).',
    'iso.heavier': '{iso} carries {k} more neutron(s) than the reference isotope {ref}.',
    'iso.lighter': '{iso} carries {k} fewer neutron(s) than the reference isotope {ref}.',

    'cat.alkali_metal': 'Alkali metal',
    'cat.alkaline_earth_metal': 'Alkaline earth metal',
    'cat.transition_metal': 'Transition metal',
    'cat.post_transition_metal': 'Post-transition metal',
    'cat.metalloid': 'Metalloid',
    'cat.nonmetal': 'Reactive nonmetal',
    'cat.halogen': 'Halogen',
    'cat.noble_gas': 'Noble gas',
    'cat.lanthanide': 'Lanthanide',
    'cat.actinide': 'Actinide',

    'load.error': 'Could not load data/elements.json. Serve the folder over HTTP (e.g. python3 -m http.server) instead of opening the file directly.',
  },

  tr: {
    'app.title': 'Atom ve İyon Kısıt Çözücü',
    'app.tagline': 'Bildiğiniz değerleri girin — çözücü gerisini bulur.',
    'lang.switch': 'Dili değiştir',
    'theme.toLight': 'Gün Işığı Tahtası',
    'theme.toDark': 'Karanlık Lab',
    'theme.switch': 'Temayı değiştir',
    'fs.enter': 'Tam Ekran',
    'fs.exit': 'Tam Ekrandan Çık',

    'panel.inputs': 'Bilinen Değerler',
    'inputs.hint': 'Bilinmeyen alanları boş bırakın. Değerleri − / + ile canlı değiştirin.',
    'field.element': 'Element (sembol veya ad)',
    'field.element.ph': 'örn. Fe, Demir, Iron',
    'field.Z': 'Proton · Atom numarası',
    'field.N': 'Nötron',
    'field.E': 'Elektron',
    'field.A': 'Kütle numarası',
    'field.Q': 'Net yük',
    'field.Q.ph': '−3, +2, 2+',
    'field.ph': '?',
    'stepper.dec': '{field} azalt',
    'stepper.inc': '{field} artır',
    'btn.analyze': 'Analiz Et',
    'btn.clear': 'Temizle',
    'btn.legend': 'Açıklama',
    'presets.title': 'Sınıf Örnekleri',
    'preset.nitride': 'Nitrür Anyonu',
    'preset.iron3': 'Demir(III) Katyonu',
    'preset.c14': 'Karbon-14 İzotopu',
    'preset.contradiction': 'Çelişki Testi',

    'legend.title': 'Sonuçlar nasıl okunur',
    'legend.given': 'sizin girdiğiniz değer',
    'legend.element': 'element adı/sembolünden alınan değer',
    'legend.derived': 'çözücünün bulduğu değer',
    'legend.unknown': 'henüz belirlenmedi',
    'legend.eq': 'Kısıtlar: A = Z + N ve q = Z − e⁻',

    'badge.given': 'girilen',
    'badge.element': 'element',
    'badge.derived': 'türetilen',
    'badge.unknown': 'bilinmiyor',

    'status.empty': 'En az bir değer girin veya bir sınıf örneğine dokunun.',
    'status.solved': 'Tamamen belirlendi — beş niceliğin tamamı çözüldü.',
    'status.partial': 'Eksik belirlenmiş — daha fazla bilgi gerekli.',
    'status.conflict': 'Çelişki tespit edildi',
    'status.invalid': 'Fiziksel olarak geçersiz giriş',

    'missing.single': 'Şunlardan herhangi birini ekleyin: {list}.',
    'missing.multi': '{n} değer daha ekleyin, örneğin: {list}.',
    'missing.or': ' veya ',
    'missing.and': ' ve ',
    'var.Z': 'Z (proton ya da element)',
    'var.N': 'N (nötron)',
    'var.E': 'e⁻ (elektron)',
    'var.A': 'A (kütle numarası)',
    'var.Q': 'q (yük)',

    'conflict.mass': 'Kütle dengesi sağlanmıyor: A = Z + N → {Z} + {N} = {expected}, ancak A = {actual}.',
    'conflict.charge': 'Yük dengesi sağlanmıyor: q = Z − e⁻ → {Z} − {E} = {expected}, ancak q = {actual}.',
    'conflict.identity': '{symbol} elementinin Z değeri {expected}, ancak Z = {actual} girildi.',
    'conflict.inputs': 'Çelişen girdiler: {list}.',
    'conflict.derived': '{v} = {formula}, diğer girdilerinizden türetildi.',
    'conflict.fix': 'Çelişkiyi gidermek için bu girdilerden birini silin veya düzeltin.',

    'err.notNumber': '{field}: “{raw}” bir sayı değil.',
    'err.notInteger': '{field}: parçacık sayıları ve yük tam sayı olmalıdır ({raw} girildi).',
    'err.notCharge': '{field}: “{raw}” okunamadı. −3, +2 veya 2+ gibi yazın.',
    'err.unknownElement': '“{raw}” ile eşleşen element yok (sembol, İngilizce veya Türkçe ad).',
    'err.zRange': 'Z = {value} periyodik tablonun dışında (1–118).',
    'err.nNegative': 'N = {value}: bir çekirdekte nötron sayısı negatif olamaz.',
    'err.eNegative': 'e⁻ = {value}: elektron sayısı negatif olamaz.',
    'err.aRange': 'A = {value}: kütle numarası en az 1 olmalıdır.',
    'err.eTooMany': 'e⁻ = {value}: 118’den fazla elektron 7p alt kabuğunu aşar.',
    'err.derived': 'Türetme: {formula}.',
    'err.hint.nNegative': 'Kütle numarası A hiçbir zaman Z’den küçük olamaz.',
    'err.hint.eNegative': 'Pozitif yük q, proton sayısı Z’yi aşamaz.',

    'sec.values': 'Parçacık Dengesi',
    'sec.nuclide': 'Nüklit Gösterimi',
    'sec.bohr': 'Bohr Katman Modeli',
    'sec.config': 'Elektron Dizilimi',
    'sec.insights': 'Kimyasal Yorum',
    'sec.element': 'Element Bilgisi',

    'val.Z': 'Proton',
    'val.N': 'Nötron',
    'val.E': 'Elektron',
    'val.A': 'Kütle no.',
    'val.Q': 'Yük',

    'config.full': 'Tam',
    'config.short': 'Soy gaz özü',
    'config.shells': 'Katman başına elektron',
    'config.na': 'Dizilim için Z ve e⁻ gerekli.',
    'bohr.nucleus': 'çekirdek',
    'bohr.aria': '{label} için Bohr katman diyagramı',
    'bohr.na': 'Z bilindiğinde diyagram görünür.',
    'nuclide.na': 'Veri bekleniyor…',

    'info.category': 'Sınıf',
    'info.period': 'Periyot',
    'info.group': 'Grup',
    'info.block': 'Blok',
    'info.mass': 'Atom kütlesi',
    'info.ref': 'Referans izotop',
    'info.ox': 'Yaygın yükseltgenme basamakları',
    'info.fseries': '— (f serisi)',

    'species.neutral': 'Nötr atom',
    'species.cation': 'Katyon',
    'species.anion': 'Anyon',

    'name.atom': '{name} atomu',
    'name.cationSimple': '{name} iyonu',
    'name.cationRoman': '{name}({roman}) katyonu',
    'name.anionIde': '{ide} anyonu',
    'name.anionGeneric': '{name} anyonu ({charge})',
    'name.proton': 'Hidrojen iyonu (çıplak proton)',
    'name.bareNucleus': 'Tamamen iyonlaşmış {name} çekirdeği',
    'name.isotope': '{name}-{A}',

    'anion.hydride': 'Hidrür', 'anion.boride': 'Borür', 'anion.carbide': 'Karbür',
    'anion.nitride': 'Nitrür', 'anion.oxide': 'Oksit', 'anion.fluoride': 'Florür',
    'anion.silicide': 'Silisür', 'anion.phosphide': 'Fosfür', 'anion.sulfide': 'Sülfür',
    'anion.chloride': 'Klorür', 'anion.germanide': 'Germanür', 'anion.arsenide': 'Arsenür',
    'anion.selenide': 'Selenür', 'anion.bromide': 'Bromür', 'anion.antimonide': 'Antimonür',
    'anion.telluride': 'Tellürür', 'anion.iodide': 'İyodür', 'anion.astatide': 'Astatür',

    'ins.isoNoble': '{noble} ({symbol}) ile izoelektronik — {rule} kuralı sağlanıyor: kapalı kabuklu soy gaz dizilimi, yüksek kararlılık.',
    'ins.notNoble': 'Soy gaz dizilimi değil. Nötr {name} ({symbol}) atomu ile aynı elektron sayısına sahip.',
    'rule.duplet': 'dublet',
    'rule.octet': 'oktet',
    'ins.pseudoNoble': 'Yalancı soy gaz dizilimi: 18 elektronlu dolu dış katman (s² p⁶ d¹⁰).',
    'ins.inertPair': 'Eylemsiz çift dizilimi: {sub}² çifti, dolu d¹⁰ alt kabuğunun dışında korunur.',
    'ins.halfFilled': '{sub} alt kabuğu tam yarı dolu ({count} e⁻) — ek değişim kararlılığı.',
    'ins.coreRemoved': '{count} iç (çekirdek) elektron koparıldı — aşırı yüksek iyonlaşma enerjisi gerekir (yalnızca plazma / gaz fazı).',
    'ins.cationRule': 'Katyon kuralı: {k} elektron önce en yüksek n katmanından koparıldı: {changes}.',
    'ins.anionRule': 'Anyon kuralı: {k} elektron Aufbau sırasıyla eklendi: {changes}.',
    'ox.elemental': 'Yükseltgenme basamağı 0 — element (bileşik oluşturmamış) hâli.',
    'ox.common': '{q} yükseltgenme basamağı {name} için yaygın ve kararlıdır (yaygın: {list}).',
    'ox.unusual': '{q} yükseltgenme basamağı {name} için olağan dışıdır (yaygın: {list}) — nadir, kısa ömürlü veya yalnızca sentetik koşullarda.',
    'ox.predicted': 'Süper ağır sentetik element: kimyası büyük ölçüde teoriktir.',
    'iso.reference': '{iso} referans izotoptur (en bol veya en uzun ömürlü).',
    'iso.heavier': '{iso}, referans izotop {ref} ile karşılaştırıldığında {k} nötron fazladır.',
    'iso.lighter': '{iso}, referans izotop {ref} ile karşılaştırıldığında {k} nötron eksiktir.',

    'cat.alkali_metal': 'Alkali metal',
    'cat.alkaline_earth_metal': 'Toprak alkali metal',
    'cat.transition_metal': 'Geçiş metali',
    'cat.post_transition_metal': 'Geçiş sonrası metal',
    'cat.metalloid': 'Yarı metal',
    'cat.nonmetal': 'Reaktif ametal',
    'cat.halogen': 'Halojen',
    'cat.noble_gas': 'Soy gaz',
    'cat.lanthanide': 'Lantanit',
    'cat.actinide': 'Aktinit',

    'load.error': 'data/elements.json yüklenemedi. Dosyayı doğrudan açmak yerine klasörü HTTP ile sunun (örn. python3 -m http.server).',
  },
};

let current = 'en';

function safeStorage(fn, fallback = null) {
  try { return fn(); } catch { return fallback; }
}

/** Saved choice, else browser language (tr → Turkish), else English. */
export function detectLang() {
  const saved = safeStorage(() => localStorage.getItem(STORAGE_KEY));
  if (LANGS.includes(saved)) return saved;
  const nav = (navigator.language || '').toLowerCase();
  return nav.startsWith('tr') ? 'tr' : 'en';
}

export function getLang() {
  return current;
}

export function setLang(lang) {
  current = LANGS.includes(lang) ? lang : 'en';
  safeStorage(() => localStorage.setItem(STORAGE_KEY, current));
  document.documentElement.lang = current;
  return current;
}

/** Translate a key and fill {placeholders}. */
export function t(key, params = {}) {
  const template = DICT[current][key] ?? DICT.en[key] ?? key;
  return template.replace(/\{(\w+)\}/g, (m, name) => (params[name] !== undefined ? String(params[name]) : m));
}

/** Localized element name. */
export function elementName(el) {
  return current === 'tr' ? el.name_tr : el.name_en;
}

/** Apply static translations to every element carrying data-i18n* attributes. */
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((node) => { node.placeholder = t(node.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach((node) => { node.setAttribute('aria-label', t(node.dataset.i18nAria)); });
  root.querySelectorAll('[data-i18n-title]').forEach((node) => { node.title = t(node.dataset.i18nTitle); });
  document.title = t('app.title');
}
