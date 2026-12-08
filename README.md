# Atomic & Ion Constraint Solver
[https://decizez13.github.io/atomic-constraint-solver/](https://decizez13.github.io/atomic-constraint-solver/)

A zero-dependency web utility that works out the full particle make-up of any monatomic species (protons, neutrons, electrons, mass number and net charge) from **any subset** of known values. It then builds the electron configuration from first principles and explains the chemistry behind it.

- **Bilingual:** an instant `EN | TR` switch re-renders every label, element name, insight and error message without losing your inputs or results.
- **Made for classroom smart boards:** on 16:9 screens everything fits on one page with no scrolling. It has large touch steppers, a Fullscreen button, and a high-contrast daylight theme.
- **No build step:** plain HTML5, CSS3 and ES modules, so it runs directly on GitHub Pages.

---

## Features

| Area | What it does |
| --- | --- |
| Constraint solver | Fills in any missing values from `A = Z + N` and `q = Z − e⁻`. Tells you exactly what is missing, which inputs contradict each other, and which values are physically impossible. |
| Element lookup | Accepts a symbol (`Fe`), an English name (`Iron`) or a Turkish name (`Demir`). Matching ignores case and diacritics, and handles the Turkish dotted/dotless *i*. |
| Electron configuration | Uses the Madelung/Aufbau filling order, the ground-state exceptions, and cation removal from the highest *n* first. Shows the full notation, the noble-gas shorthand and the electron count per shell (K…Q). |
| Chemical insights | Labels the species as neutral atom, cation or anion and gives its standard name (*Nitride / Nitrür*, *Iron(III) / Demir(III)*). Checks noble-gas isoelectronicity (octet/duplet), pseudo-noble-gas and inert-pair configurations, half-filled subshells and core-electron removal. Compares the charge with the element's common oxidation states and the neutron count with its reference isotope. |
| Visuals | A standard nuclide notation card (A top-left, Z bottom-left, charge top-right) and a live SVG Bohr shell diagram. |
| Dataset | All 118 elements with English and Turkish names, atomic mass, period, group, block, category, common oxidation states and reference neutron count. |

---

## Mathematical model

The five unknowns are linked by two linear constraints:

```
(mass)    A = Z + N
(charge)  q = Z − e⁻
```

### Propagation

Each input that is filled in is parsed and validated. Charge can be written as `-3`, `+2`, `2+`, `3-`, `0`, or with the Unicode minus `−`. If you enter an element, it sets `Z`. The solver then keeps applying both equations: whenever two of an equation's three variables are known, it computes the third. This repeats until nothing new can be found. Deduced values never overwrite values you typed, so any inconsistency stays visible.

### Diagnostics

| Status | Condition | Example |
| --- | --- | --- |
| **Solved** | All five values are known and both equations hold. | `Z = 26, A = 56, q = +3` gives `N = 30, e⁻ = 23` |
| **Underdetermined** | Some values are still unknown. The solver searches for the *smallest* set of extra inputs that would complete the system and lists every option. | `N = 8, q = −3` gives "Add any one of: Z, e⁻ or A" |
| **Contradiction** | An equation has all three values known but doesn't hold, or the element and `Z` disagree. The report names the broken equation, shows the arithmetic, and traces which of your inputs caused it (following derivation chains). | `Z = 8, N = 8, A = 18` gives `8 + 8 = 16 ≠ 18` |
| **Invalid** | A value you entered or a deduced value is physically impossible: `Z ∉ [1, 118]`, `N < 0`, `e⁻ < 0`, `A < 1`, non-integer counts, or more than 118 electrons. Deduced values come with the formula that produced them. | `Z = 6, A = 5` gives `N = A − Z = 5 − 6 = −1` |

The minimal-input search works on the symbolic closure of the two equations: it tries every 1-, 2-, … element subset of the unknowns and keeps the smallest subsets that make the system fully determined.

---

## Chemistry algorithms (`js/chemistry.js`)

None of the configurations are stored. They are all computed from `Z` and `e⁻`.

1. **Aufbau filling** in Madelung order:
   `1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p`
2. **Neutral ground-state exceptions** are applied as electron moves on top of that filling:
   Cr, Cu (`4s → 3d`); Nb, Mo, Ru, Rh, Ag (`5s → 4d`); Pd (`5s² → 4d`); Pt, Au (`6s → 5d`).
   For consistency the f-block also gets La, Ce, Gd (`4f → 5d`), Ac, Th, Pa, U, Np, Cm (`5f → 6d`) and Lr (`6d → 7p`).
3. **Cation rule.** Electrons come off the neutral ground state in this order: valence subshells first, sorted by **highest principal quantum number *n***, then by highest *l*. For example:
   - `Fe → Fe²⁺` removes `4s²`, giving `[Ar] 3d⁶`. `Fe³⁺` then also loses one `3d` electron, giving `[Ar] 3d⁵`.
   - `Sn²⁺` keeps its `5s²` inert pair. `Eu³⁺` and `Ce³⁺` lose `6s`/`5d` before `4f`.
   - Core electrons are only removed once the valence shell is empty, and the insights panel flags this.
4. **Anion rule.** Extra electrons go into the next free subshells in Aufbau order.
5. **Formatting.**
   - The full configuration is written in *n*/*l* order.
   - The noble-gas shorthand uses the largest fully filled noble-gas core. Ions that reach a noble-gas configuration collapse to the bare core (`N³⁻ → [Ne]`). Neutral atoms use the noble gas before them (`Ne → [He] 2s² 2p⁶`).
   - Shell totals are listed as K, L, M, N, O, P, Q.
6. **Analysis.**
   - Ion names: roman numerals for elements with more than one positive state, and `-ide`/`-ür` names for the standard octet anions.
   - Noble-gas isoelectronicity, the 18-electron pseudo-noble-gas shell, inert pairs and half-filled `d⁵`/`f⁷` subshells.
   - The oxidation state is labelled *common* or *unusual* by comparing it with `commonOxidationStates`. Superheavy elements (Z ≥ 104) are marked as predicted.

---

## Classroom and smart-board ergonomics

- **Single-screen widescreen layout.** At ≥1100 px wide on landscape screens, the input panel and results dashboard sit side by side and fill the viewport exactly, so there is no page scrolling during a lesson. The root font size scales with the viewport (`vw + vh`), so a 1080p or 4K board stays readable from the back of the room.
- **Touch steppers.** Every quantity has `−`/`+` buttons of at least 48 × 48 px, so you can make changes without an on-screen keyboard.
  - Press and hold to repeat. Arrow keys ↑/↓ also step the focused field.
  - The steppers treat particles as fixed. For example, adding an electron to Fe³⁺ keeps `Z` and gives Fe²⁺, and adding a proton keeps `N` and `e⁻`.
  - This means live demos never create accidental contradictions, while typed values are still checked strictly.
- **Themes.** *Dark Lab* (the default) and *High-Contrast Daylight Board* for bright rooms or projectors. The choice is saved in `localStorage`.
- **Fullscreen button** in the header, using the Fullscreen API (with a WebKit fallback). It is hidden where the API is unavailable.
- **No hover-only interactions.** The legend and every control respond to a single tap.
- **One-tap presets:**
  1. Nitride Anion / Nitrür Anyonu: `N = 7, e⁻ = 10, q = −3`
  2. Iron(III) Cation / Demir(III) Katyonu: `Z = 26, A = 56, q = +3`
  3. Carbon-14 Isotope / Karbon-14 İzotopu: `C, A = 14, q = 0`
  4. Contradiction Demo / Çelişki Testi: `Z = 8, N = 8, A = 18`
- **Responsive.** On tablets and phones the panels stack, and the results scroll into view after you tap Analyze or a preset.

---

## Project structure

```
index.html          Single-page dashboard (semantic HTML5)
css/style.css       Themes, widescreen grid, touch targets
js/app.js           DOM wiring, steppers, presets, fullscreen, rendering, SVG Bohr diagram
js/solver.js        Parsing, constraint propagation, contradiction & determinacy analysis
js/chemistry.js     Aufbau engine, ionization rules, formatting, chemical analysis
js/i18n.js          EN/TR dictionary and translation runtime
data/elements.json  118-element dataset (EN + TR names)
```

### Dataset fields (`data/elements.json`)

`atomicNumber`, `symbol`, `name_en`, `name_tr`, `atomicMass`, `period`, `group` (`null` for the lanthanide/actinide series), `block`, `categoryKey`, `commonOxidationStates`, `mostStableNeutrons`.

- `mostStableNeutrons` is the neutron count of the most abundant isotope, or of the longest-lived isotope for elements with no stable isotopes. It is for reference only.
- Oxidation states for the superheavy elements are theoretical predictions.

### Language

On first load the language comes from `navigator.language` (`tr*` gives Turkish, anything else gives English). After that the choice is saved in `localStorage`. Every string the user sees lives in `js/i18n.js`. The solver and chemistry engine only return language-neutral codes, so switching language just re-renders the last result.

---

## Run locally

The app loads `data/elements.json` with `fetch`, so it has to be served over HTTP. Opening `index.html` as `file://` won't work. Any static server will do:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy to GitHub Pages

1. Push the repository to GitHub.
2. Go to **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
3. The site goes live at `https://<user>.github.io/<repository>/`. There is no build step, and all paths are relative.

## Browser support

Any current evergreen browser (Chrome, Edge, Firefox, Safari) on desktop, tablet or interactive whiteboard. It uses ES modules, CSS Grid, `color-mix()` and the Fullscreen API. The fullscreen control hides itself where that API is not available.
